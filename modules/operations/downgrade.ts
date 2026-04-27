
import { actionChangeTags } from '../actions/change_tags';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { utilCmd } from '../util/cmd';
import { EditSystem, LocalizationSystem, SchemaSystem } from '../core';
import { Graph, Preset } from '../lib';
import { OsmEntity, OsmNode, OsmTags } from '../data';
import { Action } from '../actions';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

type DowngradeType = ('address' | 'building' | 'building_address' | 'generic' | null);

export function operationDowngrade(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const schema: SchemaSystem = context.systems.schema!;

  const _affectedFeatureCount = 0;
  const _downgradeType: DowngradeType = downgradeTypeForEntityIDs(selectedIDs);

  function downgradeTypeForEntityIDs(entityIDs: EntityID[]) {
    let downgradeType: DowngradeType = null;
    let _affectedFeatureCount = 0;

    for (const entityID of entityIDs) {
      const type: DowngradeType = downgradeTypeForEntityID(entityID);
      if (type) {
        _affectedFeatureCount += 1;
        if (downgradeType && type !== downgradeType) {
          if (downgradeType !== 'generic' && type !== 'generic') {
            downgradeType = 'building_address';
          } else {
            downgradeType = 'generic';
          }
        } else {
          downgradeType = type;
        }
      }
    }
    return downgradeType;
  }

  function downgradeTypeForEntityID(entityID: EntityID): 'address' | 'building' | 'generic' | null {
    const graph: Graph = editor.staging.graph;
    const entity: OsmEntity = graph.entity(entityID);
    const preset: Preset | null = schema.match(entity, graph);

    if (!preset || preset.isFallback()) return null;

    if (
      entity instanceof OsmNode && preset.id !== 'address' &&
      Object.keys(entity.tags).some(function(key) { return key.match(/^addr:.{1,}/); })
    ) {
      return 'address';
    }

    const geometry: GeometryType = entity.geometry(graph);
    if (geometry === 'area' && entity.tags.building && !preset.tags.building) {
      return 'building';
    } else if (geometry === 'vertex' && Object.keys(entity.tags).length) {
      return 'generic';
    }

    return null;
  }

  const buildingKeysToRetain = /architect|building|height|layer|nycdoitt:bin|source|type|wheelchair|roof/i;
  const addressKeysToKeep = ['source'];

  const operation: Operation = function(): void {

    const combinedAction: Action = (graph: Graph, t?: number): Graph => {
      for (const entityID of selectedIDs) {
        const type: DowngradeType = downgradeTypeForEntityID(entityID);
        if (!type) continue;

        const tags: OsmTags = { ...graph.entity(entityID).tags };  // shallow copy
        for (const key in tags) {
          if (type === 'address' && addressKeysToKeep.indexOf(key) !== -1) continue;
          if (type === 'building' && buildingKeysToRetain.test(key)) continue;
          if (type !== 'generic') {
            if (key.match(/^addr:.{1,}/) || key.match(/^source:.{1,}/)) continue;
          }
          delete tags[key];
        }
        graph = actionChangeTags(entityID, tags)(graph);
      }
      return graph;
    };

    const annotation: string = operation.annotation();
    editor.perform(combinedAction);
    editor.commit({ annotation: annotation, selectedIDs: selectedIDs });

    // refresh the select mode to enable the delete operation
    context.enter('select-osm', { selection: { osm: selectedIDs }} );
  };


  operation.available = function(): boolean {
    return !!_downgradeType;
  };


  operation.disabled = function(): string | false {
    const graph: Graph = editor.staging.graph;

    if (selectedIDs.some(hasWikidataTag)) {
      return 'has_wikidata_tag';
    }
    return false;

    function hasWikidataTag(id: EntityID) {
      const entity: OsmEntity = graph.entity(id);
      return entity.tags.wikidata && entity.tags.wikidata.trim().length > 0;
    }
  };


  operation.tooltip = function (): string {
    const disabledReason = operation.disabled();
    return disabledReason ?
      l10n.t(`operations.downgrade.${disabledReason}`, { n: _affectedFeatureCount }) :
      l10n.t(`operations.downgrade.description.${_downgradeType}`);
  };


  operation.annotation = function (): string {
    let suffix;
    if (_downgradeType === 'building_address') {
      suffix = 'generic';
    } else {
      suffix = _downgradeType;
    }
    return l10n.t(`operations.downgrade.annotation.${suffix}`, { n: _affectedFeatureCount});
  };


  operation.id = 'downgrade';
  operation.keys = [ utilCmd('⌫') ];
  operation.title = l10n.t('operations.downgrade.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
