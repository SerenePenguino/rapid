
import { utilArrayUniq, utilGetAllNodes } from '@rapid-sdk/util';
import { actionDisconnect, DisconnectAction } from '../actions/disconnect';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilTotalExtent } from '../util/util';
import { OsmWay } from '../data';
import { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import { Graph } from '../lib';
import { Extent, Viewport } from '@rapid-sdk/math';
import { Action } from '../actions';

import type { OsmEntity, OsmNode, Vec2 } from '../data';
import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';
import { OsmService } from '../services';

export function operationDisconnect(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const storage: StorageSystem = context.systems.storage!;
  const viewport: Viewport = context.viewport!;

  const entities: OsmEntity[] = selectedIDs
    .map(entityID => graph.hasEntity(entityID))
    .filter((entity): entity is OsmEntity => entity !== undefined);
  // we then blind assert that entities.length > 0

  const isNew: boolean = entities.every(entity => entity.isNew());

  const _wayIDs: EntityID[] = [];
  const _vertexIDs: EntityID[] = [];
  const _otherIDs: EntityID[] = [];
  let _actions: Action[] = [];

  for (const entity of entities) {
    if (entity instanceof OsmWay){
      _wayIDs.push(entity.id);
    } else if (entity.geometry(graph) === 'vertex') {
      _vertexIDs.push(entity.id);
    } else {
      _otherIDs.push(entity.id);
    }
  }

  let _coords: Vec2[];
  let _descriptionID = '';
  let _annotationID = 'features';
  let _disconnectingVertexIDs: EntityID[] = [];
  let _disconnectingWayIDs: EntityID[] = [];

  if (_vertexIDs.length > 0) {
    // At the selected vertices, disconnect the selected ways, if any, else
    // disconnect all connected ways
    _disconnectingVertexIDs = _vertexIDs;

    _vertexIDs.forEach(vertexID => {
      const action: DisconnectAction = actionDisconnect(vertexID);

      if (_wayIDs.length > 0) {
        const waysIDsForVertex: EntityID[] = _wayIDs.filter(wayID => {
          const way: OsmWay = graph.entity(wayID) as OsmWay;
          return way.nodes.indexOf(vertexID) !== -1;
        });
        action.limitWays(waysIDsForVertex);
      }
      _actions.push(action);
      _disconnectingWayIDs = _disconnectingWayIDs
        .concat(graph.parentWays(graph.entity(vertexID)).map(d => d.id));
    });

    _disconnectingWayIDs = utilArrayUniq(_disconnectingWayIDs).filter(id => {
      return _wayIDs.indexOf(id) === -1;
    });

    _descriptionID += _actions.length === 1 ? 'single_point.' : 'multiple_points.';
    if (_wayIDs.length === 1) {
      const entity: OsmEntity = graph.entity(_wayIDs[0]);
      _descriptionID += 'single_way.' + entity.geometry(graph);
    } else {
      _descriptionID += _wayIDs.length === 0 ? 'no_ways' : 'multiple_ways';
    }

  } else if (_wayIDs.length > 0) {
    // Disconnect the selected ways from each other, if they're connected,
    // else disconnect them from all connected ways

    const ways: OsmWay[] = _wayIDs.map(wayID => graph.entity(wayID) as OsmWay);
    const nodes: OsmNode[] = utilGetAllNodes(_wayIDs, graph) as OsmNode[];
    _coords = nodes.map(node => node.loc as Vec2);

    // actions for connected nodes shared by at least two selected ways
    const sharedActions: Action[] = [];
    const sharedNodes: OsmNode[] = [];
    // actions for connected nodes
    const unsharedActions: Action[] = [];
    const unsharedNodes: OsmNode[] = [];

    nodes.forEach(node => {
      const action: DisconnectAction = actionDisconnect(node.id).limitWays(_wayIDs);
      if (action.disabled?.(graph) !== 'not_connected') {
        let count = 0;
        for (const i in ways) {
          const way = ways[i];
          if (way.nodes.indexOf(node.id) !== -1) {
            count += 1;
          }
          if (count > 1) break;
        }

        if (count > 1) {
          sharedActions.push(action);
          sharedNodes.push(node);
        } else {
          unsharedActions.push(action);
          unsharedNodes.push(node);
        }
      }
    });

    _descriptionID += 'no_points.';
    _descriptionID += _wayIDs.length === 1 ? 'single_way.' : 'multiple_ways.';

    if (sharedActions.length) {
      // if any nodes are shared, only disconnect the selected ways from each other
      _actions = sharedActions;
      _disconnectingVertexIDs = sharedNodes.map(node => node.id);
      _descriptionID += 'conjoined';
      _annotationID = 'from_each_other';
    } else {
      // if no nodes are shared, disconnect the selected ways from all connected ways
      _actions = unsharedActions;
      _disconnectingVertexIDs = unsharedNodes.map(node => node.id);
      if (_wayIDs.length === 1) {
        const entity = graph.entity(_wayIDs[0]);
        _descriptionID += entity.geometry(graph);
      } else {
        _descriptionID += 'separate';
      }
    }
  }

  const extent: Extent = utilTotalExtent(_disconnectingVertexIDs, graph);


  const operation: Operation = function(): void {

    const combinedAction: Action = (graph: Graph, t?: number): Graph => {
      for (const action of _actions) {
        if (action && !action.disabled?.(graph)) {
          graph = action(graph);
        }
      }
      return graph;
    };

    editor.perform(combinedAction);
    editor.commit({ annotation: operation.annotation(), selectedIDs: selectedIDs });
  };


  operation.relatedEntityIds = function(): EntityID[] {
    if (_vertexIDs.length) {
      return _disconnectingWayIDs;
    }
    return _disconnectingVertexIDs;
  };


  operation.available = function(): boolean {
    if (_actions.length === 0) return false;
    if (_otherIDs.length !== 0) return false;

    const graph: Graph = editor.staging.graph;
    if (_vertexIDs.length !== 0 && _wayIDs.length !== 0 && !_wayIDs.every(function(wayID) {
      return _vertexIDs.some(vertexID => {
        const way: OsmWay = graph.entity(wayID) as OsmWay;
        return way.nodes.indexOf(vertexID) !== -1;
      });
    })) return false;

    return true;
  };


  operation.disabled = function(): string | false {
    const graph: Graph = editor.staging.graph;
    let disabledReason;

    for (const action of _actions) {
      disabledReason = action.disabled?.(graph);
      if (disabledReason) return disabledReason;
    }

    if (!isNew && tooLarge()) {
      return 'too_large.' + ((_vertexIDs.length ? _vertexIDs : _wayIDs).length === 1 ? 'single' : 'multiple');
    } else if (!isNew && _coords && notDownloaded()) {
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
        const missing = _coords.filter(loc => !osm.isDataLoaded(loc));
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
      l10n.t(`operations.disconnect.${disabledReason}`) :
      l10n.t(`operations.disconnect.description.${_descriptionID}`);
  };


  operation.annotation = function(): string {
    return l10n.t(`operations.disconnect.annotation.${_annotationID}`);
  };


  operation.id = 'disconnect';
  operation.keys = [ l10n.t('shortcuts.command.disconnect.key') ];
  operation.title = l10n.t('operations.disconnect.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
