// Vision prompt and response schema. Plain TypeScript with no React Native
// imports, so the M5 accuracy harness uses exactly the same prompt as the app.

export const BOARD_PROMPT = `You are reading a photo of a Big Boggle game board.

First decide whether the image shows a Big Boggle board: a 5x5 grid of 25 letter dice.

How to read the board:
- The dice are rotated at random angles. Read each die's letters in whatever orientation they appear.
- Some dice have a short line under the letter. It is only an orientation mark showing which way is up. Use it to tell apart letters that look alike when rotated, such as M and W, or N and Z. Never include the line in your output.
- A die shows one letter or two letters (for example Qu, Th, In, Er, He, An). Write a two-letter die as one token, such as "qu" or "th".
- Read the grid row by row as the board appears in the photo: top row first, each row from left to right.
- If a single die is hard to read, give your best guess. The user checks and corrects the board afterwards.

The board is NOT valid if any of these is true:
- The image is not a Big Boggle board.
- The grid is not exactly 5 rows by 5 columns.
- Any die shows a digit, a symbol, a blank face, or any character other than the English letters a to z.
- Any die shows more than 2 letters.

Respond with JSON only:
- Valid board: {"valid": true, "board": "<25 tokens>"}, where the 25 tokens are lowercase, separated by single spaces, top row first, left to right.
- Not a valid board: {"valid": false, "board": null}`;

/** JSON schema for structured outputs (output_config.format). */
export const BOARD_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    valid: { type: 'boolean' },
    board: { type: ['string', 'null'] },
  },
  required: ['valid', 'board'],
  additionalProperties: false,
} as const;
