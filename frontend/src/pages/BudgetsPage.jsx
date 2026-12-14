import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Plus, Edit2, Trash2, AlertTriangle, TrendingUp, ChevronLeft, ChevronRight, Target
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { budgetService, transactionService } from '../services/services';
import {
  formatCurrency,
  getProgressColor,
  getMonthName,
  getCurrentMonthYear,
  EXPENSE_CATEGORIES,
} from '../utils/helpers';
import toast from 'react-hot-toast';

const BudgetModal = ({ onClose, onSaved, editBudget = null, month, year, categories }) => {
  const isEdit = Boolean(editBudget);
  const [form, setForm] = useState({
    category: editBudget?.category || 'Overall',
    amount: editBudget ? String(editBudget.amount) : '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.category || !form.amount || Number(form.amount) <= 0) {
      toast.error('Please select a category and enter a positive amount');
      return;
    }
    setLoading(true);
    try {
      if (isEdit) {
        await budgetService.update(editBudget._id, { amount: Number(form.amount) });
        toast.success('Budget updated!');
      } else {
        await budgetService.create({
          category: form.category,
          isOverall: form.category === 'Overall',
          amount: Number(form.amount),
          month,
          year,
        });
        toast.success('Budget saved!');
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
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>{isEdit ? 'Edit Budget' : 'Set Monthly Budget'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>✕</button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              Budget for <strong>{getMonthName(month)} {year}</strong>
            </p>
            <div className="form-group">
              <label className="form-label" htmlFor="budget-category">Budget Scope / Category</label>
              <select
                id="budget-category"
                className="form-input"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                disabled={isEdit}
              >
                <option value="Overall">Overall Monthly Budget</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="budget-amount">Monthly Limit (₹)</label>
              <input
                id="budget-amount"
                type="number"
                inputMode="decimal"
                className="form-input"
                placeholder="e.g., 15000"
                min="1"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Update' : 'Set Budget'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const BudgetsPage = () => {
  const outlet = useOutletContext() || {};
  const current = getCurrentMonthYear();
  const [month, setMonth] = useState(current.month);
  const [year, setYear] = useState(current.year);
  const [budgets, setBudgets] = useState([]);
  const [meta, setMeta] = useState({ totalMonthExpense: 0 });
  const [history, setHistory] = useState([]);
  const [categories, setCategories] = useState(EXPENSE_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editBudget, setEditBudget] = useState(null);

  const fetchBudgets = useCallback(async () => {
    setLoading(true);
    try {
      const [budRes, histRes, catRes] = await Promise.all([
        budgetService.getAll({ month, year }),
        budgetService.getHistory({ months: 6 }),
        transactionService.getCategories().catch(() => ({ data: { data: { expense: EXPENSE_CATEGORIES } } })),
      ]);
      setBudgets(budRes.data.data || []);
      setMeta(budRes.data.meta || { totalMonthExpense: 0 });
      setHistory(histRes.data.data || []);
      if (catRes.data?.data?.expense?.length) setCategories(catRes.data.data.expense);
    } catch {
      toast.error('Failed to load budgets');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets, outlet.refreshTick]);

  const changeMonth = (delta) => {
    const d = new Date(year, month - 1 + delta, 1);
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  };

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

  const overallBudget = budgets.find((b) => b.isOverall || b.category === 'Overall');
  const categoryBudgets = budgets.filter((b) => !(b.isOverall || b.category === 'Overall'));

  const totalAllocated = overallBudget
    ? overallBudget.amount
    : categoryBudgets.reduce((s, b) => s + b.amount, 0);
  const totalSpent = meta.totalMonthExpense || 0;
  const overBudget = budgets.filter((b) => b.percentage >= 100);
  const warningBudget = budgets.filter((b) => b.percentage >= 80 && b.percentage < 100);

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>Budget Management</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Track monthly overall &amp; category spending limits
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '4px 8px' }}>
            <button type="button" onClick={() => changeMonth(-1)} className="btn btn-secondary btn-sm" aria-label="Previous month">
              <ChevronLeft size={16} />
            </button>
            <span style={{ fontSize: 14, fontWeight: 700, minWidth: 125, textAlign: 'center' }} id="budget-month-label">
              {getMonthName(month)} {year}
            </span>
            <button type="button" onClick={() => changeMonth(1)} className="btn btn-secondary btn-sm" aria-label="Next month">
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            className="btn btn-primary"
            onClick={() => {
              setEditBudget(null);
              setShowModal(true);
            }}
            id="add-budget-btn"
          >
            <Plus size={18} /> Set Budget
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="responsive-3col" style={{ marginBottom: 20 }}>
        {[
          { label: overallBudget ? 'Overall Monthly Budget' : 'Allocated Category Budgets', value: formatCurrency(totalAllocated), color: '#4f46e5', bg: 'rgba(79,70,229,0.1)' },
          { label: 'Month Spending', value: formatCurrency(totalSpent), color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
          { label: 'Remaining', value: formatCurrency(totalAllocated - totalSpent), color: totalAllocated - totalSpent >= 0 ? '#10b981' : '#ef4444', bg: 'rgba(16,185,129,0.1)' },
        ].map(({ label, value, color, bg }) => (
          <div key={label} style={{ background: bg, border: `1px solid ${color}25`, borderRadius: 14, padding: 16 }}>
            <p style={{ fontSize: 12, color, fontWeight: 600 }}>{label}</p>
            <p style={{ fontSize: 22, fontWeight: 800, color, marginTop: 4 }}>{value}</p>
          </div>
        ))}
      </div>

      {/* Alerts */}
      {overBudget.length > 0 && (
        <div style={{
          background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.28)',
          borderRadius: 12, padding: '12px 16px', marginBottom: 14,
          display: 'flex', gap: 10, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={18} color="#ef4444" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ fontWeight: 700, color: '#ef4444', fontSize: 14 }}>100% Budget Exceeded</p>
            <p style={{ color: '#ef4444', fontSize: 13 }}>
              Exceeded in: {overBudget.map((b) => `${b.category} (${b.percentage}%)`).join(', ')}
            </p>
          </div>
        </div>
      )}

      {warningBudget.length > 0 && (
        <div style={{
          background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.28)',
          borderRadius: 12, padding: '12px 16px', marginBottom: 14,
          display: 'flex', gap: 10, alignItems: 'flex-start',
        }}>
          <AlertTriangle size={18} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <p style={{ fontWeight: 700, color: '#d97706', fontSize: 14 }}>80% Budget Warning</p>
            <p style={{ color: '#d97706', fontSize: 13 }}>
              Approaching limit in: {warningBudget.map((b) => `${b.category} (${b.percentage}%)`).join(', ')}
            </p>
          </div>
        </div>
      )}

      {/* Overall Monthly Budget Spotlight */}
      {overallBudget && (
        <div className="card" style={{ marginBottom: 18, borderLeft: `4px solid ${getProgressColor(overallBudget.percentage)}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10, gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(79,70,229,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Target size={19} color="#4f46e5" />
              </div>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>Overall Monthly Budget</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                  {formatCurrency(overallBudget.spent)} spent of {formatCurrency(overallBudget.amount)}
                </p>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <span className="badge" style={{ background: `${getProgressColor(overallBudget.percentage)}20`, color: getProgressColor(overallBudget.percentage) }}>
                {overallBudget.percentage}%
              </span>
              <button onClick={() => { setEditBudget(overallBudget); setShowModal(true); }} style={{ background: 'rgba(79,70,229,0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: '#4f46e5' }}>
                <Edit2 size={14} />
              </button>
              <button onClick={() => handleDelete(overallBudget._id)} style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: '#ef4444' }}>
                <Trash2 size={14} />
              </button>
            </div>
          </div>
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${Math.min(overallBudget.percentage, 100)}%`, background: getProgressColor(overallBudget.percentage) }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12 }}>
            <span style={{ color: 'var(--text-muted)' }}>
              Remaining: <strong style={{ color: overallBudget.remaining < 0 ? '#ef4444' : '#10b981' }}>{formatCurrency(overallBudget.remaining)}</strong>
            </span>
            <span style={{ fontWeight: 700, color: getProgressColor(overallBudget.percentage) }}>
              {overallBudget.isExceeded ? 'Budget Exceeded' : overallBudget.isWarning ? '80%+ Warning' : 'On Track'}
            </span>
          </div>
        </div>
      )}

      {/* Category Budgets */}
      {loading ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {Array(3).fill(0).map((_, i) => <div key={i} style={{ height: 96 }} className="skeleton" />)}
        </div>
      ) : budgets.length === 0 ? (
        <div className="empty-state card" style={{ marginBottom: 20 }}>
          <TrendingUp size={42} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
          <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No budgets set for {getMonthName(month)} {year}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 16 }}>
            Set an overall monthly limit or category budgets to receive 80% &amp; 100% alerts.
          </p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Set Monthly Budget
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 24 }}>
          {categoryBudgets.map((b) => {
            const pct = Math.min(b.percentage, 100);
            const color = getProgressColor(b.percentage);
            return (
              <div key={b._id} className="card" style={{ borderLeft: `4px solid ${color}` }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                  <div>
                    <h3 style={{ fontSize: 16, fontWeight: 700 }}>{b.category}</h3>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                      {formatCurrency(b.spent)} spent of {formatCurrency(b.amount)}
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {b.isExceeded && (
                      <span className="badge badge-expense">OVER BUDGET</span>
                    )}
                    {b.isWarning && (
                      <span className="badge badge-warning">{b.percentage}% USED</span>
                    )}
                    <button onClick={() => { setEditBudget(b); setShowModal(true); }} style={{ background: 'rgba(79,70,229,0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: '#4f46e5' }}>
                      <Edit2 size={14} />
                    </button>
                    <button onClick={() => handleDelete(b._id)} style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 8, padding: '6px 8px', cursor: 'pointer', color: '#ef4444' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12 }}>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Remaining: <strong style={{ color: b.remaining < 0 ? '#ef4444' : '#10b981' }}>{formatCurrency(b.remaining)}</strong>
                  </span>
                  <span style={{ color, fontWeight: 700 }}>{b.percentage}% used</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Previous Months Budget Performance */}
      {history.length > 0 && (
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>
            Previous Months Budget Performance (Last 6 Months)
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={history} barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="amount" name="Budget Allocated" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              <Bar dataKey="spent" name="Actual Spent" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {showModal && (
        <BudgetModal
          month={month}
          year={year}
          categories={categories}
          editBudget={editBudget}
          onClose={() => {
            setShowModal(false);
            setEditBudget(null);
          }}
          onSaved={fetchBudgets}
        />
      )}
    </div>
  );
};

export default BudgetsPage;
