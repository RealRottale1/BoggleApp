export type SolveStats = {
  loadMs: number;
  buildMs: number;
  dfsMs: number;
  totalMs: number;
  dictionaryBytes: number;
  wordsInTrie: number;
  trieNodes: number;
  trieBytes: number;
  appFootprintBeforeMB: number;
  appFootprintAfterMB: number;
};

export type SolveResult = {
  /** Unique lowercase words, sorted A-Z. */
  words: string[];
  /** paths[i]: tile indices (0-24, row * 5 + col) spelling words[i], in spelling order. */
  paths: number[][];
  stats: SolveStats;
};
