
import { utilArrayGroupBy } from '@rapid-sdk/util';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilCmd, utilTotalExtent } from '../util/index';
import { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import { Graph } from '../lib';
import { Extent, Viewport } from '@rapid-sdk/math';
import { OsmEntity, OsmNode, OsmRelation, OsmWay } from '../data';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

export function operationCopy(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const storage: StorageSystem = context.systems.storage!;
  const viewport: Viewport = context.viewport!;

  const entities: OsmEntity[] = selectedIDs
    .map((entityID: EntityID) => graph.hasEntity(entityID))
    .filter((value: OsmEntity | undefined): value is OsmEntity => {
      // don't copy untagged vertices separately from ways
      return !!value && (value.hasInterestingTags() || value.geometry(graph) !== 'vertex');
    });

  const isNew: boolean = entities.every(entity => entity.isNew());
  const extent: Extent = utilTotalExtent(entities, graph);
  let _point: any;

  const operation: Operation = function(): void {
    const graph: Graph = editor.staging.graph;
    const canCopy: EntityID[] = [];
    let skip: Set<EntityID> = new Set<EntityID>();

    const selected = Object.assign({ relation: [], way: [], node: [] }, utilArrayGroupBy(entities, 'type'));
    const relations = selected.relation as OsmRelation[];
    const ways = selected.way as OsmWay[];
    const nodes = selected.node as OsmNode[];

    for (const entity of relations) {
      if (!skip.has(entity.id) && entity.isComplete(graph)) {
        canCopy.push(entity.id);
        skip = getDescendants(entity.id, graph, skip);
      }
    }
    for (const entity of ways) {
      if (!skip.has(entity.id)) {
        canCopy.push(entity.id);
        skip = getDescendants(entity.id, graph, skip);
      }
    }
    for (const entity of nodes) {
      if (!skip.has(entity.id)) {
        canCopy.push(entity.id);
      }
    }
    context.copyIDs = canCopy;

    if (_point && (canCopy.length !== 1 || graph.entity(canCopy[0]).type !== 'node')) {
      // store the anchor coordinates if copying more than a single node
      context.copyLoc = context.viewport.unproject(_point);
    } else {
      context.copyLoc = null;
    }
  };

  function getDescendants(id: EntityID, graph: Graph, descendants: Set<EntityID>): Set<EntityID> {
    const entity: OsmEntity = graph.entity(id);
    let children: EntityID[];

    if (entity instanceof OsmRelation) {
      children = entity.members.map(member => member.id);
    } else if (entity instanceof OsmWay) {
      children = entity.nodes;
    } else {
      children = [];
    }
    for (const child of children) {
      if (!descendants.has(child)) {
        descendants.add(child);
        descendants = getDescendants(child, graph, descendants);
      }
    }
    return descendants;
  }

  operation.available = function(): boolean {
    return entities.length > 0;
  };

  operation.disabled = function(): string | false {
    if (!isNew && tooLarge()) {
      return 'too_large';
    }
    return false;

    // If the selection is not 80% contained in view
    function tooLarge(): boolean {
      const allowLargeEdits: boolean = storage.getItem('rapid-internal-feature.allowLargeEdits') === 'true';
      return !allowLargeEdits && extent.percentContainedIn(viewport.visibleExtent()) < 0.8;
    }
  };

  operation.availableForKeypress = function(): boolean {
    // if the user has text selected then let them copy that, not the selected feature
    const selection = window.getSelection && window.getSelection();
    return !selection || !selection.toString();
  };

  operation.tooltip = function(): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.copy.${disabledReason}`, { n: selectedIDs.length }) :
      l10n.t('operations.copy.description', { n: selectedIDs.length });
  };

  operation.annotation = function(): string {
    return l10n.t('operations.copy.annotation', { n: selectedIDs.length });
  };

  operation.point = function(val: any) {
    _point = val;
    return operation;
  };

  operation.id = 'copy';
  operation.keys = [ utilCmd('⌘C') ];
  operation.title = l10n.t('operations.copy.title');
  operation.behavior = new KeyOperationBehavior(context, operation);
  return operation;
}
