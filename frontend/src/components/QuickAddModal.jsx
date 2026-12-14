import { useState, useEffect } from 'react';
import {
  X, ArrowDownLeft, ArrowUpRight, HandCoins, Download, Landmark, RefreshCw, Zap, WifiOff
} from 'lucide-react';
import toast from 'react-hot-toast';
import { transactionService, peopleService } from '../services/services';
import { useOffline } from '../context/OfflineContext';
import { createMutationId } from '../utils/offlineQueue';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
  todayISO,
  formatCurrency,
} from '../utils/helpers';

const ACTIONS = [
  { id: 'expense', label: 'Add Expense', icon: ArrowDownLeft, color: '#ef4444', bg: 'rgba(239,68,68,0.12)' },
  { id: 'income', label: 'Add Income', icon: ArrowUpRight, color: '#10b981', bg: 'rgba(16,185,129,0.12)' },
  { id: 'give', label: 'Give Money', icon: HandCoins, color: '#0284c7', bg: 'rgba(2,132,199,0.12)' },
  { id: 'receive_repayment', label: 'Receive Repayment', icon: Download, color: '#059669', bg: 'rgba(5,150,105,0.12)' },
  { id: 'borrow', label: 'Borrow Money', icon: Landmark, color: '#d97706', bg: 'rgba(217,119,6,0.12)' },
  { id: 'repay_borrowed', label: 'Repay Borrowed', icon: RefreshCw, color: '#7c3aed', bg: 'rgba(124,58,237,0.12)' },
];

const QuickAddModal = ({ initialAction = 'expense', onClose, onCompleted }) => {
  const { isOnline, queueDraft, isOfflineError } = useOffline();
  const [action, setAction] = useState(initialAction);
  const [quickMode, setQuickMode] = useState(true);
  const [people, setPeople] = useState([]);
  const [expenseCats, setExpenseCats] = useState(EXPENSE_CATEGORIES);
  const [incomeCats, setIncomeCats] = useState(INCOME_CATEGORIES);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    amount: '',
    category: 'Food',
    customCategory: '',
    description: '',
    date: todayISO(),
    paymentMethod: 'UPI',
    merchant: '',
    source: '',
    notes: '',
    personId: '',
    personName: '',
    purpose: '',
    allowAdvance: false,
  });

  useEffect(() => {
    if (isOnline) {
      peopleService
        .getAll()
        .then(({ data }) => setPeople(data.data || []))
        .catch(() => {});
      transactionService
        .getCategories()
        .then(({ data }) => {
          if (data.data?.expense?.length) setExpenseCats(data.data.expense);
          if (data.data?.income?.length) setIncomeCats(data.data.income);
        })
        .catch(() => {});
    }
  }, [isOnline]);

  useEffect(() => {
    if (action === 'expense') {
      setForm((f) => ({ ...f, category: expenseCats[0] || 'Food' }));
    } else if (action === 'income') {
      setForm((f) => ({ ...f, category: incomeCats[0] || 'Salary' }));
    }
  }, [action, expenseCats, incomeCats]);

  const set = (key, val) => setForm((f) => ({ ...f, [key]: val }));

  const selectedPerson = people.find((p) => p._id === form.personId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = Number(form.amount);
    if (!numAmount || numAmount <= 0) {
      toast.error('Enter a valid positive amount');
      return;
    }

    const mutationId = createMutationId();
    setLoading(true);

    try {
      if (action === 'expense' || action === 'income') {
        const finalCategory =
          form.category === '__custom__' ? form.customCategory.trim() : form.category;
        if (!finalCategory) {
          toast.error('Please select or enter a category');
          setLoading(false);
          return;
        }
        const finalDesc =
          form.description.trim() ||
          (action === 'expense'
            ? form.merchant.trim() || `${finalCategory} expense`
            : form.source.trim() || `${finalCategory} income`);

        const payload = {
          type: action,
          amount: numAmount,
          category: finalCategory,
          description: finalDesc,
          date: form.date,
          paymentMethod: form.paymentMethod,
          merchant: action === 'expense' ? form.merchant.trim() : '',
          source: action === 'income' ? form.source.trim() : '',
          notes: form.notes.trim(),
          clientMutationId: mutationId,
        };

        if (!isOnline) {
          queueDraft({
            kind: 'transaction',
            payload,
            label: `${action === 'income' ? '+' : '-'}${formatCurrency(numAmount)} · ${finalDesc}`,
          });
          toast.success('Saved offline! Will sync when back online.');
          onCompleted?.();
          onClose();
          return;
        }

        try {
          await transactionService.create(payload);
          toast.success(action === 'expense' ? 'Expense recorded!' : 'Income recorded!');
        } catch (err) {
          if (isOfflineError(err)) {
            queueDraft({
              kind: 'transaction',
              payload,
              label: `${action === 'income' ? '+' : '-'}${formatCurrency(numAmount)} · ${finalDesc}`,
            });
            toast.success('Network unavailable. Saved offline for auto-sync.');
          } else {
            throw err;
          }
        }
      } else if (action === 'give' || action === 'borrow') {
        const useNewPerson = form.personId === '__new__' || (!form.personId && form.personName.trim());
        if (!form.personId && !form.personName.trim()) {
          toast.error('Select a person or enter a new person name');
          setLoading(false);
          return;
        }
        if (form.personId === '__new__' && !form.personName.trim()) {
          toast.error('Enter the person name');
          setLoading(false);
          return;
        }
        const purpose = form.purpose.trim() || (action === 'give' ? 'Money given' : 'Money borrowed');
        const payload = {
          ...(useNewPerson ? { personName: form.personName.trim() } : { personId: form.personId }),
          amount: numAmount,
          date: form.date,
          paymentMethod: form.paymentMethod,
          purpose,
          notes: form.notes.trim(),
          clientMutationId: mutationId,
        };

        const kind = action === 'give' ? 'lending' : 'borrowing';
        const targetLabel = useNewPerson ? form.personName.trim() : selectedPerson?.name || 'Person';

        if (!isOnline) {
          queueDraft({
            kind,
            payload,
            label: `${action === 'give' ? 'Gave' : 'Borrowed'} ${formatCurrency(numAmount)} · ${targetLabel}`,
          });
          toast.success('Saved offline! Will sync when back online.');
          onCompleted?.();
          onClose();
          return;
        }

        try {
          if (action === 'give') {
            await peopleService.createLending(payload);
            toast.success(`Recorded ${formatCurrency(numAmount)} given to ${targetLabel}`);
          } else {
            await peopleService.createBorrowing(payload);
            toast.success(`Recorded ${formatCurrency(numAmount)} borrowed from ${targetLabel}`);
          }
        } catch (err) {
          if (isOfflineError(err)) {
            queueDraft({
              kind,
              payload,
              label: `${action === 'give' ? 'Gave' : 'Borrowed'} ${formatCurrency(numAmount)} · ${targetLabel}`,
            });
            toast.success('Network unavailable. Saved offline for auto-sync.');
          } else {
            throw err;
          }
        }
      } else if (action === 'receive_repayment' || action === 'repay_borrowed') {
        if (!form.personId || form.personId === '__new__') {
          toast.error('Select a person');
          setLoading(false);
          return;
        }
        const direction = action === 'receive_repayment' ? 'receivable' : 'payable';
        const payload = {
          personId: form.personId,
          direction,
          amount: numAmount,
          date: form.date,
          paymentMethod: form.paymentMethod,
          notes: form.notes.trim(),
          allowAdvance: Boolean(form.allowAdvance),
          clientMutationId: mutationId,
        };

        const targetLabel = selectedPerson?.name || 'Person';

        if (!isOnline) {
          queueDraft({
            kind: 'repayment',
            payload,
            label: `${direction === 'receivable' ? 'Received' : 'Repaid'} ${formatCurrency(numAmount)} · ${targetLabel}`,
          });
          toast.success('Saved offline! Will sync when back online.');
          onCompleted?.();
          onClose();
          return;
        }

        try {
          await peopleService.createRepayment(payload);
          toast.success(
            direction === 'receivable'
              ? `Recorded ${formatCurrency(numAmount)} received from ${targetLabel}`
              : `Recorded ${formatCurrency(numAmount)} repaid to ${targetLabel}`
          );
        } catch (err) {
          if (isOfflineError(err)) {
            queueDraft({
              kind: 'repayment',
              payload,
              label: `${direction === 'receivable' ? 'Received' : 'Repaid'} ${formatCurrency(numAmount)} · ${targetLabel}`,
            });
            toast.success('Network unavailable. Saved offline for auto-sync.');
          } else {
            throw err;
          }
        }
      }

      onCompleted?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save entry');
    } finally {
      setLoading(false);
    }
  };

  const isPersonal = action === 'expense' || action === 'income';
  const isRepayment = action === 'receive_repayment' || action === 'repay_borrowed';
  const categories = action === 'income' ? incomeCats : expenseCats;

  const filteredPeopleForRepayment =
    action === 'receive_repayment'
      ? people.filter((p) => p.outstandingReceivable > 0 || p.totalGiven > 0)
      : action === 'repay_borrowed'
        ? people.filter((p) => p.outstandingPayable > 0 || p.totalBorrowed > 0)
        : people;

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                background: 'rgba(79,70,229,0.12)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Zap size={18} color="#4f46e5" />
            </div>
            <div>
              <h2 style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)' }}>Quick Add</h2>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>Record money in seconds</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Quick Add"
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 6 }}
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!isOnline && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: 'rgba(245,158,11,0.14)',
                  color: '#d97706',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                <WifiOff size={15} />
                Offline mode: entry will be queued and auto-synced when online.
              </div>
            )}

            {/* 6 Action Pills */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
              {ACTIONS.map((item) => {
                const Icon = item.icon;
                const active = action === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAction(item.id)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      padding: '10px 6px',
                      borderRadius: 12,
                      cursor: 'pointer',
                      border: active ? `1.5px solid ${item.color}` : '1px solid var(--border)',
                      background: active ? item.bg : 'var(--bg-secondary)',
                      color: active ? item.color : 'var(--text-secondary)',
                      fontSize: 11,
                      fontWeight: active ? 700 : 500,
                      textAlign: 'center',
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {action === 'expense' && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  {quickMode ? 'Quick entry (minimal fields)' : 'Detailed entry'}
                </span>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setQuickMode((m) => !m)}
                >
                  {quickMode ? 'More fields' : 'Quick mode'}
                </button>
              </div>
            )}

            {/* Amount */}
            <div className="form-group">
              <label className="form-label" htmlFor="qa-amount">Amount (₹)</label>
              <input
                id="qa-amount"
                type="number"
                inputMode="decimal"
                className="form-input"
                placeholder="0.00"
                min="0.01"
                step="0.01"
                required
                value={form.amount}
                onChange={(e) => set('amount', e.target.value)}
                style={{ fontSize: 18, fontWeight: 700 }}
              />
            </div>

            {/* Personal Expense / Income fields */}
            {isPersonal && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-category">Category</label>
                    <select
                      id="qa-category"
                      className="form-input"
                      value={form.category}
                      onChange={(e) => set('category', e.target.value)}
                    >
                      {categories.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                      <option value="__custom__">+ Custom category</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-payment">Payment</label>
                    <select
                      id="qa-payment"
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

                {form.category === '__custom__' && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-custom-cat">Custom Category Name</label>
                    <input
                      id="qa-custom-cat"
                      type="text"
                      className="form-input"
                      placeholder="e.g., Pet Care"
                      value={form.customCategory}
                      onChange={(e) => set('customCategory', e.target.value)}
                      required
                    />
                  </div>
                )}

                {(!quickMode || action === 'income') && (
                  <>
                    <div className="form-group">
                      <label className="form-label" htmlFor="qa-desc">Description</label>
                      <input
                        id="qa-desc"
                        type="text"
                        className="form-input"
                        placeholder={action === 'income' ? 'e.g., Stipend / Allowance' : 'e.g., Lunch, Metro pass'}
                        value={form.description}
                        onChange={(e) => set('description', e.target.value)}
                      />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <div className="form-group">
                        <label className="form-label" htmlFor="qa-party">
                          {action === 'income' ? 'Source of Income' : 'Merchant / Recipient'}
                        </label>
                        <input
                          id="qa-party"
                          type="text"
                          className="form-input"
                          placeholder={action === 'income' ? 'e.g., Parents / Company' : 'e.g., Swiggy / Store'}
                          value={action === 'income' ? form.source : form.merchant}
                          onChange={(e) => set(action === 'income' ? 'source' : 'merchant', e.target.value)}
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label" htmlFor="qa-date">Date</label>
                        <input
                          id="qa-date"
                          type="date"
                          className="form-input"
                          value={form.date}
                          onChange={(e) => set('date', e.target.value)}
                        />
                      </div>
                    </div>
                  </>
                )}

                {quickMode && action === 'expense' && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-quick-note">Description / Note (optional)</label>
                    <input
                      id="qa-quick-note"
                      type="text"
                      className="form-input"
                      placeholder="Optional note (auto-fills from category)"
                      value={form.description}
                      onChange={(e) => set('description', e.target.value)}
                    />
                  </div>
                )}
              </>
            )}

            {/* People & Lending / Borrowing fields */}
            {!isPersonal && (
              <>
                <div className="form-group">
                  <label className="form-label" htmlFor="qa-person">Person</label>
                  <select
                    id="qa-person"
                    className="form-input"
                    value={form.personId}
                    onChange={(e) => set('personId', e.target.value)}
                    required={!isRepayment ? false : true}
                  >
                    <option value="">Select person</option>
                    {(isRepayment ? filteredPeopleForRepayment : people).map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                        {action === 'receive_repayment' ? ` (Owes you ${formatCurrency(p.outstandingReceivable)})` : ''}
                        {action === 'repay_borrowed' ? ` (You owe ${formatCurrency(p.outstandingPayable)})` : ''}
                      </option>
                    ))}
                    {!isRepayment && <option value="__new__">+ Add New Person</option>}
                  </select>
                </div>

                {!isRepayment && (form.personId === '__new__' || (!form.personId && people.length === 0)) && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-new-person">New Person Name</label>
                    <input
                      id="qa-new-person"
                      type="text"
                      className="form-input"
                      placeholder="e.g., Rahul"
                      value={form.personName}
                      onChange={(e) => set('personName', e.target.value)}
                      required
                    />
                  </div>
                )}

                {selectedPerson && isRepayment && (
                  <div
                    style={{
                      fontSize: 12,
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-secondary)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {action === 'receive_repayment'
                      ? `Outstanding to collect: ${formatCurrency(selectedPerson.outstandingReceivable)}`
                      : `Remaining payable: ${formatCurrency(selectedPerson.outstandingPayable)}`}
                  </div>
                )}

                {!isRepayment && (
                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-purpose">Purpose</label>
                    <input
                      id="qa-purpose"
                      type="text"
                      className="form-input"
                      placeholder={action === 'give' ? 'e.g., Dinner split / Emergency' : 'e.g., Hostel fee'}
                      value={form.purpose}
                      onChange={(e) => set('purpose', e.target.value)}
                      required
                    />
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-p-date">Date</label>
                    <input
                      id="qa-p-date"
                      type="date"
                      className="form-input"
                      value={form.date}
                      onChange={(e) => set('date', e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" htmlFor="qa-p-method">Payment Method</label>
                    <select
                      id="qa-p-method"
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

                {isRepayment && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.allowAdvance}
                      onChange={(e) => set('allowAdvance', e.target.checked)}
                    />
                    Allow advance repayment / credit balance above outstanding
                  </label>
                )}

                <div className="form-group">
                  <label className="form-label" htmlFor="qa-p-notes">Notes (optional)</label>
                  <input
                    id="qa-p-notes"
                    type="text"
                    className="form-input"
                    placeholder="Optional notes..."
                    value={form.notes}
                    onChange={(e) => set('notes', e.target.value)}
                  />
                </div>
              </>
            )}
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isOnline ? 'Save Entry' : 'Save Offline'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default QuickAddModal;
