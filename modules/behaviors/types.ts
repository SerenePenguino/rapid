/**
 * Type definitions for the behaviors module.
 * These types represent the behavior instances container.
 * @module
 */

import type { Context } from '../Context';
import type { AbstractBehavior } from './AbstractBehavior';
import type { DragBehavior } from './DragBehavior';
import type { DrawBehavior } from './DrawBehavior';
import type { HoverBehavior } from './HoverBehavior';
import type { LassoBehavior } from './LassoBehavior';
import type { MapInteractionBehavior } from './MapInteractionBehavior';
import type { MapNudgeBehavior } from './MapNudgeBehavior';
import type { PasteBehavior } from './PasteBehavior';
import type { SelectBehavior } from './SelectBehavior';

/** A Behavior class constructor */
export type BehaviorConstructor = new (context: Context) => AbstractBehavior;

/**
 * Container interface for all behavior instances.
 * Behaviors are accessed via `context.behaviors[behaviorID]`.
 * The index signature allows flexible access by behavior ID,
 * while specific properties provide type-safe access to known behaviors.
 * Note: `KeyOperationBehavior` is not included as it's created dynamically per-operation.
 */
export interface Behaviors {
  /** Index signature for flexible behavior access by ID */
  [key: BehaviorID]: AbstractBehavior | undefined;

  drag?: DragBehavior;
  draw?: DrawBehavior;
  hover?: HoverBehavior;
  lasso?: LassoBehavior;
  mapInteraction?: MapInteractionBehavior;
  mapNudge?: MapNudgeBehavior;
  paste?: PasteBehavior;
  select?: SelectBehavior;
}
