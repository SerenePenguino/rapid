export * from './parsers/index';

import { AbstractData } from './AbstractData';
import { GeoJSONData } from './GeoJSONData';
import { MarkerData } from './MarkerData';  // was "QAItem"
import { OsmChangeset } from './OsmChangeset';
import { OsmEntity } from './OsmEntity';
import { OsmNode } from './OsmNode';
import { OsmRelation } from './OsmRelation';
import { OsmWay } from './OsmWay';
import type { Context } from '../Context';

export {
  AbstractData,
  GeoJSONData,
  MarkerData,
  OsmChangeset,
  OsmEntity,
  OsmNode,
  OsmRelation,
  OsmWay,
};

// Re-export types
export type { AbstractDataProps } from './AbstractData';
export type { GeoJSONProps } from './GeoJSONData';
export type { MarkerProps } from './MarkerData';
export type { OsmChangesetProps, OsmChanges } from './OsmChangeset';
export type { OsmEntityProps } from './OsmEntity';
export type { OsmNodeProps } from './OsmNode';
export type { OsmRelationProps, IndexedMember } from './OsmRelation';
export type { OsmWayProps, Segment } from './OsmWay';
export type * from './types';


/**
 * createOsmEntity
 * This function allows us to construct the correct OSM Entity type.
 * If passed another OSM Entity, inspect its constructor.
 * If passed context and properties, inspect its `id` or `type` properties.
 * @param otherOrContext - copy another data element, or pass application context
 * @param props - Properties to assign to the data element
 */
export function createOsmEntity(
  otherOrContext: AbstractData | Context,
  props: Record<string, unknown> = {}
): OsmEntity {
  if (otherOrContext instanceof AbstractData) {  // copy other
    const Type = otherOrContext.constructor as new (other: AbstractData, props: Record<string, unknown>) => OsmEntity;
    return new Type(otherOrContext, props);

  } else {
    const context = otherOrContext;

    // Determine what type to create
    let type = props.type as string | undefined;
    if (!type) {
      const id = props.id as string | undefined;
      if (id) {
        type = OsmEntity.type(id);
      }
    }

    if (type === 'node') {
      return new OsmNode(context, props as any);
    } else if (type === 'way') {
      return new OsmWay(context, props as any);
    } else if (type === 'relation') {
      return new OsmRelation(context, props as any);
    } else if (type === 'changeset') {
      return new OsmChangeset(context, props as any);
    } else {
      return new OsmEntity(context, props as any);  // an untyped OsmEntity - avoid doing this.
    }
  }
}
