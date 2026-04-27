
import { Extent, geoSphericalDistance, Viewport } from '@rapid-sdk/math';
import { utilGetAllNodes } from '@rapid-sdk/util';
import { actionDeleteMultiple } from '../actions/delete_multiple';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilCmd, utilTotalExtent } from '../util/index';
import { EditSystem, LocalizationSystem, MapSystem, StorageSystem } from '../core';
import { Graph } from '../lib';
import { OsmEntity, OsmNode, OsmRelation, OsmWay, Vec2 } from '../data';
import { Action } from '../actions';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';
import { OsmService } from '../services';

export function operationDelete(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const map: MapSystem = context.systems.map!;
  const storage: StorageSystem = context.systems.storage!;
  const viewport: Viewport = context.viewport!;

  const entities: OsmEntity[] = selectedIDs
    .map((entityID: EntityID) => graph.hasEntity(entityID))
    .filter((value: (OsmEntity | undefined)): value is OsmEntity => value instanceof OsmEntity );
  // we then blind assert that entities.length > 0

  const isNew: boolean = entities.every(entity => entity.isNew());
  const action: Action = actionDeleteMultiple(selectedIDs);
  const nodes = utilGetAllNodes(selectedIDs, graph) as OsmNode[];
  const coords: Vec2[] = nodes.map(node => node.loc as Vec2);
  const extent: Extent = utilTotalExtent(entities, graph);


  const operation: Operation = function(): void {
    const graph: Graph = editor.staging.graph;
    let nextNode: OsmNode | undefined;
    let nextLoc: Vec2 | undefined;

    // If we are deleting a vertex, try to select the next nearest vertex along the way.
    if (entities.length === 1) {
      const entity: OsmEntity = entities[0];
      const geometry: GeometryType = entity.geometry(graph);

      // Select the next closest node in the way.
      if (geometry === 'vertex') { // Typescript does not understand this means it's a Node, and TBF, *it isn't wrong*

        const parents: OsmWay[] = graph.parentWays(entity);
        const parent: OsmWay = parents[0];
        const nodes: EntityID[] = parent.nodes;
        let i: number = nodes.indexOf(entity.id);

        if (i === 0) {
          i++;
        } else if (i === nodes.length - 1) {
          i--;
        } else {
          // @ts-ignore
          const a = geoSphericalDistance(entity.loc, graph.entity(nodes[i - 1]).loc);

          // @ts-ignore
          const b = geoSphericalDistance(entity.loc, graph.entity(nodes[i + 1]).loc);
          i = a < b ? i - 1 : i + 1;
        }

        nextNode = graph.entity(nodes[i]) as OsmNode;

        // @ts-ignore
        nextLoc = nextNode.loc;
      }
    }

    const annotation: string = operation.annotation();  // watch out! calculate this _before_ we delete the stuff.
    editor.perform(action);
    editor.commit({ annotation: annotation, selectedIDs: selectedIDs });

    if (nextNode && nextLoc) {
      map.centerEase(nextLoc);
      // Try to select the next node.
      // It may be deleted and that's ok, we'll fallback to browse mode automatically
      context.enter('select-osm', { selection: { osm: [nextNode.id] }} );
    } else {
      context.enter('browse');
    }
  };

  operation.available = function(): true {
    return true;
  };

  operation.disabled = function(): string | false {
    const graph: Graph = editor.staging.graph;

    if (!isNew && tooLarge()) {
      return 'too_large';
    } else if (!isNew && notDownloaded()) {
      return 'not_downloaded';
    } else if (selectedIDs.some(context.hasHiddenConnections)) {
      return 'connected_to_hidden';
    } else if (selectedIDs.some(protectedMember)) {
      return 'part_of_relation';
    } else if (selectedIDs.some(incompleteRelation)) {
      return 'incomplete_relation';
    } else if (selectedIDs.some(hasWikidataTag)) {
      return 'has_wikidata_tag';
    }

    return false;

    // If the selection is not 80% contained in view
    function tooLarge(): boolean {
      const allowLargeEdits: boolean = storage.getItem('rapid-internal-feature.allowLargeEdits') === 'true';
      return !allowLargeEdits && extent.percentContainedIn(viewport.visibleExtent()) < 0.8;
    }

    // If fhe selection spans tiles that haven't been downloaded yet
    function notDownloaded(): boolean {
      if (context.inIntro) return false;
      const osm: OsmService | undefined = context.services.osm;
      if (osm) {
        const missing: Vec2[] = coords.filter(loc => !osm.isDataLoaded(loc));
        if (missing.length) {
          missing.forEach(loc => context.loadTileAtLoc(loc));
          return true;
        }
      }
      return false;
    }

    function hasWikidataTag(id: EntityID): boolean {
      const entity: OsmEntity = graph.entity(id);
      return !!entity.tags.wikidata && entity.tags.wikidata.trim().length > 0;
    }

    function incompleteRelation(id: EntityID): boolean {
      const entity: OsmEntity = graph.entity(id);
      return (entity instanceof OsmRelation) && !entity.isComplete(graph);
    }

    function protectedMember(id: EntityID): boolean {
      const entity: OsmEntity = graph.entity(id);
      if (!(entity instanceof OsmWay)) return false;

      const parents: OsmRelation[] = graph.parentRelations(entity);
      for (const parent of parents) {
        const type: string = parent.tags.type;
        const role = parent.memberById(id)?.role ?? 'outer';
        if (type === 'route' || type === 'boundary' || (type === 'multipolygon' && role === 'outer')) {
          return true;
        }
      }
      return false;
    }
  };

  operation.tooltip = function(): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.delete.${disabledReason}`, { n: selectedIDs.length }) :
      l10n.t(`operations.delete.description`, { n: selectedIDs.length });
  };

  operation.annotation = function(): string {
    if (selectedIDs.length === 1) {
      const graph: Graph = editor.staging.graph;
      const entity: OsmEntity = graph.entity(selectedIDs[0]);
      return l10n.t('operations.delete.annotation.' + entity.geometry(graph));
    } else {
      return l10n.t('operations.delete.annotation.feature', { n: selectedIDs.length });
    }
  };

  operation.id = 'delete';
  operation.keys = [ utilCmd('⌘⌫'), utilCmd('⌘⌦'), utilCmd('⌦') ];
  operation.title = l10n.t('operations.delete.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
