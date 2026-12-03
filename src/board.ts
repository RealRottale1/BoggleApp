// Board helpers shared by the screens and (via the vision parser) the M5 harness.
// A board is size x size tiles (4x4 Boggle, 5x5 Big Boggle, 6x6 Super Big
// Boggle), left to right, top to bottom. Each tile is 1-2 letters a-z, or
// BLANK ("#") for a dead space that can't be used in words.

export const BOARD_SIZES = [4, 5, 6] as const;
export type BoardSize = (typeof BOARD_SIZES)[number];
export const DEFAULT_BOARD_SIZE: BoardSize = 5;

export const BOARD_LABELS: Record<BoardSize, string> = {
  4: '4x4 Boggle',
  5: '5x5 Big',
  6: '6x6 Super Big',
};

export const BLANK = '#';
export const LETTER_TILE = /^[a-z]{1,2}$/;

export const isBlank = (tile: string): boolean => tile === BLANK;
export const isTileToken = (tile: string): boolean => isBlank(tile) || LETTER_TILE.test(tile);

export const emptyTiles = (size: BoardSize): string[] => Array<string>(size * size).fill('');

/** Board size implied by a tile count (16, 25 or 36), or null. */
export function boardSizeOf(tiles: { length: number }): BoardSize | null {
  return BOARD_SIZES.find((n) => n * n === tiles.length) ?? null;
}

/** Lowercases typed text and keeps at most 2 letters a-z. */
export function sanitizeTileInput(text: string): string {
  return text.toLowerCase().replace(/[^a-z]/g, '').slice(0, 2);
}

/** Display form of a stored (lowercase) tile, e.g. "th" -> "Th". Dead spaces show nothing. */
export function displayTile(tile: string): string {
  return tile && !isBlank(tile) ? tile[0].toUpperCase() + tile.slice(1) : '';
}

/** Parses "a b ch # ..." into 16, 25 or 36 tiles, or null if it isn't a valid board. */
export function parseBoardString(board: string): string[] | null {
  const tokens = board.trim().toLowerCase().split(/\s+/);
  return boardSizeOf(tokens) !== null && tokens.every(isTileToken) ? tokens : null;
}

export const isBoardComplete = (tiles: string[]): boolean =>
  boardSizeOf(tiles) !== null && tiles.every(isTileToken);

export const tilesToBoardString = (tiles: string[]): string => tiles.join(' ');
