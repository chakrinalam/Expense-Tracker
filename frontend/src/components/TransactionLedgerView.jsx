import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus, Search, Edit2, Trash2, ArrowUpRight, ArrowDownLeft,
  ChevronLeft, ChevronRight, Calendar, TrendingUp, TrendingDown
} from 'lucide-react';
import { transactionService, analyticsService } from '../services/services';
import { useOffline } from '../context/OfflineContext';
import {
  formatCurrency,
  formatDate,
  getCategoryColor,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../utils/helpers';
import TransactionModal from './TransactionModal';
import toast from 'react-hot-toast';

const TransactionLedgerView = ({
  mode = 'all', // 'all' | 'income' | 'expense'
  title,
  subtitle,
  addLabel,
}) => {
  const outlet = useOutletContext() || {};
  const { drafts, syncVersion } = useOffline();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summaryStats, setSummaryStats] = useState({ monthTotal: 0, yearTotal: 0 });
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTx, setEditTx] = useState(null);

  const [filters, setFilters] = useState({
    search: '',
    type: mode === 'all' ? '' : mode,
    category: '',
    paymentMethod: '',
    startDate: '',
    endDate: '',
    sortBy: 'date',
    sortOrder: 'desc',
    page: 1,
  });

  useEffect(() => {
    setFilters((f) => ({ ...f, type: mode === 'all' ? '' : mode, category: '', page: 1 }));
  }, [mode]);

  const loadCategories = useCallback(async () => {
    try {
      const { data } = await transactionService.getCategories();
      const exp = data.data?.expense || EXPENSE_CATEGORIES;
      const inc = data.data?.income || INCOME_CATEGORIES;
      if (mode === 'income') setCategories(inc);
      else if (mode === 'expense') setCategories(exp);
      else setCategories([...new Set([...exp, ...inc])]);
    } catch {
      if (mode === 'income') setCategories(INCOME_CATEGORIES);
      else if (mode === 'expense') setCategories(EXPENSE_CATEGORIES);
      else setCategories([...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])]);
    }
  }, [mode]);

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
      if (mode !== 'all') params.type = mode;

      const requests = [transactionService.getAll({ ...params, limit: 15 })];
      if (mode !== 'all') {
        requests.push(
          analyticsService.getSummary({ period: 'this_month' }),
          analyticsService.getSummary({ period: 'this_year' })
        );
      }

      const [txRes, monthRes, yearRes] = await Promise.all(requests);
      setTransactions(txRes.data.data);
      setPagination(txRes.data.pagination);

      if (mode === 'income' && monthRes && yearRes) {
        setSummaryStats({
          monthTotal: monthRes.data.data.totalIncome,
          yearTotal: yearRes.data.data.totalIncome,
        });
      } else if (mode === 'expense' && monthRes && yearRes) {
        setSummaryStats({
          monthTotal: monthRes.data.data.totalExpenses,
          yearTotal: yearRes.data.data.totalExpenses,
        });
      }
    } catch {
      toast.error('Failed to load records');
    } finally {
      setLoading(false);
    }
  }, [filters, mode]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions, outlet.refreshTick, syncVersion]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await transactionService.delete(id);
      toast.success('Deleted');
      fetchTransactions();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  const pendingTxDrafts = drafts.filter(
    (d) => d.kind === 'transaction' && (mode === 'all' || d.payload.type === mode)
  );

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>{title}</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            {subtitle || `${pagination.total} total entries`}
          </p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditTx(null);
            setShowModal(true);
          }}
          id={`add-${mode}-btn`}
        >
          <Plus size={18} /> {addLabel}
        </button>
      </div>

      {/* Summary strip for Income / Expense dedicated views */}
      {mode !== 'all' && (
        <div className="responsive-3col" style={{ marginBottom: 20 }}>
          <div className="summary-card">
            <div
              className="summary-icon"
              style={{
                background: mode === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
              }}
            >
              {mode === 'income' ? <TrendingUp size={20} color="#10b981" /> : <TrendingDown size={20} color="#ef4444" />}
            </div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>This Month</p>
              <p style={{ fontSize: 20, fontWeight: 800, color: mode === 'income' ? '#10b981' : '#ef4444' }}>
                {formatCurrency(summaryStats.monthTotal)}
              </p>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-icon" style={{ background: 'rgba(79,70,229,0.12)' }}>
              <Calendar size={20} color="#4f46e5" />
            </div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>This Year</p>
              <p style={{ fontSize: 20, fontWeight: 800 }}>{formatCurrency(summaryStats.yearTotal)}</p>
            </div>
          </div>

          <div className="summary-card">
            <div className="summary-icon" style={{ background: 'rgba(139,92,246,0.12)' }}>
              <Search size={20} color="#8b5cf6" />
            </div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Matching Records</p>
              <p style={{ fontSize: 20, fontWeight: 800 }}>{pagination.total}</p>
            </div>
          </div>
        </div>
      )}

      {/* Pending Offline Drafts */}
      {pendingTxDrafts.length > 0 && (
        <div className="card" style={{ marginBottom: 16, borderColor: '#f59e0b', background: 'rgba(245,158,11,0.06)' }}>
          <p style={{ fontSize: 13, fontWeight: 700, color: '#d97706', marginBottom: 8 }}>
            Pending Offline Drafts ({pendingTxDrafts.length})
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {pendingTxDrafts.map((d) => (
              <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span>{d.payload.description} ({d.payload.category})</span>
                <strong>{formatCurrency(d.payload.amount)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="card" style={{ marginBottom: 18, padding: '16px 18px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          <div style={{ position: 'relative' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              id="tx-search"
              type="text"
              className="form-input"
              placeholder="Search description, merchant..."
              style={{ paddingLeft: 36 }}
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>

          {mode === 'all' && (
            <select id="tx-type-filter" className="form-input" value={filters.type} onChange={(e) => setFilter('type', e.target.value)}>
              <option value="">All Types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
            </select>
          )}

          <select id="tx-cat-filter" className="form-input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)}>
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>

          <select id="tx-payment-filter" className="form-input" value={filters.paymentMethod} onChange={(e) => setFilter('paymentMethod', e.target.value)}>
            <option value="">All Payment Methods</option>
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>

          <select
            id="tx-sort"
            className="form-input"
            value={`${filters.sortBy}_${filters.sortOrder}`}
            onChange={(e) => {
              const [s, o] = e.target.value.split('_');
              setFilters((f) => ({ ...f, sortBy: s, sortOrder: o, page: 1 }));
            }}
          >
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>From:</label>
            <input type="date" className="form-input" value={filters.startDate} onChange={(e) => setFilter('startDate', e.target.value)} style={{ width: 150 }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>To:</label>
            <input type="date" className="form-input" value={filters.endDate} onChange={(e) => setFilter('endDate', e.target.value)} style={{ width: 150 }} />
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() =>
              setFilters({
                search: '',
                type: mode === 'all' ? '' : mode,
                category: '',
                paymentMethod: '',
                startDate: '',
                endDate: '',
                sortBy: 'date',
                sortOrder: 'desc',
                page: 1,
              })
            }
          >
            Clear Filters
          </button>
        </div>
      </div>

      {/* Table / Cards */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 20 }}>
            {Array(6).fill(0).map((_, i) => (
              <div key={i} style={{ height: 46, marginBottom: 8 }} className="skeleton" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <p style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>No entries found</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 16 }}>
              Try adjusting your filters or add a new record.
            </p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} /> {addLabel}
            </button>
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>{mode === 'income' ? 'Source' : mode === 'expense' ? 'Merchant' : 'Party'}</th>
                  <th>Date</th>
                  <th>Payment</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                          background: tx.type === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>
                          {tx.type === 'income'
                            ? <ArrowUpRight size={15} color="#10b981" />
                            : <ArrowDownLeft size={15} color="#ef4444" />}
                        </div>
                        <div>
                          <p style={{ fontWeight: 600, fontSize: 14 }}>{tx.description}</p>
                          {tx.notes && <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{tx.notes}</p>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span style={{
                        padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 500,
                        background: `${getCategoryColor(tx.category)}20`,
                        color: getCategoryColor(tx.category),
                      }}>
                        {tx.category}
                      </span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                      {(tx.type === 'income' ? tx.source : tx.merchant) || '—'}
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{formatDate(tx.date)}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{tx.paymentMethod}</td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button
                          onClick={() => {
                            setEditTx(tx);
                            setShowModal(true);
                          }}
                          style={{ background: 'rgba(79,70,229,0.1)', border: 'none', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#4f46e5' }}
                          title="Edit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDelete(tx._id)}
                          style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#ef4444' }}
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mobile-cards" style={{ padding: 14 }}>
              {transactions.map((tx) => (
                <div key={tx._id} style={{ background: 'var(--bg-secondary)', borderRadius: 12, padding: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1 }}>
                      <div style={{
                        width: 34, height: 34, borderRadius: 10, flexShrink: 0,
                        background: tx.type === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {tx.type === 'income' ? <ArrowUpRight size={17} color="#10b981" /> : <ArrowDownLeft size={17} color="#ef4444" />}
                      </div>
                      <div>
                        <p style={{ fontSize: 14, fontWeight: 600 }}>{tx.description}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          {tx.category} · {tx.paymentMethod} · {formatDate(tx.date)}
                        </p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontWeight: 700, color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </p>
                      <div style={{ display: 'flex', gap: 4, marginTop: 4, justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => {
                            setEditTx(tx);
                            setShowModal(true);
                          }}
                          style={{ background: 'rgba(79,70,229,0.1)', border: 'none', borderRadius: 6, padding: '4px 6px', cursor: 'pointer', color: '#4f46e5' }}
                        >
                          <Edit2 size={12} />
                        </button>
                        <button
                          onClick={() => handleDelete(tx._id)}
                          style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 6, padding: '4px 6px', cursor: 'pointer', color: '#ef4444' }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {pagination.pages > 1 && (
              <div style={{ padding: '14px 20px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  Page {pagination.page} of {pagination.pages} ({pagination.total} total)
                </p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page <= 1}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    className="btn btn-secondary btn-sm"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {showModal && (
        <TransactionModal
          onClose={() => {
            setShowModal(false);
            setEditTx(null);
          }}
          onSaved={() => {
            fetchTransactions();
            loadCategories();
          }}
          editTransaction={editTx}
          defaultType={mode === 'income' ? 'income' : 'expense'}
          lockType={mode !== 'all'}
        />
      )}
    </div>
  );
};

export default TransactionLedgerView;
