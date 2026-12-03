// Vision prompt and response schema. Plain TypeScript with no React Native
// imports, so the M5 accuracy harness uses exactly the same prompt as the app.

export const BOARD_PROMPT = `You are reading a photo of a Boggle game board.

First decide whether the image shows a Boggle board: a square grid of letter dice that is 4x4 (Boggle, 16 dice), 5x5 (Big Boggle, 25 dice) or 6x6 (Super Big Boggle, 36 dice). Count the rows and columns carefully.

How to read the board:
- The dice are rotated at random angles. Read each die's letters in whatever orientation they appear.
- Some dice have a short line under the letter. It is only an orientation mark showing which way is up. Use it to tell apart letters that look alike when rotated, such as M and W, or N and Z. Never include the line in your output.
- A die shows one letter or two letters (for example Qu, Th, In, Er, He, An). Write a two-letter die as one token, such as "qu" or "th".
- A die whose face is a plain empty square (no letters) is a dead space. Write it as "#".
- Read the grid row by row as the board appears in the photo: top row first, each row from left to right.
- If a single die is hard to read, give your best guess. The user checks and corrects the board afterwards.

The board is NOT valid if any of these is true:
- The image is not a Boggle board.
- The grid is not exactly 4x4, 5x5 or 6x6.
- Any die shows a digit, a symbol other than the empty square, or any character other than the English letters a to z.
- Any die shows more than 2 letters.

Respond with JSON only:
- Valid board: {"valid": true, "size": <4, 5 or 6>, "board": "<size x size tokens>"}, where the tokens are lowercase letters or "#", separated by single spaces, top row first, left to right.
- Not a valid board: {"valid": false, "size": null, "board": null}`;

/** JSON schema for structured outputs (output_config.format). */
export const BOARD_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    valid: { type: 'boolean' },
    size: { type: ['integer', 'null'] },
    board: { type: ['string', 'null'] },
  },
  required: ['valid', 'size', 'board'],
  additionalProperties: false,
} as const;
