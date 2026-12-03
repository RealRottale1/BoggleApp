import { parseBoardString } from '../board';

export type DetectResult = { ok: true; tiles: string[] } | { ok: false; reason: string };

// M3 MOCK. Replaced by the real Claude vision call in M4.
// Alternates success / failure on each call so both edit-screen paths can be
// tested on the phone.
const MOCK_BOARD = 's e r s p a l t e i n r e s t d a qu o n e t h i s';
let mockCalls = 0;

export async function detectBoard(photoUri: string): Promise<DetectResult> {
  void photoUri; // used by the real implementation
  await new Promise((resolve) => setTimeout(resolve, 1200));
  mockCalls += 1;
  if (mockCalls % 2 === 0) {
    return { ok: false, reason: 'Mock result: pretending the board could not be read.' };
  }
  const tiles = parseBoardString(MOCK_BOARD);
  return tiles ? { ok: true, tiles } : { ok: false, reason: 'Mock board is invalid.' };
}
