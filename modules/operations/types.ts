import { KeyOperationBehavior } from '../behaviors';
import { Context } from '../Context';

export interface Operation {
  (): void;  // this is not a class because the constructed instances are immediately callable as functions
  id: OperationID;
  keys: string[];
  title: string;
  available(): boolean;
  disabled(): string | boolean;
  annotation(): string;
  tooltip(): string;

  behavior?: KeyOperationBehavior; // paste has no Behavior
  availableForKeypress?(): boolean;
  point?:(any); // one off for copy?
  mouseOnly?: boolean; // one of for move?
  relatedEntityIds?(): EntityID[]; // in disconnect
}

export type OperationFactory = (context: Context, entityIds: EntityID[]) => Operation;
