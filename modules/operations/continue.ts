// @ts-nocheck

import { utilArrayGroupBy } from '@rapid-sdk/util';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { OsmEntity, OsmNode, OsmWay } from '../data';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';
import type { FilterSystem, LocalizationSystem } from '../core';
import type { Graph } from '../lib';

export function operationContinue(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const graph: Graph = context.systems.editor!.staging.graph!;
  const filters: FilterSystem = context.systems.filters!;
  const l10n: LocalizationSystem = context.systems.l10n!;

  const entities: OsmEntity[] = selectedIDs
    .map((entityID: EntityID) => graph.hasEntity(entityID))
    .filter((value: (OsmEntity | undefined)): value is OsmEntity => value instanceof OsmEntity );
  // we then blind assert that entities.length > 0

  // we sort all the possible entities in the graph by 'geometry' which is just another type tag
  // and then only keep the lines and vertices.  `vertex` are a Node type
  const geometries = Object.assign(
    { line: [], vertex: [] },
    utilArrayGroupBy(entities, entity => entity.geometry(graph))
  );
  const continueFromNode: OsmNode = geometries.vertex.length === 1 && geometries.vertex[0];
  const candidates: OsmWay[] = candidateWays();

  function candidateWays(): OsmWay[] {
    if (!continueFromNode) return [];

    // ??? What is going on here.  continueFromNode above clearly looks like a boolean
    return graph.parentWays(continueFromNode).filter(parent => {
      return parent.geometry(graph) === 'line' &&
        !parent.isClosed() &&
        parent.affix(continueFromNode.id) &&
        (geometries.line.length === 0 || geometries.line[0] === parent);
    });
  }

  const operation: Operation = function(): void {
    if (!candidates.length) return;

    context.enter('draw-line', { continueWayID: candidates[0].id, continueNodeID: continueFromNode.id });
  };

  operation.relatedEntityIds = function(): EntityID[] {
    return candidates.length ? [candidates[0].id] : [];
  };

  operation.available = function(): boolean {
    const graph: Graph = context.systems.editor!.staging.graph;
    return geometries.vertex.length === 1 && geometries.line.length <= 1 &&
      !filters.hasHiddenConnections(continueFromNode, graph);
  };

  operation.disabled = function(): string | false {
    if (candidates.length === 0) {
      return 'not_eligible';
    } else if (candidates.length > 1) {
      return 'multiple';
    }
    return false;
  };

  operation.tooltip = function(): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.continue.${disabledReason}`) :
      l10n.t('operations.continue.description');
  };

  operation.annotation = function(): string {
    return l10n.t('operations.continue.annotation.line');
  };

  operation.id = 'continue';
  operation.keys = [ l10n.t('shortcuts.command.continue_line.key') ];
  operation.title = l10n.t('operations.continue.title');
  operation.behavior = new KeyOperationBehavior(context, operation);
  return operation;
}
