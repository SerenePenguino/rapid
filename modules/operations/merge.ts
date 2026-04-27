
import { Action } from '../actions';
import { actionJoin, JoinAction } from '../actions/join';
import { actionMerge } from '../actions/merge';
import { actionMergeNodes } from '../actions/merge_nodes';
import { actionMergePolygon } from '../actions/merge_polygon';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { EditSystem, LocalizationSystem, SchemaSystem, StorageSystem } from '../core';
import { Graph, Preset } from '../lib';
import { OsmService } from '../services';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

export function operationMerge(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const schema: SchemaSystem = context.systems.schema!;
  const storage: StorageSystem = context.systems.storage!;

  const action: Action = chooseAction();

  function chooseAction(): Action {
    const graph: Graph = editor.staging.graph;
    const tagnosticRoadCombine: boolean = storage.getItem('rapid-internal-feature.tagnosticRoadCombine') === 'true';
    const options = { tagnosticRoadCombine: tagnosticRoadCombine };

    // prefer a non-disabled action first
    const join: JoinAction = actionJoin(selectedIDs, options);
    if (!join.disabled?.(graph)) return join;

    const merge: Action = actionMerge(selectedIDs);
    if (!merge.disabled?.(graph)) return merge;

    const mergePolygon: Action = actionMergePolygon(selectedIDs);
    if (!mergePolygon.disabled?.(graph)) return mergePolygon;

    const mergeNodes: Action = actionMergeNodes(selectedIDs);
    if (!mergeNodes.disabled?.(graph)) return mergeNodes;

    // otherwise prefer an action with an interesting disabled reason
    if (join.disabled(graph) !== 'not_eligible') return join;
    if (merge.disabled(graph) !== 'not_eligible') return merge;
    if (mergePolygon.disabled(graph) !== 'not_eligible') return mergePolygon;

    return mergeNodes;
  }

  const operation: Operation = function(): void {
    if (operation.disabled()) return;

    const annotation: string = operation.annotation();
    editor.perform(action);
    editor.commit({ annotation: annotation, selectedIDs: selectedIDs });

    const graph: Graph = editor.staging.graph;  // after edit
    let successorIDs: EntityID[] = selectedIDs.filter(entityID => graph.hasEntity(entityID));
    if (successorIDs.length > 1) {
      const interestingIDs: EntityID[] = successorIDs.filter(entityID => graph.entity(entityID).hasInterestingTags());
      if (interestingIDs.length) {
        successorIDs = interestingIDs;
      }
    }
    context.enter('select-osm', { selection: { osm: successorIDs }} );
  };

  operation.available = function(): boolean {
    return selectedIDs.length >= 2;
  };

  operation.disabled = function(): string | false {
    const graph: Graph = editor.staging.graph;
    const actionDisabled: string | false = action.disabled?.(graph) ?? false;
    if (actionDisabled) return actionDisabled;

    const osm: OsmService | undefined = context.services.osm;
    // this comes from thinking it's a JoinAction?
    if (osm && (action as JoinAction).resultingWayNodesLength?.(graph) > osm.maxWayNodes) {
      return 'too_many_vertices';
    }

    return false;
  };

  operation.tooltip = function(): string {
    const disabledReason = operation.disabled();

    if (disabledReason) {
      if (disabledReason === 'conflicting_relations') {
        return l10n.t('operations.merge.conflicting_relations');
      } else if (disabledReason === 'restriction' || disabledReason === 'connectivity') {

        const preset: Preset | undefined = schema.getScope('osm').presets.get(`type/${disabledReason}`)!;
        return l10n.t('operations.merge.damage_relation', { relation: preset.name });
      } else {
        return l10n.t(`operations.merge.${disabledReason}`);
      }
    } else {
      return l10n.t('operations.merge.description');
    }
  };


  operation.annotation = function(): string {
    return l10n.t('operations.merge.annotation', { n: selectedIDs.length });
  };


  operation.id = 'merge';
  operation.keys = [ l10n.t('shortcuts.command.merge.key') ];
  operation.title = l10n.t('operations.merge.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
