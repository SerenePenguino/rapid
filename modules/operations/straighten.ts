
import { utilArrayDifference, utilGetAllNodes } from '@rapid-sdk/util';
import { actionStraightenNodes } from '../actions/straighten_nodes';
import { actionStraightenWay } from '../actions/straighten_way';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilTotalExtent } from '../util/util';
import { OsmEntity, OsmNode, OsmWay, Vec2 } from '../data';
import { Extent, Viewport } from '@rapid-sdk/math';
import { Action } from '../actions';
import { Graph } from '../lib';
import { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import { OsmService } from '../services';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

export function operationStraighten(context: Context, selectedIDs: EntityID[]): Operation {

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

  const ways: OsmWay[] = entities.filter(entity => entity instanceof OsmWay);
  const wayIDs: string[] = ways.map(entity => entity.id);
  const nodes: OsmNode[] = entities.filter(entity => entity instanceof OsmNode);
  const nodeIDs: string[] = nodes.map(entity => entity.id);

  const coords: Vec2[] = (utilGetAllNodes(selectedIDs, graph) as OsmNode[]).map(node => node.loc!);
  let extent: Extent = utilTotalExtent(selectedIDs, graph);
  let geometry: ('point' | 'line');  // 'point' or 'line'

  const action: Action | null = chooseAction();

  function chooseAction(): Action | null {
    const graph: Graph = editor.staging.graph;

    // straighten selected nodes
    if (ways.length === 0 && nodes.length > 2) {
      geometry = 'point';
      return actionStraightenNodes(nodeIDs, context.viewport);

    // straighten selected ways (possibly between range of 2 selected nodes)
    } else if (ways.length > 0 && (nodes.length === 0 || nodes.length === 2)) {
      let startNodeIDs: EntityID[] = [];
      let endNodeIDs: EntityID[] = [];

      // check the selected ways, gather their start/end nodes
      for (const entity of entities) {
        if (!(entity instanceof OsmWay)) continue;
        if (entity.isClosed()) return null;  // exit early, can't straighten these

        startNodeIDs.push(entity.first() as EntityID);
        endNodeIDs.push(entity.last() as EntityID);
      }

      // Remove duplicate start/endNodeIDs (duplicate nodes cannot be at the line end)
      startNodeIDs = startNodeIDs.filter(nodeID => startNodeIDs.indexOf(nodeID) === startNodeIDs.lastIndexOf(nodeID));
      endNodeIDs = endNodeIDs.filter(nodeID => endNodeIDs.indexOf(nodeID) === endNodeIDs.lastIndexOf(nodeID));

      // Ensure all ways are connected (i.e. only 2 unique endpoints/startpoints)
      if (utilArrayDifference(startNodeIDs, endNodeIDs).length +
        utilArrayDifference(endNodeIDs, startNodeIDs).length !== 2) return null;

      // Ensure path contains at least 3 unique nodes
      const wayNodeIDs: EntityID[] = (utilGetAllNodes(wayIDs, graph) as OsmNode[]).map(node => node.id);
      if (wayNodeIDs.length <= 2) return null;

      // If range of 2 selected nodes is supplied, ensure nodes lie on the selected path
      if (nodeIDs.length === 2 &&
        (wayNodeIDs.indexOf(nodeIDs[0]) === -1 || wayNodeIDs.indexOf(nodeIDs[1]) === -1)
      ) return null;

      if (nodeIDs.length) {
        // If we're only straightenting between two points, we only need that extent visible
        extent = utilTotalExtent(nodeIDs, graph);
      }

      geometry = 'line';
      return actionStraightenWay(selectedIDs, context.viewport);
    }

    return null;
  }


  const operation: Operation = function(): void {
    if (!action) return;

    const annotation: string = operation.annotation();
    editor
      .performAsync(action)
      .then(() => editor.commit({ annotation: annotation, selectedIDs: selectedIDs }));
  };

  operation.available = function(): boolean {
    return Boolean(action);
  };

  operation.disabled = function(): string | false {
    const graph: Graph = editor.staging.graph;
    const disabledReason = action?.disabled?.(graph) ?? false;

    if (disabledReason) {
      return disabledReason;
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

    // If the selection spans tiles that haven't been downloaded yet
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
    const disabledReason: string | boolean = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.straighten.${disabledReason}`, { n: ways.length || nodes.length  }) :
      l10n.t(`operations.straighten.description.${geometry}` + (ways.length === 1 ? '' : 's'));
  };

  operation.annotation = function(): string {
    return l10n.t(`operations.straighten.annotation.${geometry}`, { n: ways.length || nodes.length });
  };

  operation.id = 'straighten';
  operation.keys = [ l10n.t('shortcuts.command.straighten.key') ];
  operation.title = l10n.t('operations.straighten.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
