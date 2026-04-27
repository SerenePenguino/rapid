
import { utilArrayIdentical } from '@rapid-sdk/util';
import { actionChangePreset } from '../actions/change_preset';
import { KeyOperationBehavior } from '../behaviors/KeyOperationBehavior';
import { EditSystem, LocalizationSystem, SchemaSystem } from '../core';
import { Graph, Preset } from '../lib';
import { OsmEntity } from '../data';

import type { Context } from '../Context';
import type { EntityID } from '../types/ids';
import type { Operation } from './types';

let _lastSelectedIDs: EntityID[] = [];

// If the presetID matches any of these, we can cycle through highways
const highwayLinePresetRegex = [
  /^highway\/(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|track)/,
  /^line$/,   // untagged line
];

const highwayLinePresetIDs = [
  'highway/residential',
  'highway/service',
  'highway/service/driveway',
  'highway/track',
  'highway/unclassified',
  'highway/tertiary',
  'line'
];

// If the presetID matches any of these, we can cycle through line crossings
const crossingLinePresetRegex = [
  /^highway\/footway\/(crossing|sidewalk)/,
  /^highway\/footway$/
];

const crossingLinePresetIDs = [
  'highway/footway/crossing2/dashes',
  'highway/footway/crossing2/dots',
  'highway/footway/crossing2/ladder',
  'highway/footway/crossing2/ladder:skewed',
  'highway/footway/crossing2/lines',
  'highway/footway/crossing2/surface',
  'highway/footway/crossing2/unmarked',
  'highway/footway/crossing2/zebra',
  'highway/footway/crossing2/other'
];

// If the presetID matches any of these, we can cycle through vertex crossings
const crossingVertexPresetRegex = [
  /^highway\/crossing/
];

const crossingVertexPresetIDs = [
  'highway/crossing2/dashes',
  'highway/crossing2/dots',
  'highway/crossing2/ladder',
  'highway/crossing2/ladder:skewed',
  'highway/crossing2/lines',
  'highway/crossing2/surface',
  'highway/crossing2/unmarked',
  'highway/crossing2/zebra',
  'highway/crossing2/other'
];


export function operationCycleHighwayTag(context: Context, selectedIDs: EntityID[]): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const graph: Graph = editor.staging.graph!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const schema: SchemaSystem = context.systems.schema!;

  // Gather eligible entities and determine which list we are cycling through..
  let _entities: OsmEntity[] = [];
  let _presetIDs = null;
  let _annotation: string;

  for (const entityID of selectedIDs) {
    const entity: OsmEntity | undefined = graph.hasEntity(entityID);
    if (!entity) continue;

    const geometry: GeometryType = entity.geometry(graph);
    const preset: Preset = schema.match(entity, graph)!;
    const isHighwayLine: boolean = (geometry === 'line' && highwayLinePresetRegex.some(regex => regex.test(preset.id)));
    const isCrossingLine: boolean = (geometry === 'line' && crossingLinePresetRegex.some(regex => regex.test(preset.id)));
    const isCrossingVertex: boolean = (geometry === 'vertex' && crossingVertexPresetRegex.some(regex => regex.test(preset.id)));

    if (isHighwayLine) {
      _entities.push(entity);
      if (!_presetIDs) {   // lock it in
        _presetIDs = highwayLinePresetIDs;
        _annotation = l10n.t('operations.cycle_highway_tag.highway_annotation');
      } else if (_presetIDs !== highwayLinePresetIDs) {   // mix of types, bail out
        _entities = []; _presetIDs = null; _annotation = ''; break;
      }
    }

    if (isCrossingLine) {
      _entities.push(entity);
      if (!_presetIDs) {  // lock it in
        _presetIDs = crossingLinePresetIDs;
        _annotation = l10n.t('operations.cycle_highway_tag.crosswalk_annotation');
      } else if (_presetIDs !== crossingLinePresetIDs) {   // mix of types, bail out
        _entities = []; _presetIDs = null; _annotation = ''; break;
      }
    }

    if (isCrossingVertex) {
      _entities.push(entity);
      if (!_presetIDs) {  // lock it in
        _presetIDs = crossingVertexPresetIDs;
        _annotation = l10n.t('operations.cycle_highway_tag.crosswalk_annotation');
      } else if (_presetIDs !== crossingVertexPresetIDs) {   // mix of types, bail out
        _entities = []; _presetIDs = null; _annotation = ''; break;
      }
    }
  }

  // If the user has the same selection as before, we continue through the cycle..
  const isSameSelection:boolean = utilArrayIdentical(selectedIDs, _lastSelectedIDs);
  if (!isSameSelection) {
    _lastSelectedIDs = selectedIDs.slice();  // take copy
  }

  const operation: Operation = function (): void {
    if (!_entities.length || !_presetIDs) return;

    // Pick the next preset in the cycle...
    let graph: Graph = editor.staging.graph;
    const currPreset: Preset | null = schema.match(_entities[0], graph);
    const index: number = currPreset ? _presetIDs.indexOf(currPreset.id) : -1;
    const newPresetID = _presetIDs[(index + 1) % _presetIDs.length];
    const newPreset: Preset = schema.getScope('osm').presets.get(newPresetID)!;

    editor.beginTransaction();

    // Update all eligible entities...
    for (const entity of _entities) {
      graph = editor.staging.graph;   // note that staging graph changes each time we call perform
      const oldPreset: Preset = schema.match(entity, graph)!;
      const action = actionChangePreset(entity.id, oldPreset, newPreset, true /* skip field defaults */);
      editor.perform(action);
    }

    const options = { annotation: _annotation, selectedIDs: selectedIDs };
    if (isSameSelection && editor.getUndoAnnotation() === _annotation) {
      editor.commitAppend(options);
    } else {
      editor.commit(options);
    }

    editor.endTransaction();
    context.enter('select-osm', { selection: { osm: selectedIDs } });  // reselect
  };

  operation.available = function (): boolean {
    return _entities.length > 0 && !!_presetIDs;
  };

  operation.disabled = function (): false {
    return false;
  };

  operation.tooltip = function (): string {
    return l10n.t('operations.cycle_highway_tag.description');
  };

  operation.annotation = function (): string {
    return _annotation;
  };

  operation.id = 'cycle_highway_tag';
  operation.keys = ['⇧' + l10n.t('shortcuts.command.cycle_highway_tag.key')];
  operation.title = l10n.t('operations.cycle_highway_tag.title');
  operation.behavior = new KeyOperationBehavior(context, operation);

  return operation;
}
