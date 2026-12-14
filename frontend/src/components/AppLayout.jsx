import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Plus, WifiOff, RefreshCw, Trash2 } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileBottomNav from './MobileBottomNav';
import QuickAddModal from './QuickAddModal';
import { useOffline } from '../context/OfflineContext';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/transactions': 'Transactions',
  '/income': 'Income Management',
  '/expenses': 'Expense Management',
  '/people': 'People & Money Tracker',
  '/budgets': 'Budget Management',
  '/recurring': 'Recurring Transactions',
  '/analytics': 'Financial Analytics',
  '/reports': 'Reports & Exports',
  '/profile': 'My Profile',
  '/admin': 'Admin Dashboard',
};

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);
  const { pathname } = useLocation();
  const { isOnline, drafts, syncing, syncDrafts, discardDraft } = useOffline();

  const title = pathname.startsWith('/people/')
    ? 'Person Ledger'
    : PAGE_TITLES[pathname] || 'ExpenseFlow';

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-layout" style={{ flex: 1 }}>
        <Topbar onMenuClick={() => setSidebarOpen(true)} title={title} />

        {(!isOnline || drafts.length > 0) && (
          <div
            style={{
              background: !isOnline ? 'rgba(245,158,11,0.12)' : 'rgba(79,70,229,0.08)',
              borderBottom: '1px solid var(--border)',
              padding: '10px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              fontSize: 13,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-primary)' }}>
              {!isOnline && <WifiOff size={15} color="#d97706" />}
              <span>
                {!isOnline
                  ? `You are offline. ${drafts.length} pending draft(s) saved locally.`
                  : `${drafts.length} offline draft(s) ready to synchronize.`}
              </span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {drafts.slice(0, 2).map((d) => (
                <span
                  key={d.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '3px 8px',
                    borderRadius: 8,
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    fontSize: 12,
                  }}
                >
                  {d.label}
                  {d.status === 'failed' && <strong style={{ color: '#ef4444' }}>({d.errorMessage})</strong>}
                  <button
                    type="button"
                    onClick={() => discardDraft(d.id)}
                    title="Discard draft"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex' }}
                  >
                    <Trash2 size={12} />
                  </button>
                </span>
              ))}
              {isOnline && drafts.length > 0 && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={syncing}
                  onClick={() => syncDrafts()}
                >
                  <RefreshCw size={13} />
                  {syncing ? 'Syncing...' : 'Sync Now'}
                </button>
              )}
            </div>
          </div>
        )}

        <main className="main-content">
          <Outlet context={{ refreshTick, triggerRefresh: () => setRefreshTick((t) => t + 1) }} />
        </main>
      </div>

      <MobileBottomNav />

      <button
        type="button"
        className="quick-add-fab"
        onClick={() => setQuickAddOpen(true)}
        aria-label="Quick Add"
        id="quick-add-fab"
      >
        <Plus size={22} />
        <span className="quick-add-fab-label">Quick Add</span>
      </button>

      {quickAddOpen && (
        <QuickAddModal
          onClose={() => setQuickAddOpen(false)}
          onCompleted={() => setRefreshTick((t) => t + 1)}
        />
      )}
    </div>
  );
};

export default AppLayout;
