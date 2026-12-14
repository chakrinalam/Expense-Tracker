import { Menu, Sun, Moon, Wifi, WifiOff, RefreshCw } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useOffline } from '../context/OfflineContext';

const Topbar = ({ onMenuClick, title }) => {
  const { dark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { isOnline, pendingCount, syncing, syncDrafts } = useOffline();

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          onClick={onMenuClick}
          className="lg:hidden"
          style={{
            background: 'none', border: 'none', cursor: 'pointer',
            color: 'var(--text-secondary)', padding: 6, borderRadius: 8,
            display: 'flex', alignItems: 'center',
          }}
          aria-label="Toggle sidebar"
        >
          <Menu size={20} />
        </button>
        <h1 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
          {title}
        </h1>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {(!isOnline || pendingCount > 0) && (
          <button
            type="button"
            onClick={() => isOnline && syncDrafts()}
            title={isOnline ? 'Sync pending offline drafts' : 'Currently offline'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 999,
              border: '1px solid var(--border)',
              background: !isOnline ? 'rgba(245,158,11,0.14)' : 'rgba(79,70,229,0.12)',
              color: !isOnline ? '#d97706' : '#4f46e5',
              fontSize: 12,
              fontWeight: 600,
              cursor: isOnline ? 'pointer' : 'default',
            }}
          >
            {syncing ? (
              <RefreshCw size={14} className="animate-spin" />
            ) : !isOnline ? (
              <WifiOff size={14} />
            ) : (
              <Wifi size={14} />
            )}
            <span>
              {!isOnline
                ? `Offline${pendingCount ? ` (${pendingCount})` : ''}`
                : syncing
                  ? 'Syncing...'
                  : `Sync ${pendingCount}`}
            </span>
          </button>
        )}

        <button
          onClick={toggleTheme}
          style={{
            background: 'var(--bg-secondary)', border: '1px solid var(--border)',
            borderRadius: 10, padding: 8, cursor: 'pointer',
            color: 'var(--text-secondary)', display: 'flex', alignItems: 'center',
          }}
          aria-label="Toggle theme"
        >
          {dark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div
          style={{
            width: 36, height: 36, borderRadius: '50%',
            background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 14, fontWeight: 700, color: 'white',
          }}
          title={user?.name}
        >
          {user?.name?.charAt(0).toUpperCase()}
        </div>
      </div>
    </header>
  );
};

export default Topbar;
