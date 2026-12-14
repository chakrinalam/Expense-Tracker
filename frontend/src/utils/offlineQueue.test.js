import { describe, it, expect } from 'vitest';
import {
  readOfflineDrafts,
  addOfflineDraft,
  removeOfflineDraft,
  markDraftFailed,
} from './offlineQueue';

const createMemoryStorage = () => {
  const store = {};
  return {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => { store[k] = String(v); },
  };
};

describe('offlineQueue', () => {
  it('queues, deduplicates by clientMutationId, marks failed, and removes drafts', () => {
    const storage = createMemoryStorage();

    addOfflineDraft(
      {
        kind: 'transaction',
        payload: { type: 'expense', amount: 250, clientMutationId: 'mut-1' },
        label: 'Coffee',
      },
      storage
    );

    // Duplicate mutation id should not create a second draft
    addOfflineDraft(
      {
        kind: 'transaction',
        payload: { type: 'expense', amount: 250, clientMutationId: 'mut-1' },
        label: 'Coffee',
      },
      storage
    );

    let drafts = readOfflineDrafts(storage);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].status).toBe('pending');

    markDraftFailed('mut-1', 'Validation error', storage);
    drafts = readOfflineDrafts(storage);
    expect(drafts[0].status).toBe('failed');
    expect(drafts[0].errorMessage).toBe('Validation error');

    removeOfflineDraft('mut-1', storage);
    expect(readOfflineDrafts(storage)).toHaveLength(0);
  });
});
