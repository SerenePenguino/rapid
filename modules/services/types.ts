/**
 * Type definitions for the services module.
 * These types represent the service instances container and constructor.
 * @module
 */

import type { Context } from '../Context';
import type { AbstractSystem } from '../core/AbstractSystem';

import type { EsriService } from './EsriService';
import type { GeoScribbleService } from './GeoScribbleService';
import type { KartaviewService } from './KartaviewService';
import type { KeepRightService } from './KeepRightService';
import type { MapillaryService } from './MapillaryService';
import type { MapRouletteService } from './MapRouletteService';
import type { MapWithAIService } from './MapWithAIService';
import type { NominatimService } from './NominatimService';
import type { NsiService } from './NsiService';
import type { OsmService } from './OsmService';
import type { OsmoseService } from './OsmoseService';
import type { OsmWikibaseService } from './OsmWikibaseService';
import type { OvertureService } from './OvertureService';
import type { StreetsideService } from './StreetsideService';
import type { TaginfoService } from './TaginfoService';
import type { VectorTileService } from './VectorTileService';
import type { WaybackService } from './WaybackService';
import type { WikidataService } from './WikidataService';
import type { WikipediaService } from './WikipediaService';

/** A Service class constructor */
export type ServiceConstructor = new (context: Context) => AbstractSystem;

/**
 * Container interface for all service instances.
 * Services are accessed via `context.services[serviceID]`.
 * The index signature allows flexible access by service ID,
 * while specific properties provide type-safe access to known services.
 */
export interface Services {
  /** Index signature for flexible service access by ID */
  [key: ServiceID]: AbstractSystem | undefined;

  esri?: EsriService;
  geoscribble?: GeoScribbleService;
  kartaview?: KartaviewService;
  keepright?: KeepRightService;
  mapillary?: MapillaryService;
  maproulette?: MapRouletteService;
  mapwithai?: MapWithAIService;
  nominatim?: NominatimService;
  nsi?: NsiService;
  osm?: OsmService;
  osmose?: OsmoseService;
  osmwikibase?: OsmWikibaseService;
  overture?: OvertureService;
  streetside?: StreetsideService;
  taginfo?: TaginfoService;
  vectortile?: VectorTileService;
  wayback?: WaybackService;
  wikidata?: WikidataService;
  wikipedia?: WikipediaService;
}
