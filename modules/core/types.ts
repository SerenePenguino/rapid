/**
 * Type definitions for the core module.
 * These types represent the application context and system interfaces.
 * @module
 */

import type { Context } from '../Context';

import type { AbstractSystem } from './AbstractSystem';
import type { AssetSystem } from './AssetSystem';
import type { EditSystem } from './EditSystem';
import type { FilterSystem } from './FilterSystem';
import type { GraphicsSystem } from './GraphicsSystem';
import type { ImagerySystem } from './ImagerySystem';
import type { LocalizationSystem } from './LocalizationSystem';
import type { LocationSystem } from './LocationSystem';
import type { MapSystem } from './MapSystem';
import type { Map3dSystem } from './Map3dSystem';
import type { NetworkSystem } from './NetworkSystem';
import type { PhotoSystem } from './PhotoSystem';
import type { RapidSystem } from './RapidSystem';
import type { SchedulerSystem } from './SchedulerSystem';
import type { SchemaSystem } from './SchemaSystem';
import type { SpatialSystem } from './SpatialSystem';
import type { StorageSystem } from './StorageSystem';
import type { StyleSystem } from './StyleSystem';
import type { UiSystem } from './UiSystem';
import type { UploaderSystem } from './UploaderSystem';
import type { UrlHashSystem } from './UrlHashSystem';
import type { ValidationSystem } from './ValidationSystem';
import type { WorkerSystem } from './WorkerSystem';

/** A System class constructor */
export type SystemConstructor = new (context: Context) => AbstractSystem;


/**
 * Container interface for all system instances.
 * Systems are accessed via `context.systems[systemID]`.
 * The index signature allows flexible access by system ID,
 * while specific properties provide type-safe access to known systems.
 */
export interface Systems {
  /** Index signature for flexible system access by ID */
  [key: SystemID]: AbstractSystem | undefined;

  assets?: AssetSystem;
  editor?: EditSystem;
  filters?: FilterSystem;
  gfx?: GraphicsSystem;
  imagery?: ImagerySystem;
  l10n?: LocalizationSystem;
  locations?: LocationSystem;
  map?: MapSystem;
  map3d?: Map3dSystem;
  network?: NetworkSystem;
  photos?: PhotoSystem;
  rapid?: RapidSystem;
  scheduler?: SchedulerSystem;
  schema?: SchemaSystem;
  spatial?: SpatialSystem;
  storage?: StorageSystem;
  styles?: StyleSystem;
  ui?: UiSystem;
  uploader?: UploaderSystem;
  urlhash?: UrlHashSystem;
  validator?: ValidationSystem;
  worker?: WorkerSystem;
}
