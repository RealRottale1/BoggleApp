// Single place for vision settings (SPEC §4, §7).

/** Default model. Upgrade candidate: 'claude-opus-5-5' (compare in the M5 harness). */
export const VISION_MODEL = 'claude-sonnet-5-5';

/**
 * Thinking effort. Sonnet 5.5 always thinks and rejects temperature settings,
 * so effort is the speed/care control. 'medium' chosen 2026-12-03; tune in M5.
 */
export const VISION_EFFORT = 'medium' as const;

/** Long-edge size for the photo sent to Claude. Sonnet/Opus 5.5 are high-resolution models (max 2576 px). */
export const IMAGE_MAX_EDGE = 2576;
export const IMAGE_JPEG_QUALITY = 0.85;

/** Per-attempt request timeout and retries (SDK retries 429/5xx/connection errors). */
export const VISION_TIMEOUT_MS = 45_000;
export const VISION_MAX_RETRIES = 1;

/**
 * From .env (see .env.example). Ends up inside the app bundle: acceptable only
 * because this app is for personal use and never distributed (SPEC §7).
 */
export const VISION_API_KEY = process.env.EXPO_PUBLIC_VISION_API_KEY ?? '';
