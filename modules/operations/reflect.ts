
import { utilGetAllNodes } from '@rapid-sdk/util';
import { actionReflect } from '../actions/reflect';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilTotalExtent } from '../util/util';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';
import { OsmEntity, OsmNode, OsmRelation, Vec2 } from '../data';
import { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import { Graph } from '../lib';
import { Extent, Viewport } from '@rapid-sdk/math';
import { Action } from '../actions';
import { OsmService } from '../services';

export function operationReflectShort(context: Context, selectedIDs: EntityID[]): Operation {
  return operationReflect(context, selectedIDs, 'short');
}

export function operationReflectLong(context: Context, selectedIDs: EntityID[]): Operation {
  return operationReflect(context, selectedIDs, 'long');
}

export function operationReflect(context: Context, selectedIDs: EntityID[], axis = 'long'): Operation {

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
    const annotation: string = operation.annotation();
    const action: Action = actionReflect(selectedIDs, context.viewport)
      .useLongAxis(Boolean(axis === 'long'));

    editor
      .performAsync(action)
      .then(() => editor.commit({ annotation: annotation, selectedIDs: selectedIDs }));
  };


  operation.available = function(): boolean {
    return nodes.length >= 3;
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
        const missing = coords.filter(loc => !osm.isDataLoaded(loc));
        if (missing.length) {
          missing.forEach(loc => context.loadTileAtLoc(loc));
          return true;
        }
      }
      return false;
    }

    function incompleteRelation(entity: OsmEntity): boolean {
      return entity instanceof OsmRelation && !entity.isComplete(graph);
    }
  };


  operation.tooltip = function(): string {
    const disabledReason: string | boolean = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.reflect.${disabledReason}`, { n: selectedIDs.length }) :
      l10n.t(`operations.reflect.description.${axis}`, { n: selectedIDs.length });
  };


  operation.annotation = function(): string {
    return l10n.t(`operations.reflect.annotation.${axis}.feature`, { n: selectedIDs.length });
  };

  operation.id = `reflect-${axis}`;
  operation.keys = [ l10n.t(`shortcuts.command.reflect_${axis}.key`) ];
  operation.title = l10n.t(`operations.reflect.title.${axis}`);
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
