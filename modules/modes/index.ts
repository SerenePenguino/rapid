/**
 * Modes module barrel file.
 * Exports all mode classes and the modes registry.
 * @module modes
 */
import { AbstractMode } from './AbstractMode';
import { AddNoteMode } from './AddNoteMode';
import { AddPointMode } from './AddPointMode';
import { BrowseMode } from './BrowseMode';
import { DragNodeMode } from './DragNodeMode';
import { DragNoteMode } from './DragNoteMode';
import { DrawAreaMode } from './DrawAreaMode';
import { DrawLineMode } from './DrawLineMode';
import { MoveMode } from './MoveMode';
import { RotateMode } from './RotateMode';
import { SaveMode } from './SaveMode';
import { SelectMode } from './SelectMode';
import { SelectOsmMode } from './SelectOsmMode';

export {
  AbstractMode,
  AddNoteMode,
  AddPointMode,
  BrowseMode,
  DragNodeMode,
  DragNoteMode,
  DrawAreaMode,
  DrawLineMode,
  MoveMode,
  RotateMode,
  SaveMode,
  SelectMode,
  SelectOsmMode  // someday, combine with SelectMode and have a single mode?
};

// Re-export types from types.ts for convenience
import type { ModeConstructor } from './types';
export type { Modes, ModeConstructor } from './types';

/**
 * Registry interface for available modes.
 * Contains a Map of mode IDs to their constructor functions.
 * Modes in the `available` collection will be instantiated at init time.
 */
interface ModeRegistry {
  /** Map of mode IDs to their constructors - modes here will be instantiated at init time */
  available: Map<ModeID, ModeConstructor>;
}

/**
 * Registry of available modes.
 * At init time, Context will instantiate any modes in the 'available' collection.
 */
export const modes: ModeRegistry = {
  available: new Map<ModeID, ModeConstructor>()
};

modes.available.set('add-note', AddNoteMode);
modes.available.set('add-point', AddPointMode);
modes.available.set('browse', BrowseMode);
modes.available.set('drag-node', DragNodeMode);
modes.available.set('drag-note', DragNoteMode);
modes.available.set('draw-area', DrawAreaMode);
modes.available.set('draw-line', DrawLineMode);
modes.available.set('move', MoveMode);
modes.available.set('rotate', RotateMode);
modes.available.set('save', SaveMode);
modes.available.set('select', SelectMode);
modes.available.set('select-osm', SelectOsmMode);
