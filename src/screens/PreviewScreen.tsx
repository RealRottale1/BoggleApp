import { useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CAMERA_DENIED_MESSAGE, takePhoto } from '../camera';
import { AppButton } from '../components/AppButton';
import { detectBoard, type DetectResult } from '../vision/detectBoard';

type Props = {
  photoUri: string;
  onRetake: (uri: string) => void;
  onDetected: (result: DetectResult) => void;
};

export function PreviewScreen({ photoUri, onRetake, onDetected }: Props) {
  const [reading, setReading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const onSubmit = async () => {
    setReading(true);
    setMessage(null);
    const result = await detectBoard(photoUri);
    onDetected(result);
  };

  const onRetakePress = async () => {
    setMessage(null);
    const result = await takePhoto();
    if (result.kind === 'photo') onRetake(result.uri);
    else if (result.kind === 'denied') setMessage(CAMERA_DENIED_MESSAGE);
    else if (result.kind === 'error') setMessage(`Couldn't open the camera: ${result.message}`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Image source={{ uri: photoUri }} style={styles.photo} resizeMode="contain" />
      {message && <Text style={styles.message}>{message}</Text>}
      {reading ? (
        <View style={styles.loading}>
          <ActivityIndicator size="large" />
          <Text style={styles.loadingText}>Reading board...</Text>
        </View>
      ) : (
        <View style={styles.buttons}>
          <View style={styles.flex}>
            <AppButton title="Retake" variant="secondary" onPress={onRetakePress} />
          </View>
          <View style={styles.flex}>
            <AppButton title="Submit" onPress={onSubmit} />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  photo: { flex: 1 },
  message: { color: '#ff8a80', textAlign: 'center', padding: 12, fontSize: 16 },
  buttons: { flexDirection: 'row', gap: 12, padding: 16 },
  flex: { flex: 1 },
  loading: { padding: 16, alignItems: 'center', gap: 8 },
  loadingText: { color: '#fff', fontSize: 18 },
});
