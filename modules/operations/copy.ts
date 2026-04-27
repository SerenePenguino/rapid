// @ts-nocheck

import { utilArrayGroupBy } from '@rapid-sdk/util';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilCmd, utilTotalExtent } from '../util/index';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';
import { EditSystem, LocalizationSystem, StorageSystem } from '../core';
import { Graph } from '../lib';
import { Extent, Viewport } from '@rapid-sdk/math';

export function operationCopy(context: Context, selectedIDs: EntityID): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const storage: StorageSystem = context.systems.storage!;
  const viewport: Viewport = context.viewport!;

  const entities = selectedIDs
    .map(entityID => graph.hasEntity(entityID))
    .filter(entity => {
      // don't copy untagged vertices separately from ways
      return entity && (entity.hasInterestingTags() || entity.geometry(graph) !== 'vertex');
    });

  const isNew: boolean = entities.every(entity => entity.isNew());
  const extent: Extent = utilTotalExtent(entities, graph);


  let _point;

  const operation = function(): void {
    const graph = editor.staging.graph;
    const selected = Object.assign({ relation: [], way: [], node: [] }, utilArrayGroupBy(entities, 'type'));
    const canCopy = [];
    let skip = {};
    let entity;
    let i;

    for (i = 0; i < selected.relation.length; i++) {
      entity = selected.relation[i];
      if (!skip[entity.id] && entity.isComplete(graph)) {
        canCopy.push(entity.id);
        skip = getDescendants(entity.id, graph, skip);
      }
    }
    for (i = 0; i < selected.way.length; i++) {
      entity = selected.way[i];
      if (!skip[entity.id]) {
        canCopy.push(entity.id);
        skip = getDescendants(entity.id, graph, skip);
      }
    }
    for (i = 0; i < selected.node.length; i++) {
      entity = selected.node[i];
      if (!skip[entity.id]) {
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


  function getDescendants(id, graph, descendants) {
    const entity = graph.entity(id);
    let children;

    descendants = descendants || {};

    if (entity.type === 'relation') {
      children = entity.members.map(member => member.id);
    } else if (entity.type === 'way') {
      children = entity.nodes;
    } else {
      children = [];
    }

    for (const child of children) {
      if (!descendants[child]) {
        descendants[child] = true;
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
      const allowLargeEdits = storage.getItem('rapid-internal-feature.allowLargeEdits') === 'true';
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


  operation.point = function(val) {
    _point = val;
    return operation;
  };


  operation.id = 'copy';
  operation.keys = [ utilCmd('⌘C') ];
  operation.title = l10n.t('operations.copy.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
