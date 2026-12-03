// Import the SDK's CommonJS entry explicitly. Metro otherwise resolves the ESM
// build (index.mjs), whose circular import between beta messages and the tool
// runner fails under Metro's ESM interop ("Cannot read property
// 'BetaToolRunner' of undefined" at startup).
import Anthropic from '@anthropic-ai/sdk/index.js';

import {
  VISION_API_KEY,
  VISION_EFFORT,
  VISION_MAX_RETRIES,
  VISION_MODEL,
  VISION_TIMEOUT_MS,
} from '../config';
import { prepareImage } from './prepareImage';
import { BOARD_PROMPT, BOARD_RESPONSE_SCHEMA } from './prompt';
import { type DetectResult, parseVisionResponse } from './parseResponse';

export type { DetectResult };

let client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!client) {
    client = new Anthropic({
      apiKey: VISION_API_KEY,
      // The key is bundled into this personal-use app on purpose (SPEC §7).
      dangerouslyAllowBrowser: true,
      timeout: VISION_TIMEOUT_MS,
      maxRetries: VISION_MAX_RETRIES,
    });
  }
  return client;
}

/** One Messages API call per scan. Any failure becomes { ok: false } -> manual entry. */
export async function detectBoard(photoUri: string): Promise<DetectResult> {
  if (!VISION_API_KEY) {
    return { ok: false, reason: 'No API key set. Add EXPO_PUBLIC_VISION_API_KEY to .env.' };
  }

  let imageBase64: string;
  try {
    imageBase64 = await prepareImage(photoUri);
  } catch (e) {
    return { ok: false, reason: `Couldn't prepare the photo: ${errorText(e)}` };
  }

  try {
    const response = await getClient().beta.messages.create({
      model: VISION_MODEL,
      max_tokens: 16000,
      // Server-side refusal fallback (opt-in): if a safety classifier declines,
      // the API re-runs the request on a fallback model in the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: {
        effort: VISION_EFFORT,
        format: { type: 'json_schema', schema: BOARD_RESPONSE_SCHEMA },
      },
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 },
            },
            { type: 'text', text: BOARD_PROMPT },
          ],
        },
      ],
    });

    if (response.stop_reason === 'refusal') {
      return { ok: false, reason: 'The model declined to read this photo.' };
    }
    if (response.stop_reason === 'max_tokens') {
      return { ok: false, reason: 'The response was cut off.' };
    }
    const text = response.content
      .map((block) => (block.type === 'text' ? block.text : ''))
      .join('');
    return parseVisionResponse(text);
  } catch (e) {
    return { ok: false, reason: describeApiError(e) };
  }
}

function describeApiError(e: unknown): string {
  if (e instanceof Anthropic.APIConnectionTimeoutError) return 'The request timed out.';
  if (e instanceof Anthropic.APIConnectionError) return 'Network error: check your connection.';
  if (e instanceof Anthropic.AuthenticationError) return 'The API key was rejected.';
  if (e instanceof Anthropic.RateLimitError) return 'Rate limited by the API. Try again shortly.';
  if (e instanceof Anthropic.BadRequestError) return `The API rejected the request: ${e.message}`;
  if (e instanceof Anthropic.APIError) return `API error ${e.status ?? ''}: ${e.message}`;
  return `Unexpected error: ${errorText(e)}`;
}

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));
