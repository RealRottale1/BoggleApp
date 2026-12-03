import * as Clipboard from 'expo-clipboard';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '../components/AppButton';
import { BoardView } from '../components/BoardView';

type Props = {
  tiles: string[];
  words: string[];
  /** paths[i] spells words[i] (tile indices in order). */
  paths: number[][];
  onEditBoard: () => void;
  onScanAnother: () => void;
};

type Item = { word: string; path: number[] };

/** Groups words by length (longest first), A-Z within each group. */
function groupByLength(words: string[], paths: number[][]) {
  const groups = new Map<number, Item[]>();
  words.forEach((word, i) => {
    const item = { word, path: paths[i] ?? [] };
    const list = groups.get(word.length);
    if (list) list.push(item);
    else groups.set(word.length, [item]);
  });
  return [...groups.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([length, list]) => ({
      length,
      data: [...list].sort((a, b) => (a.word < b.word ? -1 : a.word > b.word ? 1 : 0)),
    }));
}

export function ResultsScreen({ tiles, words, paths, onEditBoard, onScanAnother }: Props) {
  const sections = useMemo(() => groupByLength(words, paths), [words, paths]);
  const [selected, setSelected] = useState<Item | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    [],
  );

  const copy = async (word: string) => {
    await Clipboard.setStringAsync(word);
    setCopied(word);
    if (copiedTimer.current) clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(null), 1500);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.top}>
        <View style={styles.titleRow}>
          <Text style={styles.total}>
            {words.length} {words.length === 1 ? 'word' : 'words'} found
          </Text>
          <Pressable accessibilityRole="button" onPress={onEditBoard} hitSlop={8}>
            <Text style={styles.link}>Edit board</Text>
          </Pressable>
        </View>
        <BoardView tiles={tiles} path={selected?.path} />
        <Text style={styles.hint}>
          {selected ? `“${selected.word}” · tap it again to clear` : 'Tap a word to see it on the board'}
        </Text>
      </View>

      <SectionList
        style={styles.list}
        sections={sections}
        keyExtractor={(item) => item.word}
        stickySectionHeadersEnabled
        renderSectionHeader={({ section }) => (
          <Text style={styles.header}>
            {section.length} letters · {section.data.length}
          </Text>
        )}
        renderItem={({ item }) => {
          const isSelected = selected?.word === item.word;
          return (
            <View style={[styles.row, isSelected && styles.rowSelected]}>
              <Pressable
                style={styles.wordArea}
                accessibilityRole="button"
                accessibilityLabel={`Show ${item.word} on the board`}
                onPress={() => setSelected(isSelected ? null : item)}>
                <Text style={[styles.word, isSelected && styles.wordSelected]}>{item.word}</Text>
              </Pressable>
              <Pressable
                style={styles.copy}
                accessibilityRole="button"
                accessibilityLabel={`Copy ${item.word}`}
                hitSlop={6}
                onPress={() => copy(item.word)}>
                <Text style={styles.copyText}>{copied === item.word ? 'Copied' : 'Copy'}</Text>
              </Pressable>
            </View>
          );
        }}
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
  top: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  total: { fontSize: 22, fontWeight: '700' },
  link: { fontSize: 17, fontWeight: '600', color: '#1f5fbf' },
  hint: { textAlign: 'center', color: '#666', fontSize: 14 },
  list: { flex: 1 },
  header: {
    fontSize: 16,
    fontWeight: '700',
    backgroundColor: '#e8edf5',
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  row: { flexDirection: 'row', alignItems: 'center', paddingRight: 12 },
  rowSelected: { backgroundColor: '#fff4dc' },
  wordArea: { flex: 1, paddingVertical: 8, paddingHorizontal: 16 },
  word: { fontSize: 18 },
  wordSelected: { fontWeight: '700' },
  copy: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#e8edf5',
    minWidth: 72,
    alignItems: 'center',
  },
  copyText: { color: '#1f5fbf', fontWeight: '600' },
  empty: { padding: 16, color: '#666' },
  footer: { padding: 16 },
});
