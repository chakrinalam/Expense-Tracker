import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, AlertTriangle, TrendingUp } from 'lucide-react';
import { budgetService } from '../services/services';
import { formatCurrency, getProgressColor, getMonthName, getCurrentMonthYear } from '../utils/helpers';
import toast from 'react-hot-toast';

const EXPENSE_CATS = ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Bills', 'Education', 'Health', 'Travel', 'Groceries', 'Rent', 'Other'];

const BudgetModal = ({ onClose, onSaved, editBudget = null }) => {
  const { month, year } = getCurrentMonthYear();
  const [form, setForm] = useState({
    category: editBudget?.category || '',
    amount: editBudget ? String(editBudget.amount) : '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category || !form.amount || parseFloat(form.amount) <= 0) {
      toast.error('Please fill all fields correctly');
      return;
    }
    setLoading(true);
    try {
      if (editBudget) {
        await budgetService.update(editBudget._id, { amount: parseFloat(form.amount) });
        toast.success('Budget updated!');
      } else {
        await budgetService.create({ ...form, amount: parseFloat(form.amount), month, year });
        toast.success('Budget created!');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save budget');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 440 }}>
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>{editBudget ? 'Edit Budget' : 'Set Budget'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Setting budget for <strong>{getMonthName(month)} {year}</strong>
            </p>
            <div className="form-group">
              <label className="form-label">Category</label>
              <select className="form-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} disabled={!!editBudget}>
                <option value="">Select category</option>
                {EXPENSE_CATS.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Monthly Budget (₹)</label>
              <input
                type="number"
                className="form-input"
                placeholder="e.g. 5000"
                min="1"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : editBudget ? 'Update' : 'Set Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const BudgetsPage = () => {
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editBudget, setEditBudget] = useState(null);

  const { month, year } = getCurrentMonthYear();

  const fetchBudgets = async () => {
    setLoading(true);
    try {
      const { data } = await budgetService.getAll({ month, year });
      setBudgets(data.data);
    } catch {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchBudgets(); }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this budget?')) return;
    try {
      await budgetService.delete(id);
      toast.success('Budget deleted');
      fetchBudgets();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.spent, 0);
  const overBudget = budgets.filter((b) => b.percentage > 100);

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>Budget Management</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>{getMonthName(month)} {year}</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditBudget(null); setShowModal(true); }} id="add-budget-btn">
          <Plus size={18} /> Set Budget
        </button>
      </div>

      {/* Summary */}
      {!loading && budgets.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
          {[
            { label: 'Total Budget', value: formatCurrency(totalBudget), color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
            { label: 'Total Spent', value: formatCurrency(totalSpent), color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
            { label: 'Remaining', value: formatCurrency(totalBudget - totalSpent), color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} style={{ background: bg, border: `1px solid ${color}25`, borderRadius: 14, padding: 18 }}>
              <p style={{ fontSize: 12, color, fontWeight: 600 }}>{label}</p>
              <p style={{ fontSize: 22, fontWeight: 800, color, marginTop: 4 }}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {overBudget.length > 0 && (
        <div style={{
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
          borderRadius: 12, padding: '14px 18px', marginBottom: 20,
          display: 'flex', gap: 10, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ fontWeight: 600, color: '#ef4444', fontSize: 14 }}>Budget Exceeded!</p>
            <p style={{ color: '#ef4444', fontSize: 13, opacity: 0.8 }}>
              You have exceeded budget in: {overBudget.map((b) => b.category).join(', ')}
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div style={{ display: 'grid', gap: 16 }}>
          {Array(4).fill(0).map((_, i) => (
            <div key={i} style={{ height: 100 }} className="skeleton" />
          ))}
        </div>
      ) : budgets.length === 0 ? (
        <div className="empty-state card">
          <TrendingUp size={48} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
          <p style={{ fontWeight: 600, fontSize: 16, marginBottom: 6 }}>No budgets set</p>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>
            Set monthly budgets to track your spending goals
          </p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Set Your First Budget
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {budgets.map((b) => {
            const pct = Math.min(b.percentage, 100);
            const color = getProgressColor(b.percentage);
            const isOver = b.percentage > 100;
            const isWarning = b.percentage >= 80 && b.percentage <= 100;

            return (
              <div key={b._id} className="card" style={{
                borderLeft: `4px solid ${color}`,
                borderColor: isOver ? '#ef4444' : undefined,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 2 }}>{b.category}</h3>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {formatCurrency(b.spent)} spent of {formatCurrency(b.amount)} budget
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {isOver && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#ef4444', background: 'rgba(239,68,68,0.1)', padding: '3px 8px', borderRadius: 6 }}>
                        OVER BUDGET
                      </span>
                    )}
                    {isWarning && (
                      <span style={{ fontSize: 11, fontWeight: 700, color: '#f59e0b', background: 'rgba(245,158,11,0.1)', padding: '3px 8px', borderRadius: 6 }}>
                        {b.percentage}% USED
                      </span>
                    )}
                    <button onClick={() => { setEditBudget(b); setShowModal(true); }}
                      style={{ background: 'rgba(99,102,241,0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: '#6366f1' }}>
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDelete(b._id)}
                      style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: '#ef4444' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${pct}%`,
                      background: isOver
                        ? '#ef4444'
                        : isWarning
                          ? '#f59e0b'
                          : `linear-gradient(90deg, ${color}, ${color}cc)`,
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Remaining: <strong style={{ color: isOver ? '#ef4444' : '#10b981' }}>
                      {isOver ? `-${formatCurrency(Math.abs(b.remaining))}` : formatCurrency(b.remaining)}
                    </strong>
                  </span>
                  <span style={{ color, fontWeight: 700 }}>{b.percentage}% used</span>
                </div>

                {isWarning && !isOver && (
                  <p style={{ fontSize: 12, color: '#f59e0b', marginTop: 8 }}>
                    ⚠ You have used {b.percentage}% of your {b.category} budget.
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <BudgetModal
          onClose={() => { setShowModal(false); setEditBudget(null); }}
          onSaved={fetchBudgets}
          editBudget={editBudget}
        />
      )}
    </div>
  );
};

export default BudgetsPage;
