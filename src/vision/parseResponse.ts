// Parses and validates the model's reply (SPEC §4 "Parsing and validation").
// No React Native imports: shared with the M5 harness.
import { parseBoardString } from '../board';

export type DetectResult = { ok: true; tiles: string[] } | { ok: false; reason: string };

export function parseVisionResponse(text: string): DetectResult {
  // Strip ```json fences if present.
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  let data: unknown;
  try {
    data = JSON.parse(cleaned);
  } catch {
    return { ok: false, reason: 'The response was not valid JSON.' };
  }
  if (typeof data !== 'object' || data === null) {
    return { ok: false, reason: 'The response was not a JSON object.' };
  }

  const { valid, board } = data as { valid?: unknown; board?: unknown };
  if (valid !== true) {
    return { ok: false, reason: "The photo wasn't recognised as a 5x5 Big Boggle board." };
  }
  if (typeof board !== 'string') {
    return { ok: false, reason: 'The response said valid but had no board.' };
  }
  const tiles = parseBoardString(board);
  if (!tiles) {
    return { ok: false, reason: 'The detected board was not 25 tiles of 1-2 letters a-z.' };
  }
  return { ok: true, tiles };
}
