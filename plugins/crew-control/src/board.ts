import type { Store } from './store/index.js';

export function effectiveBatchSize(store: Store, defaultBatchSize: number, row?: { batchSize: number | null }): number {
  return row?.batchSize ?? (Number(store.getSetting('batchSize')) || defaultBatchSize);
}
