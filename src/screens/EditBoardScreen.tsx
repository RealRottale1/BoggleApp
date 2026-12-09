import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BLANK,
  BOARD_LABELS,
  BOARD_SIZES,
  type BoardSize,
  DEFAULT_BOARD_SIZE,
  boardSizeOf,
  displayTile,
  emptyTiles,
  isBlank,
  isBoardComplete,
  sanitizeTileInput,
} from '../board';
import { AppButton } from '../components/AppButton';

/** detected: prefilled from the photo; failed: detection failed (empty grid); editing: re-editing a solved board. */
export type EditMode = 'detected' | 'failed' | 'editing';

const MESSAGES: Record<EditMode, string> = {
  detected: 'Check the board and fix any mistakes.',
  failed: "Couldn't detect a valid board. Choose the board size and enter it manually.",
  editing: 'Change any tiles, then tap Solve.',
};

const LONG_PRESS_MS = 2000;

type Props = {
  initialTiles: string[];
  mode: EditMode;
  detail?: string;
  /** Returns an error message, or null on success. */
  onSolve: (tiles: string[]) => Promise<string | null>;
  onRetake: () => void;
};

export function EditBoardScreen({ initialTiles, mode, detail, onSolve, onRetake }: Props) {
  const [tiles, setTiles] = useState(() =>
    boardSizeOf(initialTiles) ? initialTiles : emptyTiles(DEFAULT_BOARD_SIZE),
  );
  const [solving, setSolving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputs = useRef<(ComponentRef<typeof TextInput> | null)[]>([]);
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (longPressTimer.current) clearTimeout(longPressTimer.current);
    },
    [],
  );

  const size = boardSizeOf(tiles) ?? DEFAULT_BOARD_SIZE;
  const count = size * size;
  const filled = tiles.filter((t) => t.length > 0).length;
  const complete = isBoardComplete(tiles);

  const setTile = (index: number, value: string) =>
    setTiles((prev) => prev.map((t, i) => (i === index ? value : t)));

  const toggleBlank = (index: number) => {
    inputs.current[index]?.blur();
    setTiles((prev) => prev.map((t, i) => (i === index ? (isBlank(t) ? '' : BLANK) : t)));
  };

  const startLongPress = (index: number) => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = setTimeout(() => toggleBlank(index), LONG_PRESS_MS);
  };
  const cancelLongPress = () => {
    if (longPressTimer.current) clearTimeout(longPressTimer.current);
    longPressTimer.current = null;
  };

  const changeSize = (next: BoardSize) => {
    if (next === size) return;
    const apply = () => {
      Keyboard.dismiss();
      setTiles(emptyTiles(next));
      setError(null);
    };
    if (filled === 0) apply();
    else
      Alert.alert(`Switch to ${BOARD_LABELS[next]}?`, 'This clears the tiles you entered.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Switch', style: 'destructive', onPress: apply },
      ]);
  };

  const focusNext = (index: number) => {
    for (let j = index + 1; j < count; j++) {
      if (!isBlank(tiles[j])) {
        inputs.current[j]?.focus();
        return;
      }
    }
    Keyboard.dismiss();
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

  const fontSize = size === 6 ? 20 : 26;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag">
        <Text style={[styles.message, mode === 'failed' && styles.warning]}>{MESSAGES[mode]}</Text>
        {mode === 'failed' && detail ? <Text style={styles.detail}>{detail}</Text> : null}

        <View style={styles.sizes} accessibilityRole="radiogroup">
          {BOARD_SIZES.map((n) => (
            <Pressable
              key={n}
              accessibilityRole="radio"
              accessibilityState={{ selected: n === size }}
              onPress={() => changeSize(n)}
              style={[styles.sizeOption, n === size && styles.sizeSelected]}>
              <Text style={[styles.sizeText, n === size && styles.sizeTextSelected]}>
                {BOARD_LABELS[n]}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.grid}>
          {Array.from({ length: size }, (_, r) => (
            <View key={`${size}-${r}`} style={styles.row}>
              {Array.from({ length: size }, (_, c) => {
                const i = r * size + c;
                const label = `Row ${r + 1}, column ${c + 1}`;
                if (isBlank(tiles[i])) {
                  return (
                    <Pressable
                      key={i}
                      style={[styles.cell, styles.blank]}
                      onLongPress={() => toggleBlank(i)}
                      delayLongPress={LONG_PRESS_MS}
                      accessibilityLabel={`${label}, dead space. Hold for 2 seconds to make it a letter.`}
                    />
                  );
                }
                return (
                  <TextInput
                    key={i}
                    ref={(el) => {
                      inputs.current[i] = el;
                    }}
                    style={[styles.cell, styles.input, { fontSize }, !tiles[i] && styles.cellEmpty]}
                    value={displayTile(tiles[i])}
                    onChangeText={(text) => {
                      cancelLongPress();
                      setTile(i, sanitizeTileInput(text));
                    }}
                    onTouchStart={() => startLongPress(i)}
                    onTouchEnd={cancelLongPress}
                    onTouchCancel={cancelLongPress}
                    contextMenuHidden
                    maxLength={2}
                    autoCapitalize="none"
                    autoCorrect={false}
                    autoComplete="off"
                    spellCheck={false}
                    keyboardType="ascii-capable"
                    returnKeyType={i < count - 1 ? 'next' : 'done'}
                    submitBehavior={i < count - 1 ? 'submit' : 'blurAndSubmit'}
                    onSubmitEditing={() => focusNext(i)}
                    selectTextOnFocus
                    accessibilityLabel={label}
                  />
                );
              })}
            </View>
          ))}
        </View>

        <Text style={styles.count}>
          {filled}/{count} tiles filled · hold a tile for 2s to toggle a dead space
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
  sizes: { flexDirection: 'row', gap: 6 },
  sizeOption: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#e8edf5',
    alignItems: 'center',
  },
  sizeSelected: { backgroundColor: '#1f5fbf' },
  sizeText: { fontSize: 14, fontWeight: '600', color: '#1f5fbf' },
  sizeTextSelected: { color: '#fff' },
  grid: { gap: 6 },
  row: { flexDirection: 'row', gap: 6 },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderWidth: 2,
    borderColor: '#1f5fbf',
    borderRadius: 10,
  },
  input: { fontWeight: '600', textAlign: 'center', color: '#111' },
  cellEmpty: { borderColor: '#c5cfdd', backgroundColor: '#f5f7fa' },
  blank: { backgroundColor: '#2b2f36', borderColor: '#2b2f36' },
  count: { textAlign: 'center', color: '#666' },
  error: { color: '#b00020', textAlign: 'center' },
});
