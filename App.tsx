import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

// M0: proves the development build pipeline runs on the device.
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Hello world</Text>
      <Text style={styles.subtitle}>Big Boggle Solver — dev build</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 32, fontWeight: '600' },
  subtitle: { marginTop: 8, fontSize: 16, color: '#666' },
});
