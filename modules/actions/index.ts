/**
 * Actions module - Pure functions that transform a Graph.
 *
 * Actions are the building blocks of all edits in Rapid. They are pure functions
 * that take a Graph and return a modified Graph. Actions should call `graph.commit()`
 * at the end to finalize changes.
 *
 * Some actions support transitions (smooth animations) via an optional `t` parameter.
 * Some actions can be disabled, reporting a reason string via a `disabled()` method.
 *
 * @module
 */

// Types
export type { Action } from './types';
export type { CopyEntitiesAction } from './copy_entities';
export type { DisconnectAction, DisconnectConnection } from './disconnect';
export type { ExtractAction } from './extract';
export type { InsertPair } from './add_member';
export type { Midpoint } from './add_midpoint';
export type { ReflectAction } from './reflect';
export type { SplitAction } from './split';

// Actions
export { actionAddEntity } from './add_entity';
export { actionAddMember } from './add_member';
export { actionAddMidpoint } from './add_midpoint';
export { actionAddVertex } from './add_vertex';
export { actionChangeMember } from './change_member';
export { actionChangePreset } from './change_preset';
export { actionChangeTags } from './change_tags';
export { actionCircularize } from './circularize';
export { actionConnect } from './connect';
export { actionCopyEntities } from './copy_entities';
export { actionDeleteMember } from './delete_member';
export { actionDeleteMembers } from './delete_members';
export { actionDeleteMultiple } from './delete_multiple';
export { actionDeleteNode } from './delete_node';
export { actionDeleteRelation } from './delete_relation';
export { actionDeleteWay } from './delete_way';
export { actionDiscardTags } from './discard_tags';
export { actionDisconnect } from './disconnect';
export { actionExtract } from './extract';
export { actionJoin } from './join';
export { actionMerge } from './merge';
export { actionMergeNodes } from './merge_nodes';
export { actionMergePolygon } from './merge_polygon';
export { actionMergeRemoteChanges } from './merge_remote_changes';
export { actionMove } from './move';
export { actionMoveMember } from './move_member';
export { actionMoveNode } from './move_node';
export { actionNoop } from './noop';
export { actionOrthogonalize } from './orthogonalize';
export { actionRapidAcceptFeature } from './rapid_accept_feature';
export { actionReflect } from './reflect';
export { actionRestrictTurn } from './restrict_turn';
export { actionReverse } from './reverse';
export { actionRevert } from './revert';
export { actionRotate } from './rotate';
export { actionScale } from './scale';
export { actionSplit } from './split';
export { actionStraightenNodes } from './straighten_nodes';
export { actionStraightenWay } from './straighten_way';
export { actionSyncCrossingTags } from './sync_crossing_tags';
export { actionUnrestrictTurn } from './unrestrict_turn';
export { actionUpgradeTags } from './upgrade_tags';
