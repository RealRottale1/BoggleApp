import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BoggleSolver from './modules/boggle-solver/src/BoggleSolverModule';
import { type BoardSize, DEFAULT_BOARD_SIZE, boardSizeOf, emptyTiles, tilesToBoardString } from './src/board';
import { type EditMode, EditBoardScreen } from './src/screens/EditBoardScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { PreviewScreen } from './src/screens/PreviewScreen';
import { ResultsScreen } from './src/screens/ResultsScreen';
import type { DetectResult } from './src/vision/detectBoard';

// Simple screen switch (no navigation library): the flow is a straight line,
// Home -> Preview -> Edit -> Results -> Home. All state lives in `screen`, so
// returning Home clears everything.
type Screen =
  | { name: 'home' }
  | { name: 'preview'; photoUri: string }
  | { name: 'edit'; tiles: string[]; mode: EditMode; detail?: string }
  | { name: 'results'; tiles: string[]; words: string[]; paths: number[][] };

export default function App() {
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  // Board size last solved, used for the empty grid when a scan fails.
  const [lastSize, setLastSize] = useState<BoardSize>(DEFAULT_BOARD_SIZE);
  const goHome = () => setScreen({ name: 'home' });

  const onDetected = (result: DetectResult) =>
    setScreen(
      result.ok
        ? { name: 'edit', tiles: result.tiles, mode: 'detected' }
        : { name: 'edit', tiles: emptyTiles(lastSize), mode: 'failed', detail: result.reason },
    );

  const onSolve = async (tiles: string[]): Promise<string | null> => {
    try {
      const result = await BoggleSolver.solve(tilesToBoardString(tiles));
      setLastSize(boardSizeOf(tiles) ?? DEFAULT_BOARD_SIZE);
      setScreen({ name: 'results', tiles, words: result.words, paths: result.paths });
      return null;
    } catch (e) {
      return `Solver error: ${e instanceof Error ? e.message : String(e)}`;
    }
  };

  let content;
  switch (screen.name) {
    case 'home':
      content = <HomeScreen onPhoto={(uri) => setScreen({ name: 'preview', photoUri: uri })} />;
      break;
    case 'preview':
      content = (
        <PreviewScreen
          key={screen.photoUri}
          photoUri={screen.photoUri}
          onRetake={(uri) => setScreen({ name: 'preview', photoUri: uri })}
          onDetected={onDetected}
        />
      );
      break;
    case 'edit':
      content = (
        <EditBoardScreen
          initialTiles={screen.tiles}
          mode={screen.mode}
          detail={screen.detail}
          onSolve={onSolve}
          onRetake={goHome}
        />
      );
      break;
    case 'results':
      content = (
        <ResultsScreen
          tiles={screen.tiles}
          words={screen.words}
          paths={screen.paths}
          onEditBoard={() => setScreen({ name: 'edit', tiles: screen.tiles, mode: 'editing' })}
          onScanAnother={goHome}
        />
      );
      break;
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={screen.name === 'preview' ? 'light' : 'dark'} />
      {content}
    </SafeAreaProvider>
  );
}
