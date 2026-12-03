import { StyleSheet, Text, View } from 'react-native';

import { DEFAULT_BOARD_SIZE, boardSizeOf, displayTile, isBlank } from '../board';

type Props = {
  tiles: string[];
  /** Tile indices to highlight, in spelling order (numbered 1, 2, 3...). */
  path?: number[] | null;
};

/** Read-only board (4x4, 5x5 or 6x6). Highlighted tiles show their position in the word. */
export function BoardView({ tiles, path }: Props) {
  const size = boardSizeOf(tiles) ?? DEFAULT_BOARD_SIZE;
  const order = new Map<number, number>();
  path?.forEach((tile, i) => order.set(tile, i + 1));

  return (
    <View style={styles.board} accessibilityLabel="Board">
      {Array.from({ length: size }, (_, r) => (
        <View key={r} style={styles.row}>
          {Array.from({ length: size }, (_, c) => {
            const i = r * size + c;
            const step = order.get(i);
            const isFirst = step === 1;
            return (
              <View
                key={i}
                style={[
                  styles.cell,
                  isBlank(tiles[i]) && styles.blank,
                  step !== undefined && styles.on,
                  isFirst && styles.first,
                ]}>
                <Text
                  style={[
                    styles.letter,
                    size === 6 && styles.letterSmall,
                    step !== undefined && styles.letterOn,
                  ]}>
                  {displayTile(tiles[i])}
                </Text>
                {step !== undefined && <Text style={styles.step}>{step}</Text>}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { gap: 4, width: '100%', maxWidth: 290, alignSelf: 'center' },
  row: { flexDirection: 'row', gap: 4 },
  cell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 8,
    backgroundColor: '#f1f3f7',
    borderWidth: 1,
    borderColor: '#d5dbe5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: '#1f5fbf', borderColor: '#1f5fbf' },
  first: { backgroundColor: '#0d3c85', borderColor: '#f5a623', borderWidth: 3 },
  blank: { backgroundColor: '#2b2f36', borderColor: '#2b2f36' },
  letter: { fontSize: 22, fontWeight: '600', color: '#222' },
  letterSmall: { fontSize: 17 },
  letterOn: { color: '#fff' },
  step: {
    position: 'absolute',
    top: 2,
    left: 5,
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
});
