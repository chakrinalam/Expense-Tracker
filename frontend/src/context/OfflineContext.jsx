import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { transactionService, peopleService } from '../services/services';
import {
  readOfflineDrafts,
  addOfflineDraft,
  removeOfflineDraft,
  markDraftFailed,
} from '../utils/offlineQueue';

const OfflineContext = createContext(null);

export const OfflineProvider = ({ children }) => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [drafts, setDrafts] = useState(() => readOfflineDrafts());
  const [syncing, setSyncing] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const syncingRef = useRef(false);

  const refreshDrafts = useCallback(() => {
    setDrafts(readOfflineDrafts());
  }, []);

  const syncDrafts = useCallback(async ({ silent = false } = {}) => {
    if (syncingRef.current) return { synced: 0, failed: 0 };
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return { synced: 0, failed: 0 };
    }

    const current = readOfflineDrafts();
    if (current.length === 0) return { synced: 0, failed: 0 };

    syncingRef.current = true;
    setSyncing(true);
    let synced = 0;
    let failed = 0;

    try {
      // Sync oldest first to preserve chronological order
      for (const draft of [...current].reverse()) {
        try {
          if (draft.kind === 'transaction') {
            await transactionService.create(draft.payload);
          } else if (draft.kind === 'lending') {
            await peopleService.createLending(draft.payload);
          } else if (draft.kind === 'borrowing') {
            await peopleService.createBorrowing(draft.payload);
          } else if (draft.kind === 'repayment') {
            await peopleService.createRepayment(draft.payload);
          }
          removeOfflineDraft(draft.id);
          synced += 1;
        } catch (err) {
          // If network error, stop syncing and keep pending
          if (!err.response) {
            break;
          }
          const msg = err.response?.data?.message || 'Validation or server error';
          markDraftFailed(draft.id, msg);
          failed += 1;
        }
      }

      refreshDrafts();
      if (synced > 0) {
        setSyncVersion((v) => v + 1);
        if (!silent) {
          toast.success(`Synced ${synced} offline draft${synced > 1 ? 's' : ''}!`);
        }
      }
      if (failed > 0 && !silent) {
        toast.error(`${failed} draft${failed > 1 ? 's' : ''} need attention before syncing.`);
      }
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }

    return { synced, failed };
  }, [refreshDrafts]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncDrafts();
    };
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [syncDrafts]);

  const queueDraft = useCallback(({ kind, payload, label }) => {
    const next = addOfflineDraft({ kind, payload, label });
    setDrafts(next);
    return next;
  }, []);

  const discardDraft = useCallback((id) => {
    const next = removeOfflineDraft(id);
    setDrafts(next);
  }, []);

  const isOfflineError = (err) => {
    return (typeof navigator !== 'undefined' && !navigator.onLine) || (!err?.response && err?.code !== 'ERR_CANCELED');
  };

  return (
    <OfflineContext.Provider
      value={{
        isOnline,
        drafts,
        pendingCount: drafts.length,
        syncing,
        syncVersion,
        queueDraft,
        discardDraft,
        syncDrafts,
        isOfflineError,
      }}
    >
      {children}
    </OfflineContext.Provider>
  );
};

export const useOffline = () => {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error('useOffline must be used within OfflineProvider');
  return ctx;
};
