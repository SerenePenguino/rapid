
import { utilGetAllNodes } from '@rapid-sdk/util';
import { actionOrthogonalize } from '../actions/orthogonalize';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilTotalExtent } from '../util/util';
import { OsmEntity, OsmNode, OsmWay, Vec2 } from '../data';
import { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import { Graph } from '../lib';
import { Extent, Viewport } from '@rapid-sdk/math';
import { OsmService } from '../services';

import type { Action } from '../actions/types';
import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

export function operationOrthogonalize(context: Context, selectedIDs: EntityID[]): Operation {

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

  let _type: 'feature' | 'corner';   // 'feature' or 'corner'
  const actions: Action[] = entities.map(getAction).filter((value: (Action | null)): value is Action => value !== null);
  const coords: Vec2[] = (utilGetAllNodes(selectedIDs, graph) as OsmNode[]).map(node => node.loc!);

  function getAction(entity: OsmEntity): Action | null {
    const graph: Graph = editor.staging.graph;
    const geometry: GeometryType = entity.geometry(graph);

    // square a line/area
    if (entity instanceof OsmWay && new Set(entity.nodes).size > 2) {
      if (_type && _type !== 'feature') return null;
      _type = 'feature';
      return actionOrthogonalize(entity.id, context.viewport);

    // square a single vertex
    } else if (geometry === 'vertex') {
      if (_type && _type !== 'corner') return null;
      _type = 'corner';
      const parents: OsmWay[] = graph.parentWays(entity);
      if (parents.length === 1) {
        const way: OsmWay = parents[0];
        if (way.nodes.indexOf(entity.id) !== -1) {
          return actionOrthogonalize(way.id, context.viewport, entity.id);
        }
      }
    }
    return null;
  }

  const operation: Operation = function(): void {
    if (!actions.length) return;

    // create Action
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


  operation.disabled = function(): string | false {
    if (!actions.length) return '';

    const graph: Graph = editor.staging.graph;
    const disabledReasons = actions.map(action => action.disabled?.(graph) ?? false).filter(Boolean);
    if (disabledReasons.length === actions.length) {   // none of the features can be squared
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
        const missing: Vec2[] = coords.filter(loc => !osm.isDataLoaded(loc));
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
      l10n.t(`operations.orthogonalize.${disabledReason}`, { n: selectedIDs.length }) :
      l10n.t(`operations.orthogonalize.description.${_type}`, { n: selectedIDs.length });
  };

  operation.annotation = function(): string {
    return l10n.t('operations.orthogonalize.annotation.' + _type, { n: actions.length });
  };

  operation.id = 'orthogonalize';
  operation.keys = [ l10n.t('shortcuts.command.orthogonalize.key') ];
  operation.title = l10n.t('operations.orthogonalize.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
