/**
 * Core systems module barrel file.
 * Exports all system classes and the systems registry.
 * @module core
 */
import { AbstractSystem } from './AbstractSystem';
import { AssetSystem } from './AssetSystem';
import { EditSystem } from './EditSystem';
import { FilterSystem } from './FilterSystem';
import { GraphicsSystem } from './GraphicsSystem';
import { ImagerySystem } from './ImagerySystem';
import { LocalizationSystem } from './LocalizationSystem';
import { LocationSystem } from './LocationSystem';
import { Map3dSystem } from './Map3dSystem';
import { MapSystem } from './MapSystem';
import { NetworkSystem } from './NetworkSystem';
import { PhotoSystem } from './PhotoSystem';
import { RapidSystem } from './RapidSystem';
import { SchedulerSystem } from './SchedulerSystem';
import { SchemaSystem } from './SchemaSystem';
import { SpatialSystem } from './SpatialSystem';
import { StorageSystem } from './StorageSystem';
import { StyleSystem } from './StyleSystem';
import { UiSystem } from './UiSystem';
import { UploaderSystem } from './UploaderSystem';
import { UrlHashSystem } from './UrlHashSystem';
import { ValidationSystem } from './ValidationSystem';
import { WorkerSystem } from './WorkerSystem';

export {
  AbstractSystem,
  AssetSystem,
  EditSystem,
  FilterSystem,
  GraphicsSystem,
  ImagerySystem,
  LocalizationSystem,
  LocationSystem,
  Map3dSystem,
  MapSystem,
  NetworkSystem,
  PhotoSystem,
  RapidSystem,
  SchedulerSystem,
  SchemaSystem,
  SpatialSystem,
  StorageSystem,
  StyleSystem,
  UiSystem,
  UploaderSystem,
  UrlHashSystem,
  ValidationSystem,
  WorkerSystem
};

// Re-export types from types.ts for convenience
import type { SystemConstructor } from './types';
export type { Systems, SystemConstructor } from './types';

/**
 * Registry interface for available systems.
 * Contains a Map of system IDs to their constructor functions.
 * Systems in the `available` collection will be instantiated at init time.
 */
interface SystemRegistry {
  /** Map of system IDs to their constructors - systems here will be instantiated at init time */
  available: Map<SystemID, SystemConstructor>;
}

/**
 * Registry of available systems.
 * At init time, Context will instantiate any systems in the 'available' collection.
 */
export const systems: SystemRegistry = {
  available: new Map<SystemID, SystemConstructor>()
};

systems.available.set('assets', AssetSystem);
systems.available.set('editor', EditSystem);
systems.available.set('filters', FilterSystem);
systems.available.set('gfx', GraphicsSystem);
systems.available.set('imagery', ImagerySystem);
systems.available.set('l10n', LocalizationSystem);
systems.available.set('locations', LocationSystem);
systems.available.set('map', MapSystem);
systems.available.set('map3d', Map3dSystem);
systems.available.set('network', NetworkSystem);
systems.available.set('photos', PhotoSystem);
systems.available.set('rapid', RapidSystem);
systems.available.set('scheduler', SchedulerSystem);
systems.available.set('schema', SchemaSystem);
systems.available.set('spatial', SpatialSystem);
systems.available.set('storage', StorageSystem);
systems.available.set('styles', StyleSystem);
systems.available.set('ui', UiSystem);
systems.available.set('uploader', UploaderSystem);
systems.available.set('urlhash', UrlHashSystem);
systems.available.set('validator', ValidationSystem);
systems.available.set('worker', WorkerSystem);
