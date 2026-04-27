
import { actionSplit, SplitAction } from '../actions/split';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { EditSystem, LocalizationSystem } from '../core';
import { OsmEntity, OsmNode, OsmWay } from '../data';
import { Difference, Graph } from '../lib';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

type SplittableGeometry = ('feature' | 'line' | 'area');

export function operationSplit(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;

  const entities: OsmEntity[] = selectedIDs
    .map((entityID: EntityID) => graph.hasEntity(entityID))
    .filter((value: (OsmEntity | undefined)): value is OsmEntity => value instanceof OsmEntity );
  // we then blind assert that entities.length > 0

  const vertices: OsmNode[] = entities.filter(entity => entity instanceof OsmNode && entity.geometry(graph) === 'vertex') as OsmNode[];
  const vertexIDs: string[] = vertices.map(entity => entity.id);
  const vertexMulti: 'single' | 'multiple' = vertexIDs.length === 1 ? 'single' : 'multiple';
  const ways: OsmWay[] = entities.filter(entity => entity instanceof OsmWay);
  const wayIDs: string[] = ways.map(entity => entity.id);
  const isAvailable: boolean = vertices.length > 0 && (vertices.length + ways.length === selectedIDs.length);
  const action: SplitAction = actionSplit(vertexIDs);

  let _geometry: SplittableGeometry = 'feature';   // 'line', 'area', or 'feature'
  let _splittable: OsmWay[] = [];
  let _waysMulti = 'single';


  if (isAvailable) {
    if (wayIDs.length) {
      action.limitWays(wayIDs);
    }

    _splittable = action.ways(graph);

    // Check the geometries of the splittable ways (line or area)
    const geometries = new Set<SplittableGeometry>();
    for (const way of _splittable) {
      geometries.add(way.geometry(graph));
    }
    // Are all splittable ways same geometry?  (line or area)
    // (this only affects messages shown in annotation and tooltip)
    if (geometries.size === 1) {
      _geometry = Array.from(geometries)[0];
    }

    _waysMulti = _splittable.length === 1 ? 'single' : 'multiple';
  }

  const operation: Operation = function(): void {
    const annotation: string = operation.annotation();
    const difference: Difference = editor.perform(action)!;
    editor.commit({ annotation: annotation, selectedIDs: selectedIDs });

    const idsToSelect: EntityID[] = vertexIDs.slice();  // copy

    // select both the nodes and the ways so the mapper can immediately disconnect them if desired
    for (const [entityID, change] of difference.changes) {
      const entity: OsmEntity = change.head!;
      if (entity && entity instanceof OsmWay) {
        idsToSelect.push(entityID);
      }
    }
    context.enter('select-osm', { selection: { osm: idsToSelect }} );
  };

  operation.relatedEntityIds = function(): EntityID[] {
    return _splittable.map(way => way.id);
  };


  operation.available = function(): boolean {
    return isAvailable;
  };

  operation.disabled = function(): string | false {
    const graph: Graph = editor.staging.graph;
    const disabledReason = action.disabled?.(graph);
    if (disabledReason) {
      return disabledReason;
    } else if (selectedIDs.some(context.hasHiddenConnections)) {
      return 'connected_to_hidden';
    }
    return false;
  };

  operation.tooltip = function(): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.split.${disabledReason}`) :
      l10n.t(`operations.split.description.${_geometry}.${_waysMulti}.${vertexMulti}_node`);
  };

  operation.annotation = function(): string {
    return l10n.t(`operations.split.annotation.${_geometry}`, { n: _splittable.length });
  };

  operation.id = 'split';
  operation.keys = [ l10n.t('shortcuts.command.split.key') ];
  operation.title = l10n.t('operations.split.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
