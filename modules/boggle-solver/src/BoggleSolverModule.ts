import { NativeModule, requireNativeModule } from 'expo';

import type { SolveResult } from './BoggleSolver.types';

declare class BoggleSolverModule extends NativeModule<Record<string, never>> {
  /** Board: 16, 25 or 36 space-separated tiles (1-2 lowercase letters, or # for a dead space). Rejects on invalid input. */
  solve(board: string): Promise<SolveResult>;
}

export default requireNativeModule<BoggleSolverModule>('BoggleSolver');
