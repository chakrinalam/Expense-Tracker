import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Filter, Edit2, Trash2, ArrowUpRight, ArrowDownLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import { transactionService } from '../services/services';
import { formatCurrency, formatDate, getCategoryColor } from '../utils/helpers';
import TransactionModal from '../components/TransactionModal';
import toast from 'react-hot-toast';

const ALL_CATS = ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Bills', 'Education', 'Health', 'Travel', 'Groceries', 'Rent', 'Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other'];

const TransactionsPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editTx, setEditTx] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [filters, setFilters] = useState({
    search: '', type: '', category: '', startDate: '', endDate: '',
    paymentMethod: '', sortBy: 'date', sortOrder: 'desc', page: 1,
  });

  const fetchTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([_, v]) => v !== ''));
      const { data } = await transactionService.getAll({ ...params, limit: 15 });
      setTransactions(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => { fetchTransactions(); }, [fetchTransactions]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    try {
      await transactionService.delete(id);
      toast.success('Transaction deleted');
      fetchTransactions();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const setFilter = (key, val) => setFilters((f) => ({ ...f, [key]: val, page: 1 }));

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>Transactions</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{pagination.total} total transactions</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditTx(null); setShowModal(true); }} id="add-transaction-btn">
          <Plus size={18} /> Add Transaction
        </button>
      </div>

      {/* Filters */}
      <div className="card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', gap: 12, alignItems: 'end', flexWrap: 'wrap' }}>
          {/* Search */}
          <div style={{ position: 'relative', minWidth: 200 }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              id="tx-search"
              type="text"
              className="form-input"
              placeholder="Search transactions..."
              style={{ paddingLeft: 36 }}
              value={filters.search}
              onChange={(e) => setFilter('search', e.target.value)}
            />
          </div>

          <select id="tx-type-filter" className="form-input" value={filters.type} onChange={(e) => setFilter('type', e.target.value)} style={{ minWidth: 120 }}>
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <select id="tx-cat-filter" className="form-input" value={filters.category} onChange={(e) => setFilter('category', e.target.value)} style={{ minWidth: 130 }}>
            <option value="">All Categories</option>
            {ALL_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>

          <select id="tx-sort" className="form-input" value={`${filters.sortBy}_${filters.sortOrder}`}
            onChange={(e) => {
              const [s, o] = e.target.value.split('_');
              setFilters((f) => ({ ...f, sortBy: s, sortOrder: o, page: 1 }));
            }} style={{ minWidth: 150 }}>
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="amount_desc">Highest Amount</option>
            <option value="amount_asc">Lowest Amount</option>
          </select>

          <button className="btn btn-secondary btn-sm" onClick={() => setFilters({
            search: '', type: '', category: '', startDate: '', endDate: '',
            paymentMethod: '', sortBy: 'date', sortOrder: 'desc', page: 1,
          })}>
            Clear
          </button>
        </div>

        {/* Date range */}
        <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>From:</label>
            <input type="date" className="form-input" value={filters.startDate} onChange={(e) => setFilter('startDate', e.target.value)} style={{ width: 150 }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 13, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>To:</label>
            <input type="date" className="form-input" value={filters.endDate} onChange={(e) => setFilter('endDate', e.target.value)} style={{ width: 150 }} />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {loading ? (
          <div style={{ padding: 24 }}>
            {Array(8).fill(0).map((_, i) => (
              <div key={i} style={{ height: 48, marginBottom: 8 }} className="skeleton" />
            ))}
          </div>
        ) : transactions.length === 0 ? (
          <div className="empty-state">
            <div style={{ fontSize: 48, marginBottom: 12 }}>💸</div>
            <p style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>No transactions found</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>
              {filters.search || filters.type || filters.category
                ? 'Try adjusting your filters'
                : 'Add your first transaction to get started'}
            </p>
            {!filters.search && !filters.type && !filters.category && (
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                <Plus size={16} /> Add Transaction
              </button>
            )}
          </div>
        ) : (
          <>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th>Payment</th>
                  <th>Type</th>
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
                          {tx.type === 'income' ? <ArrowUpRight size={15} color="#10b981" /> : <ArrowDownLeft size={15} color="#ef4444" />}
                        </div>
                        <div>
                          <p style={{ fontWeight: 500, fontSize: 14 }}>{tx.description}</p>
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
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{formatDate(tx.date)}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{tx.paymentMethod}</td>
                    <td>
                      <span className={`badge badge-${tx.type}`}>{tx.type}</span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'center' }}>
                        <button
                          onClick={() => { setEditTx(tx); setShowModal(true); }}
                          style={{ background: 'rgba(99,102,241,0.1)', border: 'none', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#6366f1' }}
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

            {/* Mobile cards */}
            <div className="mobile-cards" style={{ padding: 16 }}>
              {transactions.map((tx) => (
                <div key={tx._id} style={{ background: 'var(--bg-secondary)', borderRadius: 12, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flex: 1 }}>
                      <div style={{
                        width: 36, height: 36, borderRadius: 10, flexShrink: 0,
                        background: tx.type === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}>
                        {tx.type === 'income' ? <ArrowUpRight size={18} color="#10b981" /> : <ArrowDownLeft size={18} color="#ef4444" />}
                      </div>
                      <div>
                        <p style={{ fontSize: 14, fontWeight: 600 }}>{tx.description}</p>
                        <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{tx.category} · {formatDate(tx.date)}</p>
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <p style={{ fontWeight: 700, color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </p>
                      <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                        <button onClick={() => { setEditTx(tx); setShowModal(true); }}
                          style={{ background: 'rgba(99,102,241,0.1)', border: 'none', borderRadius: 6, padding: '4px 6px', cursor: 'pointer', color: '#6366f1' }}>
                          <Edit2 size={12} />
                        </button>
                        <button onClick={() => handleDelete(tx._id)}
                          style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 6, padding: '4px 6px', cursor: 'pointer', color: '#ef4444' }}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div style={{ padding: '16px 24px', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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
          onClose={() => { setShowModal(false); setEditTx(null); }}
          onSaved={fetchTransactions}
          editTransaction={editTx}
        />
      )}
    </div>
  );
};

export default TransactionsPage;
