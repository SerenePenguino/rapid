
import { actionReverse } from '../actions/reverse';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { EditSystem, LocalizationSystem } from '../core';
import { Graph } from '../lib';
import { OsmEntity } from '../data';

import type { Action } from '../actions/types';
import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

type ReverseType = ('line' | 'point' | 'feature');

export function operationReverse(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const l10n: LocalizationSystem = context.systems.l10n!;

  const actions: Action[] = selectedIDs.map(getAction).filter((value: (Action | null)): value is Action => value !== null);
  const reverseType: ReverseType = getReverseType();

  function getAction(entityID: EntityID): Action | null {
    const graph: Graph = editor.staging.graph;
    const entity: OsmEntity | undefined = graph.hasEntity(entityID);
    if (!entity) return null;

    const geometry: GeometryType = entity.geometry(graph);
    if (entity.type !== 'node' && geometry !== 'line') return null;

    const action: Action = actionReverse(entityID);
    if (action.disabled?.(graph) !== false) return null;

    return action;
  }

  function getReverseType(): ReverseType {
    const graph: Graph = editor.staging.graph;
    const nodeActionCount: number = actions.filter(action => {
      const entity: OsmEntity | undefined = graph.hasEntity(action.entityID()); // @TODO @BUG
      return entity?.type === 'node';
    }).length;

    if (nodeActionCount === 0) return 'line';
    if (nodeActionCount === actions.length) return 'point';
    return 'feature';
  }

  const operation: Operation = function(): void {
    if (!actions.length) return;

    const combinedAction: Action = (graph: Graph, t?: number): Graph => {
      for (const action of actions) {
        if (action && !action.disabled?.(graph)) {
          graph = action(graph);
        }
      }
      return graph;
    };

    const annotation: string = operation.annotation();
    editor.perform(combinedAction);
    editor.commit({ annotation: annotation, selectedIDs: selectedIDs });
  };

  operation.available = function(): boolean {
    return actions.length > 0;
  };

  operation.disabled = function(): false {
    return false;
  };

  operation.tooltip = function(): string {
    return l10n.t(`operations.reverse.description.${reverseType}`);
  };

  operation.annotation = function(): string {
    return l10n.t(`operations.reverse.annotation.${reverseType}`, { n: actions.length });
  };

  operation.id = 'reverse';
  operation.keys = [ l10n.t('shortcuts.command.reverse.key') ];
  operation.title = l10n.t('operations.reverse.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
