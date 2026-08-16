import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { transactionService } from '../services/services';

const EXPENSE_CATS = ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Bills', 'Education', 'Health', 'Travel', 'Groceries', 'Rent', 'Other'];
const INCOME_CATS = ['Salary', 'Freelance', 'Business', 'Investment', 'Gift', 'Other'];
const PAYMENT_METHODS = ['Cash', 'Credit Card', 'Debit Card', 'UPI', 'Bank Transfer', 'Other'];

const today = () => new Date().toISOString().split('T')[0];

const TransactionModal = ({ onClose, onSaved, editTransaction = null }) => {
  const isEdit = !!editTransaction;
  const [form, setForm] = useState({
    type: 'expense',
    amount: '',
    category: '',
    description: '',
    date: today(),
    paymentMethod: 'Cash',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (editTransaction) {
      setForm({
        type: editTransaction.type,
        amount: String(editTransaction.amount),
        category: editTransaction.category,
        description: editTransaction.description,
        date: new Date(editTransaction.date).toISOString().split('T')[0],
        paymentMethod: editTransaction.paymentMethod || 'Cash',
        notes: editTransaction.notes || '',
      });
    }
  }, [editTransaction]);

  const categories = form.type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  const validate = () => {
    const errs = {};
    if (!form.amount || isNaN(form.amount) || parseFloat(form.amount) <= 0) errs.amount = 'Valid amount is required';
    if (!form.category) errs.category = 'Category is required';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!form.date) errs.date = 'Date is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);

    try {
      if (isEdit) {
        await transactionService.update(editTransaction._id, form);
        toast.success('Transaction updated!');
      } else {
        await transactionService.create(form);
        toast.success('Transaction added!');
      }
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Operation failed');
    } finally {
      setLoading(false);
    }
  };

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700, color: 'var(--text-primary)' }}>
            {isEdit ? 'Edit Transaction' : 'Add Transaction'}
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Type Toggle */}
            <div className="form-group">
              <label className="form-label">Transaction Type</label>
              <div className="type-toggle">
                {['expense', 'income'].map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`type-btn ${form.type === t ? `active-${t}` : ''}`}
                    onClick={() => { set('type', t); set('category', ''); }}
                  >
                    {t === 'income' ? '↑ Income' : '↓ Expense'}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount */}
            <div className="form-group">
              <label className="form-label" htmlFor="tx-amount">Amount (₹)</label>
              <input
                id="tx-amount"
                type="number"
                className="form-input"
                placeholder="0.00"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => set('amount', e.target.value)}
                style={{ borderColor: errors.amount ? '#ef4444' : undefined }}
              />
              {errors.amount && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.amount}</span>}
            </div>

            {/* Category */}
            <div className="form-group">
              <label className="form-label" htmlFor="tx-category">Category</label>
              <select
                id="tx-category"
                className="form-input"
                value={form.category}
                onChange={(e) => set('category', e.target.value)}
                style={{ borderColor: errors.category ? '#ef4444' : undefined }}
              >
                <option value="">Select a category</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              {errors.category && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.category}</span>}
            </div>

            {/* Description */}
            <div className="form-group">
              <label className="form-label" htmlFor="tx-desc">Description</label>
              <input
                id="tx-desc"
                type="text"
                className="form-input"
                placeholder="e.g., Lunch at restaurant"
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                style={{ borderColor: errors.description ? '#ef4444' : undefined }}
                maxLength={200}
              />
              {errors.description && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.description}</span>}
            </div>

            {/* Date & Payment row */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="tx-date">Date</label>
                <input
                  id="tx-date"
                  type="date"
                  className="form-input"
                  value={form.date}
                  onChange={(e) => set('date', e.target.value)}
                  style={{ borderColor: errors.date ? '#ef4444' : undefined }}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="tx-payment">Payment Method</label>
                <select id="tx-payment" className="form-input" value={form.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value)}>
                  {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
            </div>

            {/* Notes */}
            <div className="form-group">
              <label className="form-label" htmlFor="tx-notes">Notes (optional)</label>
              <textarea
                id="tx-notes"
                className="form-input"
                placeholder="Additional notes..."
                value={form.notes}
                onChange={(e) => set('notes', e.target.value)}
                rows={2}
                maxLength={500}
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <>
                  <div style={{ width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Saving...
                </>
              ) : isEdit ? 'Save Changes' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default TransactionModal;
