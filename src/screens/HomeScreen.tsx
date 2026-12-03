import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CAMERA_DENIED_MESSAGE, takePhoto } from '../camera';
import { AppButton } from '../components/AppButton';

type Props = { onPhoto: (uri: string) => void };

export function HomeScreen({ onPhoto }: Props) {
  const [message, setMessage] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  const onTakePhoto = async () => {
    setBusy(true);
    setMessage(null);
    const result = await takePhoto();
    setBusy(false);
    setDenied(result.kind === 'denied');
    if (result.kind === 'photo') onPhoto(result.uri);
    else if (result.kind === 'denied') setMessage(CAMERA_DENIED_MESSAGE);
    else if (result.kind === 'error') setMessage(`Couldn't open the camera: ${result.message}`);
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Ultimate Boggle Solver</Text>
      <View style={styles.center}>
        <AppButton title="Take Photo" onPress={onTakePhoto} disabled={busy} />
        {message && <Text style={styles.message}>{message}</Text>}
        {denied && (
          <AppButton title="Open Settings" variant="secondary" onPress={() => Linking.openSettings()} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 24 },
  title: { fontSize: 28, fontWeight: '700', textAlign: 'center', marginTop: 24 },
  center: { flex: 1, justifyContent: 'center', gap: 16 },
  message: { fontSize: 16, color: '#b00020', textAlign: 'center' },
});
