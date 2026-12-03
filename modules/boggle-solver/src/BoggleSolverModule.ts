import { NativeModule, requireNativeModule } from 'expo';

import type { SolveResult } from './BoggleSolver.types';

declare class BoggleSolverModule extends NativeModule<Record<string, never>> {
  /** Board: 25 space-separated lowercase tiles (1-2 letters each). Rejects on invalid input. */
  solve(board: string): Promise<SolveResult>;
}

export default requireNativeModule<BoggleSolverModule>('BoggleSolver');
