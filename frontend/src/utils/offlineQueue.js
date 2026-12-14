const STORAGE_KEY = 'expenseflow_offline_drafts_v1';

export const createMutationId = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `mut_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
};

export const readOfflineDrafts = (storage = typeof localStorage !== 'undefined' ? localStorage : null) => {
  if (!storage) return [];
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const writeOfflineDrafts = (drafts, storage = typeof localStorage !== 'undefined' ? localStorage : null) => {
  if (!storage) return;
  storage.setItem(STORAGE_KEY, JSON.stringify(drafts));
};

export const addOfflineDraft = (
  { kind, payload, label },
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) => {
  const existing = readOfflineDrafts(storage);
  const clientMutationId = payload.clientMutationId || createMutationId();

  // Prevent duplicate draft with same clientMutationId
  if (existing.some((d) => d.clientMutationId === clientMutationId)) {
    return existing;
  }

  const draft = {
    id: clientMutationId,
    clientMutationId,
    kind, // 'transaction' | 'lending' | 'borrowing' | 'repayment'
    label: label || `${kind} entry`,
    payload: { ...payload, clientMutationId },
    status: 'pending',
    errorMessage: '',
    createdAt: new Date().toISOString(),
  };

  const next = [draft, ...existing];
  writeOfflineDrafts(next, storage);
  return next;
};

export const removeOfflineDraft = (
  id,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) => {
  const existing = readOfflineDrafts(storage);
  const next = existing.filter((d) => d.id !== id);
  writeOfflineDrafts(next, storage);
  return next;
};

export const markDraftFailed = (
  id,
  errorMessage,
  storage = typeof localStorage !== 'undefined' ? localStorage : null
) => {
  const existing = readOfflineDrafts(storage);
  const next = existing.map((d) =>
    d.id === id ? { ...d, status: 'failed', errorMessage: errorMessage || 'Sync failed' } : d
  );
  writeOfflineDrafts(next, storage);
  return next;
};
