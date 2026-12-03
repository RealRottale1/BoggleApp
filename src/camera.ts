import * as ImagePicker from 'expo-image-picker';

export type PhotoResult =
  | { kind: 'photo'; uri: string }
  | { kind: 'canceled' }
  | { kind: 'denied' }
  | { kind: 'error'; message: string };

/** Opens the system camera (camera only, no photo library). */
export async function takePhoto(): Promise<PhotoResult> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { kind: 'denied' };

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: false,
      quality: 0.9,
      exif: false,
    });
    if (result.canceled || result.assets.length === 0) return { kind: 'canceled' };
    return { kind: 'photo', uri: result.assets[0].uri };
  } catch (e) {
    return { kind: 'error', message: e instanceof Error ? e.message : String(e) };
  }
}

export const CAMERA_DENIED_MESSAGE =
  'Camera access is turned off. Allow it in Settings › Boggle Solver › Camera, then try again.';
