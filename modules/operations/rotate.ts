
import { utilGetAllNodes } from '@rapid-sdk/util';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilTotalExtent } from '../util/util';
import { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import { Graph } from '../lib';
import { Extent, Viewport } from '@rapid-sdk/math';
import { OsmEntity, OsmNode, OsmRelation, Vec2 } from '../data';
import { OsmService } from '../services';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

export function operationRotate(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const storage: StorageSystem = context.systems.storage!;
  const viewport: Viewport = context.viewport!;

  const entities: OsmEntity[] = selectedIDs
    .map((entityID: EntityID) => graph.hasEntity(entityID))
    .filter((value: (OsmEntity | undefined)): value is OsmEntity => value instanceof OsmEntity );
  // we then blind assert that entities.length > 0

  const isNew: boolean = entities.every(entity => entity.isNew());
  const extent: Extent = utilTotalExtent(entities, graph);
  const nodes: OsmNode[] = utilGetAllNodes(selectedIDs, graph) as OsmNode[];
  const coords: Vec2[] = nodes.map(node => node.loc!);


  const operation: Operation = function(): void {
    context.enter('rotate', { selection: { osm: selectedIDs }} );
  };

  operation.available = function(): boolean {
    return nodes.length >= 2;
  };

  operation.disabled = function(): string | false {
    const graph: Graph = editor.staging.graph;

    if (!isNew && tooLarge()) {
      return 'too_large';
    } else if (!isNew && notDownloaded()) {
      return 'not_downloaded';
    } else if (selectedIDs.some(context.hasHiddenConnections)) {
      return 'connected_to_hidden';
    } else if (entities.some(incompleteRelation)) {
      return 'incomplete_relation';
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

    // If fhe selection involves a relation that has not been completely downloaded
    function incompleteRelation(entity: OsmEntity): boolean {
      return entity instanceof OsmRelation && !entity.isComplete(graph);
    }
  };

  operation.tooltip = function(): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.rotate.${disabledReason}`, { n: selectedIDs.length }) :
      l10n.t(`operations.rotate.description`, { n: selectedIDs.length });
  };

  operation.annotation = function(): string {
    if (selectedIDs.length === 1) {
      const graph: Graph = editor.staging.graph;
      const entity: OsmEntity = graph.entity(selectedIDs[0]);
      return l10n.t('operations.rotate.annotation.' + entity.geometry(graph));
    } else {
      return l10n.t('operations.rotate.annotation.feature', { n: selectedIDs.length });
    }
  };

  operation.id = 'rotate';
  operation.keys = [ l10n.t('shortcuts.command.rotate.key') ];
  operation.title = l10n.t('operations.rotate.title');
  operation.behavior = new KeyOperationBehavior(context, operation);
  operation.mouseOnly = true;

  return operation;
}
