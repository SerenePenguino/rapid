
import { Extent, vecSubtract, Viewport } from '@rapid-sdk/math';
import { actionCopyEntities, CopyEntitiesAction } from '../actions/copy_entities';
import { actionMove } from '../actions/move';
import { utilCmd } from '../util/cmd';
import { EditSystem, GraphicsSystem, LocalizationSystem, MapSystem } from '../core';
import { Graph } from '../lib';
import { OsmEntity, Vec2 } from '../data';
import { AbstractPixiLayer } from '../pixi';

import type { Context } from '../Context';
import type { Operation } from './types';

/// @see `PasteBehavior`
export function operationPaste(context: Context): Operation {

  // blind assertions
  const editor: EditSystem = context.systems.editor!;
  const gfx: GraphicsSystem = context.systems.gfx!;
  const l10n: LocalizationSystem = context.systems.l10n!;
  const map: MapSystem = context.systems.map!;

  const operation: Operation = function(): void {

    // Note: nearly the same code appears in both PasteBehavior and PasteOperation
    const copyGraph: Graph = context.copyGraph!;
    const copyIDs: string[] = context.copyIDs;
    if (!copyIDs.length) return;   // Nothing to copy..

    // Prevent paste if the pasted object would be invisible (see iD#10000)
    const osmLayer: AbstractPixiLayer | undefined = gfx.scene?.layers.get('osm');
    if (!osmLayer?.enabled) return;

    const action: CopyEntitiesAction = actionCopyEntities(copyIDs, copyGraph);
    editor.beginTransaction();
    editor.perform(action);

    const currGraph: Graph = editor.staging.graph;
    const copies: Record<string, OsmEntity> = action.copies();

    const originalIDs: Set<EntityID> = new Set<EntityID>();
    for (const entity of Object.values(copies)) {
      originalIDs.add(entity.id);
    }

    let extent: Extent = new Extent();
    const newIDs: EntityID[] = [];
    for (const [entityID, newEntity] of Object.entries(copies)) {
      const oldEntity: OsmEntity = copyGraph.entity(entityID);

      extent = extent.extend(oldEntity.extent()!);

      // Exclude child nodes from newIDs if their parent way was also copied.
      const parents = currGraph.parentWays(newEntity);
      const parentCopied = parents.some(parent => originalIDs.has(parent.id));

      if (!parentCopied) {
        newIDs.push(newEntity.id);
      }
    }

    // Move pasted features to where mouse pointer is..
    // (or center of map if there is no readily available pointer coordinate)
    const viewport: Viewport = context.viewport;
    const copyLoc: Vec2 = context.copyLoc!;
    const copyPoint: Vec2 = (copyLoc && viewport.project(copyLoc)) || viewport.project(extent.center());
    const delta: Vec2 = vecSubtract(map.mouse(), copyPoint);
    const annotation: string = l10n.t('operations.paste.annotation', { n: newIDs.length });

    editor.perform(actionMove(newIDs, delta, viewport));
    editor.commit({ annotation: annotation, selectedIDs: newIDs });
    editor.endTransaction();

    // Put the user in move mode so they can place the pasted features
    context.enter('move', { selection: { osm: newIDs }} );
  };


  operation.available = function(): boolean {
    return context.mode?.id === 'browse';
  };


  operation.disabled = function(): boolean {
    return context.copyIDs.length === 0;
  };

  operation.tooltip = function(): string {
    const oldGraph: Graph = context.copyGraph!;
    const ids: EntityID[] = context.copyIDs;
    if (!ids.length) {
      return l10n.t('operations.paste.nothing_copied');
    }
    return l10n.t('operations.paste.description', {
      feature: l10n.displayLabel(oldGraph.entity(ids[0]), oldGraph),
      n: ids.length
    });
  };

  operation.annotation = function(): string {
    const ids: EntityID[] = context.copyIDs;
    return l10n.t('operations.paste.annotation', { n: ids.length });
  };

  operation.id = 'paste';
  operation.keys = [ utilCmd('⌘V') ];
  operation.title = l10n.t('operations.paste.title');

  return operation;
}
