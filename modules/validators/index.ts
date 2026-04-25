/**
 * Validators module - Rules that check map data for errors, warnings, and suggestions.
 *
 * Each validator is a factory function that accepts a `Context` and returns a
 * `ValidatorFunction`. Validators are run by the `ValidationSystem` and results
 * are displayed in the issues panel.
 *
 * @module
 */

// Types
export type { ValidatorFactory, ValidatorFunction, ValidatorResult } from './types';

// Validators
// export { validateAlmostJunction } from './almost_junction.ts';  // TODO FIX Tree.waySegments
export { validateAmbiguousCrossingTags } from './ambiguous_crossing_tags';
// export { validateCrossingWays } from './crossing_ways.ts';   // TODO FIX Tree.waySegments
export { validateCloseNodes } from './close_nodes';
export { validateCurbNodes } from './curb_nodes';
export { validateDisconnectedWay } from './disconnected_way';
export { validateDuplicateSegments } from './duplicate_segments';
export { validateInvalidFormat } from './invalid_format';
export { validateHelpRequest } from './help_request';
export { validateImpossibleOneway } from './impossible_oneway';
export { validateIncompatibleSource } from './incompatible_source';
export { validateMismatchedGeometry } from './mismatched_geometry';
export { validateMissingRole } from './missing_role';
export { validateMissingTag } from './missing_tag';
export { validateOutdatedTags } from './outdated_tags';
export { validatePrivateData } from './private_data';
// export { validateShortRoad } from './short_road';
export { validateSuspiciousName } from './suspicious_name';
export { validateUnsquareWay } from './unsquare_way';
export { validateYShapedConnection } from './y_shaped_connection';
