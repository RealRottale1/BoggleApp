// Board helpers shared by the edit screen and (M4) vision-response parsing.
// A board is 25 tiles, left to right, top to bottom; each tile is 1-2 letters a-z.

export const BOARD_SIZE = 5;
export const TILE_COUNT = BOARD_SIZE * BOARD_SIZE;
export const TILE_PATTERN = /^[a-z]{1,2}$/;

export const emptyTiles = (): string[] => Array<string>(TILE_COUNT).fill('');

/** Lowercases typed text and keeps at most 2 letters a-z. */
export function sanitizeTileInput(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, '').slice(0, 2);
}

/** Display form of a stored (lowercase) tile, e.g. "th" -> "Th". */
export function displayTile(tile: string): string {
  return tile ? tile[0].toUpperCase() + tile.slice(1) : '';
}

/** Parses "a b ch ..." into 25 lowercase tiles, or null if it isn't a valid board. */
export function parseBoardString(board: string): string[] | null {
  const tokens = board.trim().toLowerCase().split(/\s+/);
  return tokens.length === TILE_COUNT && tokens.every((t) => TILE_PATTERN.test(t)) ? tokens : null;
}

export const isBoardComplete = (tiles: string[]): boolean =>
  tiles.length === TILE_COUNT && tiles.every((t) => TILE_PATTERN.test(t));

export const tilesToBoardString = (tiles: string[]): string => tiles.join(' ');
