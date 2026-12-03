import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { Button, FlatList, StyleSheet, Text, View } from 'react-native';

import BoggleSolver from './modules/boggle-solver/src/BoggleSolverModule';
import type { SolveResult } from './modules/boggle-solver/src/BoggleSolver.types';

// M2: hardcoded board to prove the JS -> native C++ bridge on the device.
const TEST_BOARD = 's e r s p a l t e i n r e s t d a qu o n e t h i s';

export default function App() {
  const [result, setResult] = useState<SolveResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const runSolve = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      setResult(await BoggleSolver.solve(TEST_BOARD));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }, []);

  const s = result?.stats;
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Solver bridge test</Text>
      <Text style={styles.mono}>{TEST_BOARD}</Text>
      <Button title={busy ? 'Solving…' : result ? 'Solve again' : 'Solve'} onPress={runSolve} disabled={busy} />
      {error && <Text style={styles.error}>Error: {error}</Text>}
      {s && result && (
        <View style={styles.stats}>
          <Text style={styles.count}>{result.words.length} words</Text>
          <Text>
            Time: {s.totalMs.toFixed(1)} ms (load {s.loadMs.toFixed(1)}, filter+trie{' '}
            {s.buildMs.toFixed(1)}, search {s.dfsMs.toFixed(1)})
          </Text>
          <Text>
            Trie: {s.trieNodes} nodes, {(s.trieBytes / 1048576).toFixed(2)} MB · word list{' '}
            {(s.dictionaryBytes / 1048576).toFixed(2)} MB
          </Text>
          <Text>
            App memory: {s.appFootprintBeforeMB.toFixed(1)} → {s.appFootprintAfterMB.toFixed(1)} MB
          </Text>
        </View>
      )}
      <FlatList
        style={styles.list}
        data={result?.words ?? []}
        keyExtractor={(w) => w}
        renderItem={({ item }) => <Text style={styles.word}>{item}</Text>}
      />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', paddingHorizontal: 16, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: '600', marginTop: 8 },
  mono: { fontFamily: 'Menlo', marginVertical: 8 },
  error: { color: '#b00020', marginTop: 8 },
  stats: { marginTop: 8, gap: 2 },
  count: { fontSize: 18, fontWeight: '600' },
  list: { marginTop: 8 },
  word: { fontSize: 16, paddingVertical: 2 },
});
