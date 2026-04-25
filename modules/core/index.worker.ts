import { networkListeners } from './NetworkSystem.worker';

/** Listeners provided by this file */
export const coreListeners: ListenerRegistry = {
  ...networkListeners
};
