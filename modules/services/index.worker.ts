import { osmServiceListeners } from './OsmService.worker';

/** Listeners provided by this file */
export const serviceListeners: ListenerRegistry = {
  ...osmServiceListeners,
};
