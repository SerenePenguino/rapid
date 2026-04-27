
import { utilGetAllNodes } from '@rapid-sdk/util';
import { actionCircularize } from '../actions/circularize';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilTotalExtent } from '../util/util';
import { OsmEntity , OsmNode, OsmWay, Vec2 } from '../data';

import type { Extent, Viewport } from '@rapid-sdk/math';
import type { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import type { Action } from '../actions/types';
import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';
import type { Graph } from '../lib';
import { OsmService } from '../services';

export function operationCircularize(context: Context, selectedIDs: EntityID[]): Operation {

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
  const actions: Action[] = entities.map(getAction).filter((value: (Action | null)): value is Action => value !== null);
  const coords: Vec2[] = (utilGetAllNodes(selectedIDs, graph) as OsmNode[]).map(node => node.loc as Vec2);

  function getAction(entity: OsmEntity): Action | null {
    if (!(entity instanceof OsmWay) || new Set(entity.nodes).size <= 1) return null;
    return actionCircularize(entity.id, context.viewport);
  }

  const operation: Operation = function(): void {
    if (!actions.length) return;

    // create an Action
    const combinedAction: Action = (graph: Graph, t?: number): Graph => {
      for (const action of actions) {
        if (action && !action.disabled?.(graph)) {
          graph = action(graph, t);
        }
      }
      return graph;
    };
    combinedAction.transitionable = true;

    const annotation: string = operation.annotation();
    editor
      .performAsync(combinedAction)
      .then(() => editor.commit({ annotation: annotation, selectedIDs: selectedIDs }));
  };

  operation.available = function(): boolean {
    return actions.length > 0 && selectedIDs.length === actions.length;
  };

  // don't cache this because the visible extent could change
  operation.disabled = function(): string | false {
    if (!actions.length) return '';

    const graph: Graph = editor.staging.graph;
    const disabledReasons = actions.map(action => action.disabled?.(graph) ?? false);
    if (disabledReasons.length === actions.length) {  // none of the features can be circularized
      if (new Set(disabledReasons).size > 1) {
        return 'multiple_blockers';
      }
      return disabledReasons[0];
    } else if (!isNew && tooLarge()) {
      return 'too_large';
    } else if (!isNew && notDownloaded()) {
      return 'not_downloaded';
    } else if (selectedIDs.some(context.hasHiddenConnections)) {
      return 'connected_to_hidden';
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
  };


  operation.tooltip = function(): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.circularize.${disabledReason}`, { n: selectedIDs.length }) :
      l10n.t(`operations.circularize.description`, { n: selectedIDs.length });
  };


  operation.annotation = function(): string {
    return l10n.t('operations.circularize.annotation.feature', { n: actions.length });
  };


  operation.id = 'circularize';
  operation.keys = [ l10n.t('shortcuts.command.circularize.key') ];
  operation.title = l10n.t('operations.circularize.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
