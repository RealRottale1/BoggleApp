import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { IMAGE_JPEG_QUALITY, IMAGE_MAX_EDGE } from '../config';

/** Downscales so the long edge is at most IMAGE_MAX_EDGE, re-encodes as JPEG, returns base64. */
export async function prepareImage(uri: string): Promise<string> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const longEdge = Math.max(original.width, original.height);

  let image = original;
  if (longEdge > IMAGE_MAX_EDGE) {
    const resize =
      original.width >= original.height ? { width: IMAGE_MAX_EDGE } : { height: IMAGE_MAX_EDGE };
    image = await ImageManipulator.manipulate(original).resize(resize).renderAsync();
  }

  const saved = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: IMAGE_JPEG_QUALITY,
    base64: true,
  });
  if (!saved.base64) throw new Error('Image encoding failed.');
  return saved.base64;
}
