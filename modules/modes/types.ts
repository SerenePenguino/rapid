/**
 * Type definitions for the modes module.
 * These types represent the mode instances container and constructor.
 * @module
 */

import type { Context } from '../Context';

import type { AbstractMode } from './AbstractMode';
import type { AddNoteMode } from './AddNoteMode';
import type { AddPointMode } from './AddPointMode';
import type { BrowseMode } from './BrowseMode';
import type { DragNodeMode } from './DragNodeMode';
import type { DragNoteMode } from './DragNoteMode';
import type { DrawAreaMode } from './DrawAreaMode';
import type { DrawLineMode } from './DrawLineMode';
import type { MoveMode } from './MoveMode';
import type { RotateMode } from './RotateMode';
import type { SaveMode } from './SaveMode';
import type { SelectMode } from './SelectMode';
import type { SelectOsmMode } from './SelectOsmMode';

/** A Mode class constructor */
export type ModeConstructor = new (context: Context) => AbstractMode;

/**
 * Container interface for all mode instances.
 * Modes are accessed via `context.modes[modeID]`.
 * The index signature allows flexible access by mode ID,
 * while specific properties provide type-safe access to known modes.
 */
export interface Modes {
  /** Index signature for flexible mode access by ID */
  [key: ModeID]: AbstractMode | undefined;

  'add-note'?: AddNoteMode;
  'add-point'?: AddPointMode;
  'browse'?: BrowseMode;
  'drag-node'?: DragNodeMode;
  'drag-note'?: DragNoteMode;
  'draw-area'?: DrawAreaMode;
  'draw-line'?: DrawLineMode;
  'move'?: MoveMode;
  'rotate'?: RotateMode;
  'save'?: SaveMode;
  'select'?: SelectMode;
  'select-osm'?: SelectOsmMode;
}
