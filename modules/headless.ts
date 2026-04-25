// @ts-nocheck
// Polyfills for missing JavaScript features.
import './polyfills';

// Core components to support a headless (no browser) Rapid for testing.
export * from './actions/index';
export * from './data/index';
export * from './geo/index';
export * from './lib/index';
export * from './services/index';
export * from './util/index';
export * from './validators/index';
export * from './mocks';

// These Systems and Services can work without browser and UI.
export { AbstractSystem } from './core/AbstractSystem';
export { AssetSystem } from './core/AssetSystem';
export { EditSystem } from './core/EditSystem';
export { FilterSystem } from './core/FilterSystem';
export { ImagerySystem } from './core/ImagerySystem';
export { LocalizationSystem } from './core/LocalizationSystem';
export { LocationSystem } from './core/LocationSystem';
export { MapSystem } from './core/MapSystem';
export { NetworkSystem } from './core/NetworkSystem';
export { PhotoSystem } from './core/PhotoSystem';
export { RapidSystem } from './core/RapidSystem';
export { SchemaSystem } from './core/SchemaSystem';
export { SchedulerSystem } from './core/SchedulerSystem';
export { SpatialSystem } from './core/SpatialSystem';
export { StorageSystem } from './core/StorageSystem';
export { StyleSystem } from './core/StyleSystem';
export { UploaderSystem } from './core/UploaderSystem';
export { UrlHashSystem } from './core/UrlHashSystem';
export { ValidationSystem } from './core/ValidationSystem';
export { WorkerSystem } from './core/WorkerSystem';

// Reexport only what our tests use, see iD#4379
import * as D3 from 'd3';
export const d3 = {
  select: D3.select,
  polygonArea: D3.polygonArea,
  polygonCentroid: D3.polygonCentroid,
  timerFlush: D3.timerFlush
};

// Reexport the sdk as a single `sdk` namespace.
// (This works because we know there are no name conflicts)
import * as SDKMATH from '@rapid-sdk/math';
import * as SDKUTIL from '@rapid-sdk/util';
export const sdk = { ...SDKMATH, ...SDKUTIL };
