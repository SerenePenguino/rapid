
import { utilArrayUniq } from '@rapid-sdk/util';
import { actionExtract, ExtractAction } from '../actions/extract';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilTotalExtent } from '../util/util';
import { EditSystem, LocalizationSystem, SchemaSystem, StorageSystem } from '../core';
import { Graph, Preset } from '../lib';
import { Extent, Viewport } from '@rapid-sdk/math';
import { OsmEntity, OsmNode } from '../data';
import { Action } from '../actions';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

export function operationExtract(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const schema: SchemaSystem = context.systems.schema!;
  const storage: StorageSystem = context.systems.storage!;
  const viewport: Viewport = context.viewport!;

  const entities: OsmEntity[] = selectedIDs
    .map((entityID: EntityID) => graph.hasEntity(entityID))
    .filter((value: (OsmEntity | undefined)): value is OsmEntity => value instanceof OsmEntity );
  // we then blind assert that entities.length > 0

  const isNew: boolean = entities.every(entity => entity.isNew());
  const extent: Extent = utilTotalExtent(entities, graph);
  const geometries: GeometryType[] = utilArrayUniq(entities.map(entity => entity.geometry(graph)));
  const geometryType = geometries.length === 1 ? geometries[0] : 'feature';

  const actions: ExtractAction[] = entities.map(entity => {
    if (!entity.hasInterestingTags()) return null;
    if (entity instanceof OsmNode && graph.parentWays(entity).length === 0) return null;

    if (!(entity instanceof OsmNode)) {
      const preset: Preset | null = schema.match(entity, graph);
      // only allow extraction from ways/relations if the preset supports points
      if (!preset?.geometries.has('point')) return null;
    }

    return actionExtract(entity.id, context.viewport);
  }).filter((value: (Action | null)): value is ExtractAction => value !== null);

  const operation: Operation = function(): void {
    if (!actions.length) return;

    const extractedNodeIDs: EntityID[] = [];
    const combinedAction: Action = (graph: Graph, t?: number): Graph => {
      for (const action of actions) {
        graph = action(graph);
        extractedNodeIDs.push(action.getExtractedNodeID() as EntityID);
      }
      return graph;
    };

    const annotation: string = operation.annotation();
    editor.beginTransaction();
    editor.perform(combinedAction);
    editor.commit({ annotation: annotation, selectedIDs: selectedIDs });

//    // Consider:  Move to mouse pointer?  (Like how paste works)
//    let extent = new Extent();
//    const graph = editor.staging.graph;
//    for (const entityID of extractedNodeIDs) {
//      const entity = graph.entity(entityID);
//      extent = extent.extend(entity.extent(graph));
//    }
//
//    // Move extracted features to where mouse pointer is..
//    // (or center of map if there is no readily available pointer coordinate)
//    const viewport = context.viewport;
//    const extractPoint = viewport.project(extent.center());
//    const delta = vecSubtract(map.mouse(), extractPoint);
//    editor.perform(actionMove(extractedNodeIDs, delta, viewport));
//    editor.endTransaction();
//    context.enter('move', { selection: { osm: extractedNodeIDs }} );

    editor.endTransaction();
    context.enter('select-osm', { selection: { osm: extractedNodeIDs }} );
  };

  operation.available = function (): boolean {
    return actions.length > 0 && selectedIDs.length === actions.length;
  };

  operation.disabled = function (): string | false {
    const graph: Graph = editor.staging.graph;
    if (!isNew && tooLarge()) {
      return 'too_large';
    } else if (selectedIDs.some(entityID => {
      const entity: OsmEntity = graph.entity(entityID);
      return entity.geometry(graph) === 'vertex' && context.hasHiddenConnections(entityID);
    })) {
      return 'connected_to_hidden';
    }
    return false;

    // If the selection is not 80% contained in view
    function tooLarge(): boolean {
      const allowLargeEdits: boolean = storage.getItem('rapid-internal-feature.allowLargeEdits') === 'true';
      return !allowLargeEdits && extent.percentContainedIn(viewport.visibleExtent()) < 0.8;
    }
  };

  operation.tooltip = function (): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.extract.${disabledReason}`, { n: selectedIDs.length }) :
      l10n.t(`operations.extract.description.${geometryType}`, { n: selectedIDs.length });
  };

  operation.annotation = function (): string {
    return l10n.t('operations.extract.annotation', { n: selectedIDs.length });
  };

  operation.id = 'extract';
  operation.keys = [ l10n.t('shortcuts.command.extract.key') ];
  operation.title = l10n.t('operations.extract.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
