import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Plus, Repeat, Pause, Play, Edit2, Trash2, RefreshCw, X } from 'lucide-react';
import { recurringService, transactionService } from '../services/services';
import {
  formatCurrency,
  formatDate,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  todayISO,
} from '../utils/helpers';
import toast from 'react-hot-toast';

const RecurringModal = ({ onClose, onSaved, editItem = null }) => {
  const isEdit = Boolean(editItem);
  const [expenseCats, setExpenseCats] = useState(EXPENSE_CATEGORIES);
  const [incomeCats, setIncomeCats] = useState(INCOME_CATEGORIES);
  const [form, setForm] = useState({
    type: editItem?.type || 'expense',
    amount: editItem ? String(editItem.amount) : '',
    category: editItem?.category || 'Subscriptions',
    description: editItem?.description || '',
    frequency: editItem?.frequency || 'monthly',
    startDate: editItem ? new Date(editItem.startDate).toISOString().split('T')[0] : todayISO(),
    endDate: editItem?.endDate ? new Date(editItem.endDate).toISOString().split('T')[0] : '',
    paymentMethod: editItem?.paymentMethod || 'UPI',
    merchant: editItem?.merchant || '',
    source: editItem?.source || '',
    notes: editItem?.notes || '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    transactionService
      .getCategories()
      .then(({ data }) => {
        if (data.data?.expense?.length) setExpenseCats(data.data.expense);
        if (data.data?.income?.length) setIncomeCats(data.data.income);
      })
      .catch(() => {});
  }, []);

  const cats = form.type === 'income' ? incomeCats : expenseCats;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.amount || Number(form.amount) <= 0 || !form.description.trim() || !form.category) {
      toast.error('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      const payload = {
        ...form,
        amount: Number(form.amount),
        endDate: form.endDate || null,
      };
      if (isEdit) {
        await recurringService.update(editItem._id, payload);
        toast.success('Recurring rule updated');
      } else {
        await recurringService.create(payload);
        toast.success('Recurring rule created');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save recurring rule');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>{isEdit ? 'Edit Recurring Rule' : 'New Recurring Transaction'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="type-toggle">
              {['expense', 'income'].map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`type-btn ${form.type === t ? `active-${t}` : ''}`}
                  onClick={() => setForm((f) => ({ ...f, type: t, category: t === 'income' ? incomeCats[0] : expenseCats[0] }))}
                >
                  {t === 'income' ? '↑ Recurring Income' : '↓ Recurring Expense'}
                </button>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-tx-amount">Amount (₹)</label>
                <input
                  id="rec-tx-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  className="form-input"
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-tx-freq">Frequency</label>
                <select
                  id="rec-tx-freq"
                  className="form-input"
                  value={form.frequency}
                  onChange={(e) => setForm({ ...form, frequency: e.target.value })}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-tx-cat">Category</label>
                <select
                  id="rec-tx-cat"
                  className="form-input"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {cats.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-tx-pm">Payment Method</label>
                <select
                  id="rec-tx-pm"
                  className="form-input"
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                >
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="rec-tx-desc">Description</label>
              <input
                id="rec-tx-desc"
                type="text"
                className="form-input"
                placeholder="e.g., Monthly Rent, Internet Bill, Allowance"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-tx-start">Start Date</label>
                <input
                  id="rec-tx-start"
                  type="date"
                  className="form-input"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-tx-end">End Date (optional)</label>
                <input
                  id="rec-tx-end"
                  type="date"
                  className="form-input"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Update Rule' : 'Create Rule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const RecurringPage = () => {
  const outlet = useOutletContext() || {};
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editItem, setEditItem] = useState(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await recurringService.getAll();
      setItems(data.data || []);
    } catch {
      toast.error('Failed to load recurring rules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchItems();
  }, [fetchItems, outlet.refreshTick]);

  const handleToggle = async (id) => {
    try {
      await recurringService.toggle(id);
      toast.success('Updated schedule status');
      fetchItems();
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this recurring schedule? Past generated transactions will remain intact.')) return;
    try {
      await recurringService.delete(id);
      toast.success('Recurring rule deleted');
      fetchItems();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const handleProcessNow = async () => {
    setProcessing(true);
    try {
      const { data } = await recurringService.processDue();
      const count = data.data?.generatedCount || 0;
      toast.success(count > 0 ? `Generated ${count} due transaction(s)` : 'No due recurring transactions right now');
      fetchItems();
    } catch {
      toast.error('Failed to process due recurring transactions');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>Recurring Transactions</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Automate subscriptions, rent, bills, and regular allowances with duplicate protection
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={handleProcessNow} disabled={processing}>
            <RefreshCw size={15} /> {processing ? 'Checking...' : 'Run Due Now'}
          </button>
          <button className="btn btn-primary" onClick={() => { setEditItem(null); setShowModal(true); }}>
            <Plus size={17} /> Add Recurring
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {Array(3).fill(0).map((_, i) => <div key={i} style={{ height: 90 }} className="skeleton" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state card">
          <Repeat size={42} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
          <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No recurring schedules</p>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 16 }}>
            Add monthly rent, internet bills, subscriptions, or allowances once and let ExpenseFlow schedule them.
          </p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Create Recurring Schedule
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {items.map((item) => (
            <div key={item._id} className="card" style={{ opacity: item.isActive ? 1 : 0.72 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className={`badge badge-${item.type}`}>{item.type}</span>
                    <span className="badge" style={{ background: 'rgba(79,70,229,0.12)', color: 'var(--primary)', textTransform: 'capitalize' }}>
                      {item.frequency}
                    </span>
                    <span className={`badge ${item.isActive ? 'badge-income' : 'badge-warning'}`}>
                      {item.isActive ? 'Active' : 'Paused'}
                    </span>
                  </div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, marginTop: 8 }}>{item.description}</h3>
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {item.category} · {item.paymentMethod} · Next run: <strong>{formatDate(item.nextRunDate)}</strong>
                    {item.endDate ? ` · Ends ${formatDate(item.endDate)}` : ''}
                  </p>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <strong style={{ fontSize: 18, color: item.type === 'income' ? '#10b981' : '#ef4444' }}>
                    {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
                  </strong>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => handleToggle(item._id)}
                    title={item.isActive ? 'Pause' : 'Resume'}
                  >
                    {item.isActive ? <Pause size={14} /> : <Play size={14} />}
                    {item.isActive ? 'Pause' : 'Resume'}
                  </button>
                  <button
                    onClick={() => { setEditItem(item); setShowModal(true); }}
                    style={{ background: 'rgba(79,70,229,0.1)', border: 'none', borderRadius: 8, padding: '7px 9px', cursor: 'pointer', color: '#4f46e5' }}
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={() => handleDelete(item._id)}
                    style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 8, padding: '7px 9px', cursor: 'pointer', color: '#ef4444' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <RecurringModal
          editItem={editItem}
          onClose={() => { setShowModal(false); setEditItem(null); }}
          onSaved={fetchItems}
        />
      )}
    </div>
  );
};

export default RecurringPage;
