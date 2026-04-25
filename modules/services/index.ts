import { EsriService } from './EsriService';
import { GeoScribbleService } from './GeoScribbleService';
import { KartaviewService } from './KartaviewService';
import { KeepRightService } from './KeepRightService';
import { MapillaryService } from './MapillaryService';
import { MapRouletteService } from './MapRouletteService';
import { MapWithAIService } from './MapWithAIService';
import { NominatimService } from './NominatimService';
import { NsiService } from './NsiService';
import { OsmService } from './OsmService';
import { OsmoseService } from './OsmoseService';
import { OsmWikibaseService } from './OsmWikibaseService';
import { OvertureService } from './OvertureService';
import { StreetsideService } from './StreetsideService';
import { TaginfoService } from './TaginfoService';
import { VectorTileService } from './VectorTileService';
import { WaybackService } from './WaybackService';
import { WikidataService } from './WikidataService';
import { WikipediaService } from './WikipediaService';

import type { ServiceConstructor } from './types';

export {
  EsriService,
  GeoScribbleService,
  KartaviewService,
  KeepRightService,
  MapillaryService,
  MapRouletteService,
  MapWithAIService,
  NominatimService,
  NsiService,
  OsmService,
  OsmoseService,
  OsmWikibaseService,
  OvertureService,
  StreetsideService,
  TaginfoService,
  VectorTileService,
  WaybackService,
  WikidataService,
  WikipediaService
};

export type { Services, ServiceConstructor } from './types';

/** Registry for available service constructors */
interface ServiceRegistry {
  available: Map<ServiceID, ServiceConstructor>;
}

// At init time, we will instantiate any that are in the 'available' collection.
export const services: ServiceRegistry = {
  available: new Map<ServiceID, ServiceConstructor>()
};

services.available.set('esri', EsriService);
services.available.set('geoscribble', GeoScribbleService);
services.available.set('kartaview', KartaviewService);
services.available.set('keepright', KeepRightService);
services.available.set('mapillary', MapillaryService);
services.available.set('maproulette', MapRouletteService);
services.available.set('mapwithai', MapWithAIService);
services.available.set('nominatim', NominatimService);
services.available.set('nsi', NsiService);
services.available.set('osm', OsmService);
services.available.set('osmose', OsmoseService);
services.available.set('osmwikibase', OsmWikibaseService);
services.available.set('overture', OvertureService);
services.available.set('streetside', StreetsideService);
services.available.set('taginfo', TaginfoService);
services.available.set('vectortile', VectorTileService);
services.available.set('wayback', WaybackService);
services.available.set('wikidata', WikidataService);
services.available.set('wikipedia', WikipediaService);
