import { useMemo } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';

type Props = { words: string[]; onScanAnother: () => void };

/** Groups words by length (longest first), A-Z within each group. */
function groupByLength(words: string[]) {
  const groups = new Map<number, string[]>();
  for (const w of words) {
    const list = groups.get(w.length);
    if (list) list.push(w);
    else groups.set(w.length, [w]);
  }
  return [...groups.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([length, list]) => ({ length, data: [...list].sort() }));
}

export function ResultsScreen({ words, onScanAnother }: Props) {
  const sections = useMemo(() => groupByLength(words), [words]);

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.total}>
        {words.length} {words.length === 1 ? 'word' : 'words'} found
      </Text>
      <SectionList
        style={styles.list}
        sections={sections}
        keyExtractor={(w) => w}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <Text style={styles.header}>
            {section.length} letters · {section.data.length}
          </Text>
        )}
        renderItem={({ item }) => <Text style={styles.word}>{item}</Text>}
        ListEmptyComponent={<Text style={styles.empty}>No words found on this board.</Text>}
      />
      <View style={styles.footer}>
        <AppButton title="Scan another board" onPress={onScanAnother} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  total: { fontSize: 24, fontWeight: '700', padding: 16 },
  list: { flex: 1 },
  header: {
    fontSize: 16,
    fontWeight: '700',
    backgroundColor: '#e8edf5',
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  word: { fontSize: 18, paddingVertical: 4, paddingHorizontal: 16 },
  empty: { padding: 16, color: '#666' },
  footer: { padding: 16 },
});
