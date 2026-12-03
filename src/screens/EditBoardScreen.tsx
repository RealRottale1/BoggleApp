import { type ComponentRef, useRef, useState } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BOARD_SIZE,
  TILE_COUNT,
  displayTile,
  isBoardComplete,
  sanitizeTileInput,
} from '../board';
import { AppButton } from '../components/AppButton';

/** detected: prefilled from the photo; failed: detection failed (empty grid); editing: re-editing a solved board. */
export type EditMode = 'detected' | 'failed' | 'editing';

const MESSAGES: Record<EditMode, string> = {
  detected: 'Check the board and fix any mistakes.',
  failed: "Couldn't detect a valid board. Enter it manually.",
  editing: 'Change any tiles, then tap Solve.',
};

type Props = {
  initialTiles: string[];
  mode: EditMode;
  detail?: string;
  /** Returns an error message, or null on success. */
  onSolve: (tiles: string[]) => Promise<string | null>;
  onRetake: () => void;
};

export function EditBoardScreen({ initialTiles, mode, detail, onSolve, onRetake }: Props) {
  const [tiles, setTiles] = useState(initialTiles);
  const [solving, setSolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);

  const filled = tiles.filter((t) => t.length > 0).length;
  const complete = isBoardComplete(tiles);

  const setTile = (index: number, text: string) => {
    const value = sanitizeTileInput(text);
    setTiles((prev) => prev.map((t, i) => (i === index ? value : t)));
  };

  const solve = async () => {
    Keyboard.dismiss();
    setSolving(true);
    setError(null);
    const err = await onSolve(tiles);
    if (err) {
      setError(err);
      setSolving(false);
    }
  };

  const rows = Array.from({ length: BOARD_SIZE }, (_, r) =>
    Array.from({ length: BOARD_SIZE }, (_, c) => r * BOARD_SIZE + c),
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        <Text style={[styles.message, mode === 'failed' && styles.warning]}>{MESSAGES[mode]}</Text>
        {mode === 'failed' && detail ? <Text style={styles.detail}>{detail}</Text> : null}

        <View style={styles.grid}>
          {rows.map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((i) => (
                <TextInput
                  key={i}
                  ref={(el) => {
                    inputs.current[i] = el;
                  }}
                  style={[styles.cell, !tiles[i] && styles.cellEmpty]}
                  value={displayTile(tiles[i])}
                  onChangeText={(text) => setTile(i, text)}
                  maxLength={2}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="off"
                  spellCheck={false}
                  keyboardType="ascii-capable"
                  returnKeyType={i < TILE_COUNT - 1 ? 'next' : 'done'}
                  submitBehavior={i < TILE_COUNT - 1 ? 'submit' : 'blurAndSubmit'}
                  onSubmitEditing={() => inputs.current[i + 1]?.focus()}
                  selectTextOnFocus
                  accessibilityLabel={`Row ${r + 1}, column ${(i % BOARD_SIZE) + 1}`}
                />
              ))}
            </View>
          ))}
        </View>

        <Text style={styles.count}>
          {filled}/{TILE_COUNT} tiles filled
        </Text>
        {error && <Text style={styles.error}>{error}</Text>}

        <AppButton title={solving ? 'Solving…' : 'Solve'} onPress={solve} disabled={!complete || solving} />
        <AppButton title="Retake photo" variant="secondary" onPress={onRetake} disabled={solving} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 16, gap: 12 },
  message: { fontSize: 18, fontWeight: '600' },
  warning: { color: '#b00020' },
  detail: { fontSize: 14, color: '#666' },
  grid: { gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: '#1f5fbf',
    borderRadius: 10,
    fontSize: 26,
    fontWeight: '600',
    textAlign: 'center',
    color: '#111',
  },
  cellEmpty: { borderColor: '#c5cfdd', backgroundColor: '#f5f7fa' },
  count: { textAlign: 'center', color: '#666' },
  error: { color: '#b00020', textAlign: 'center' },
});
