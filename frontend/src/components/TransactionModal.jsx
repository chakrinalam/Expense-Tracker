import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { transactionService } from '../services/services';
import { useOffline } from '../context/OfflineContext';
import { createMutationId } from '../utils/offlineQueue';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  todayISO,
  formatCurrency,
} from '../utils/helpers';

const TransactionModal = ({
  onClose,
  onSaved,
  editTransaction = null,
  defaultType = 'expense',
  lockType = false,
}) => {
  const isEdit = Boolean(editTransaction);
  const { isOnline, queueDraft, isOfflineError } = useOffline();
  const [expenseCats, setExpenseCats] = useState(EXPENSE_CATEGORIES);
  const [incomeCats, setIncomeCats] = useState(INCOME_CATEGORIES);

  const [form, setForm] = useState({
    type: editTransaction?.type || defaultType,
    amount: editTransaction ? String(editTransaction.amount) : '',
    category: editTransaction?.category || '',
    customCategory: '',
    description: editTransaction?.description || '',
    date: editTransaction
      ? new Date(editTransaction.date).toISOString().split('T')[0]
      : todayISO(),
    paymentMethod: editTransaction?.paymentMethod || 'UPI',
    merchant: editTransaction?.merchant || '',
    source: editTransaction?.source || '',
    notes: editTransaction?.notes || '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOnline) {
      transactionService
        .getCategories()
        .then(({ data }) => {
          if (data.data?.expense?.length) setExpenseCats(data.data.expense);
          if (data.data?.income?.length) setIncomeCats(data.data.income);
        })
        .catch(() => {});
    }
  }, [isOnline]);

  const categories = form.type === 'income' ? incomeCats : expenseCats;

  const validate = () => {
    const errs = {};
    if (!form.amount || Number.isNaN(Number(form.amount)) || Number(form.amount) <= 0) {
      errs.amount = 'Valid positive amount is required';
    }
    const resolvedCat =
      form.category === '__custom__' ? form.customCategory.trim() : form.category;
    if (!resolvedCat) errs.category = 'Category is required';
    if (!form.description.trim()) errs.description = 'Description is required';
    if (!form.date) errs.date = 'Date is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) {
      setErrors(errs);
      return;
    }
    setErrors({});
    setLoading(true);

    const resolvedCat =
      form.category === '__custom__' ? form.customCategory.trim() : form.category;

    const payload = {
      type: form.type,
      amount: Number(form.amount),
      category: resolvedCat,
      description: form.description.trim(),
      date: form.date,
      paymentMethod: form.paymentMethod,
      merchant: form.type === 'expense' ? form.merchant.trim() : '',
      source: form.type === 'income' ? form.source.trim() : '',
      notes: form.notes.trim(),
      ...(!isEdit && { clientMutationId: createMutationId() }),
    };

    try {
      if (isEdit) {
        await transactionService.update(editTransaction._id, payload);
        toast.success('Transaction updated!');
      } else if (!isOnline) {
        queueDraft({
          kind: 'transaction',
          payload,
          label: `${payload.type === 'income' ? '+' : '-'}${formatCurrency(payload.amount)} · ${payload.description}`,
        });
        toast.success('Saved offline! Will sync when online.');
      } else {
        try {
          await transactionService.create(payload);
          toast.success(form.type === 'income' ? 'Income added!' : 'Expense added!');
        } catch (err) {
          if (isOfflineError(err)) {
            queueDraft({
              kind: 'transaction',
              payload,
              label: `${payload.type === 'income' ? '+' : '-'}${formatCurrency(payload.amount)} · ${payload.description}`,
            });
            toast.success('Connection lost. Saved as offline draft.');
          } else {
            throw err;
          }
        }
      }
      onSaved?.();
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
            {isEdit
              ? `Edit ${form.type === 'income' ? 'Income' : 'Expense'}`
              : lockType
                ? `Add ${form.type === 'income' ? 'Income' : 'Expense'}`
                : 'Add Transaction'}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close modal"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 4 }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {!lockType && (
              <div className="form-group">
                <label className="form-label">Transaction Type</label>
                <div className="type-toggle">
                  {['expense', 'income'].map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`type-btn ${form.type === t ? `active-${t}` : ''}`}
                      onClick={() => {
                        set('type', t);
                        set('category', '');
                      }}
                    >
                      {t === 'income' ? '↑ Income' : '↓ Expense'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="tx-amount">Amount (₹)</label>
              <input
                id="tx-amount"
                type="number"
                inputMode="decimal"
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
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
                {form.category && !categories.includes(form.category) && form.category !== '__custom__' && (
                  <option value={form.category}>{form.category}</option>
                )}
                <option value="__custom__">+ Custom Category</option>
              </select>
              {errors.category && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.category}</span>}
            </div>

            {form.category === '__custom__' && (
              <div className="form-group">
                <label className="form-label" htmlFor="tx-custom-cat">Custom Category Name</label>
                <input
                  id="tx-custom-cat"
                  type="text"
                  className="form-input"
                  placeholder="Enter custom category"
                  value={form.customCategory}
                  onChange={(e) => set('customCategory', e.target.value)}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="tx-desc">Description</label>
              <input
                id="tx-desc"
                type="text"
                className="form-input"
                placeholder={form.type === 'income' ? 'e.g., Monthly internship stipend' : 'e.g., Lunch at canteen'}
                value={form.description}
                onChange={(e) => set('description', e.target.value)}
                style={{ borderColor: errors.description ? '#ef4444' : undefined }}
                maxLength={200}
              />
              {errors.description && <span style={{ color: '#ef4444', fontSize: 12 }}>{errors.description}</span>}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="tx-party">
                {form.type === 'income' ? 'Source of Income (optional)' : 'Merchant / Recipient (optional)'}
              </label>
              <input
                id="tx-party"
                type="text"
                className="form-input"
                placeholder={form.type === 'income' ? 'e.g., Employer, Parents, Client' : 'e.g., Swiggy, Amazon, Local Shop'}
                value={form.type === 'income' ? form.source : form.merchant}
                onChange={(e) => set(form.type === 'income' ? 'source' : 'merchant', e.target.value)}
                maxLength={120}
              />
            </div>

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
                <select
                  id="tx-payment"
                  className="form-input"
                  value={form.paymentMethod}
                  onChange={(e) => set('paymentMethod', e.target.value)}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>
            </div>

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
              {loading ? 'Saving...' : isEdit ? 'Save Changes' : `Add ${form.type === 'income' ? 'Income' : 'Expense'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TransactionModal;
