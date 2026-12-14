import type { Game } from '../types/index.ts';
import { listOf } from './filters.ts';

// How a game's box is drawn while it has no art of its own.
//
// Sprint 0, provisional: the kind of box is guessed from the game's format, and the colour only spreads the palette
// along the shelf. Both become data once Ángela decides how the 113 boxes get made (docs/DESIGN_DIRECTION.md).

/** tuck: a small upright deck box. standard: a medium box. big: a large square box with a board inside. */
export type BoxKind = 'tuck' | 'standard' | 'big';

export function boxKind(game: Game): BoxKind {
  const format = listOf(game, 'format');
  if (format.includes('Main Board') || format.includes('Player Boards')) return 'big';
  const onlyCards = format.length > 0 && format.every(item => item === 'Cards' || item === 'Minimal Cards');
  return onlyCards ? 'tuck' : 'standard';
}

/** The colours of the wooden pieces, in an order that keeps neighbours apart. */
export const BOX_HUES = ['red', 'blue', 'yellow', 'green', 'purple', 'orange', 'pink', 'brown', 'gray'] as const;
export type BoxHue = (typeof BOX_HUES)[number];

export function boxHue(game: Game): BoxHue {
  return BOX_HUES[(game.id * 4) % BOX_HUES.length];
}

/**
 * The five games of the first tournament go first in every test, with a box drawn for them.
 * These are stand-ins drawn in code, not the real covers: the real ones need photos of Ángela's boxes.
 */
export const DRAWN_BOXES: Record<number, 'bleff' | 'torito' | 'wingspan' | 'flip7' | 'towers'> = {
  39: 'bleff',
  60: 'torito',
  102: 'wingspan',
  103: 'flip7',
  111: 'towers',
};
