import { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { peopleService } from '../services/services';
import { useOffline } from '../context/OfflineContext';
import { createMutationId } from '../utils/offlineQueue';
import { PAYMENT_METHODS, todayISO, formatCurrency } from '../utils/helpers';

export const PersonFormModal = ({ onClose, onSaved, editPerson = null }) => {
  const isEdit = Boolean(editPerson);
  const [form, setForm] = useState({
    name: editPerson?.name || '',
    phone: editPerson?.phone || '',
    email: editPerson?.email || '',
    notes: editPerson?.notes || '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Person name is required');
      return;
    }
    setLoading(true);
    try {
      if (isEdit) {
        await peopleService.update(editPerson._id, form);
        toast.success('Person updated');
      } else {
        await peopleService.create(form);
        toast.success('Person added');
      }
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save person');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 460 }}>
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>{isEdit ? 'Edit Person' : 'Add Person'}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="person-name">Name *</label>
              <input
                id="person-name"
                type="text"
                className="form-input"
                placeholder="e.g., Rahul"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="person-phone">Phone (optional)</label>
                <input
                  id="person-phone"
                  type="tel"
                  className="form-input"
                  placeholder="9876543210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="person-email">Email (optional)</label>
                <input
                  id="person-email"
                  type="email"
                  className="form-input"
                  placeholder="name@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="person-notes">Notes (optional)</label>
              <textarea
                id="person-notes"
                rows={2}
                className="form-input"
                placeholder="Friend, classmate, coworker..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Person'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const MoneyRecordModal = ({
  mode = 'lending', // 'lending' | 'borrowing' | 'repayment_received' | 'repayment_paid'
  people = [],
  defaultPersonId = '',
  editRecord = null,
  onClose,
  onSaved,
}) => {
  const isEdit = Boolean(editRecord);
  const { isOnline, queueDraft, isOfflineError } = useOffline();
  const isRepayment = mode === 'repayment_received' || mode === 'repayment_paid';

  const [form, setForm] = useState({
    personId: editRecord?.personId || defaultPersonId || '',
    personName: '',
    amount: editRecord ? String(editRecord.amount) : '',
    date: editRecord ? new Date(editRecord.date).toISOString().split('T')[0] : todayISO(),
    paymentMethod: editRecord?.paymentMethod || 'UPI',
    purpose: editRecord?.title || editRecord?.purpose || '',
    notes: editRecord?.notes || '',
    allowAdvance: Boolean(editRecord?.allowAdvance),
  });
  const [loading, setLoading] = useState(false);

  const selectedPerson = people.find((p) => p._id === form.personId);

  const titles = {
    lending: isEdit ? 'Edit Money Given' : 'Give Money to Person',
    borrowing: isEdit ? 'Edit Borrowed Money' : 'Borrow Money from Person',
    repayment_received: isEdit ? 'Edit Repayment Received' : 'Receive Repayment',
    repayment_paid: isEdit ? 'Edit Repayment Made' : 'Repay Borrowed Money',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = Number(form.amount);
    if (!numAmount || numAmount <= 0) {
      toast.error('Enter a valid positive amount');
      return;
    }

    setLoading(true);
    const mutationId = createMutationId();

    try {
      if (isEdit) {
        if (mode === 'lending') {
          await peopleService.updateLending(editRecord._id, {
            amount: numAmount,
            date: form.date,
            paymentMethod: form.paymentMethod,
            purpose: form.purpose.trim(),
            notes: form.notes.trim(),
          });
        } else if (mode === 'borrowing') {
          await peopleService.updateBorrowing(editRecord._id, {
            amount: numAmount,
            date: form.date,
            paymentMethod: form.paymentMethod,
            purpose: form.purpose.trim(),
            notes: form.notes.trim(),
          });
        } else {
          await peopleService.updateRepayment(editRecord._id, {
            amount: numAmount,
            date: form.date,
            paymentMethod: form.paymentMethod,
            notes: form.notes.trim(),
            allowAdvance: Boolean(form.allowAdvance),
          });
        }
        toast.success('Record updated & balances recalculated');
      } else if (isRepayment) {
        if (!form.personId || form.personId === '__new__') {
          toast.error('Select a person');
          setLoading(false);
          return;
        }
        const direction = mode === 'repayment_paid' ? 'payable' : 'receivable';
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

        if (!isOnline) {
          queueDraft({
            kind: 'repayment',
            payload,
            label: `${direction === 'payable' ? 'Repaid' : 'Received'} ${formatCurrency(numAmount)} · ${selectedPerson?.name || 'Person'}`,
          });
          toast.success('Saved offline! Will sync automatically.');
          onSaved?.();
          onClose();
          return;
        }

        try {
          await peopleService.createRepayment(payload);
          toast.success(
            direction === 'payable' ? 'Borrowed repayment recorded' : 'Repayment received recorded'
          );
        } catch (err) {
          if (isOfflineError(err)) {
            queueDraft({
              kind: 'repayment',
              payload,
              label: `${direction === 'payable' ? 'Repaid' : 'Received'} ${formatCurrency(numAmount)} · ${selectedPerson?.name || 'Person'}`,
            });
            toast.success('Saved offline! Will sync automatically.');
          } else {
            throw err;
          }
        }
      } else {
        const useNew = form.personId === '__new__' || (!form.personId && form.personName.trim());
        if (!form.personId && !form.personName.trim()) {
          toast.error('Select an existing person or enter a new name');
          setLoading(false);
          return;
        }
        if (form.personId === '__new__' && !form.personName.trim()) {
          toast.error('Enter the new person name');
          setLoading(false);
          return;
        }
        if (!form.purpose.trim()) {
          toast.error('Purpose or description is required');
          setLoading(false);
          return;
        }

        const payload = {
          ...(useNew ? { personName: form.personName.trim() } : { personId: form.personId }),
          amount: numAmount,
          date: form.date,
          paymentMethod: form.paymentMethod,
          purpose: form.purpose.trim(),
          notes: form.notes.trim(),
          clientMutationId: mutationId,
        };

        const kind = mode === 'borrowing' ? 'borrowing' : 'lending';
        const targetName = useNew ? form.personName.trim() : selectedPerson?.name || 'Person';

        if (!isOnline) {
          queueDraft({
            kind,
            payload,
            label: `${mode === 'borrowing' ? 'Borrowed' : 'Gave'} ${formatCurrency(numAmount)} · ${targetName}`,
          });
          toast.success('Saved offline! Will sync automatically.');
          onSaved?.();
          onClose();
          return;
        }

        try {
          if (mode === 'borrowing') {
            await peopleService.createBorrowing(payload);
            toast.success(`Recorded ${formatCurrency(numAmount)} borrowed from ${targetName}`);
          } else {
            await peopleService.createLending(payload);
            toast.success(`Recorded ${formatCurrency(numAmount)} given to ${targetName}`);
          }
        } catch (err) {
          if (isOfflineError(err)) {
            queueDraft({
              kind,
              payload,
              label: `${mode === 'borrowing' ? 'Borrowed' : 'Gave'} ${formatCurrency(numAmount)} · ${targetName}`,
            });
            toast.success('Saved offline! Will sync automatically.');
          } else {
            throw err;
          }
        }
      }

      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save record');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h2 style={{ fontSize: 18, fontWeight: 700 }}>{titles[mode]}</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {!isEdit && (
              <div className="form-group">
                <label className="form-label" htmlFor="rec-person">Person *</label>
                <select
                  id="rec-person"
                  className="form-input"
                  value={form.personId}
                  onChange={(e) => setForm({ ...form, personId: e.target.value })}
                >
                  <option value="">Select person</option>
                  {people.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name}
                      {mode === 'repayment_received' ? ` (Owes you ${formatCurrency(p.outstandingReceivable)})` : ''}
                      {mode === 'repayment_paid' ? ` (You owe ${formatCurrency(p.outstandingPayable)})` : ''}
                    </option>
                  ))}
                  {!isRepayment && <option value="__new__">+ Create New Person</option>}
                </select>
              </div>
            )}

            {!isEdit && !isRepayment && (form.personId === '__new__' || (!form.personId && people.length === 0)) && (
              <div className="form-group">
                <label className="form-label" htmlFor="rec-new-person">New Person Name *</label>
                <input
                  id="rec-new-person"
                  type="text"
                  className="form-input"
                  placeholder="e.g., Rahul"
                  value={form.personName}
                  onChange={(e) => setForm({ ...form, personName: e.target.value })}
                  required
                />
              </div>
            )}

            {selectedPerson && isRepayment && (
              <div style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--bg-secondary)', fontSize: 13 }}>
                {mode === 'repayment_received'
                  ? `Outstanding receivable: ${formatCurrency(selectedPerson.outstandingReceivable)}`
                  : `Remaining payable: ${formatCurrency(selectedPerson.outstandingPayable)}`}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="rec-amount">Amount (₹) *</label>
              <input
                id="rec-amount"
                type="number"
                inputMode="decimal"
                className="form-input"
                placeholder="0.00"
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>

            {!isRepayment && (
              <div className="form-group">
                <label className="form-label" htmlFor="rec-purpose">Purpose / Description *</label>
                <input
                  id="rec-purpose"
                  type="text"
                  className="form-input"
                  placeholder={mode === 'lending' ? 'e.g., Dinner split, Urgent help' : 'e.g., Ticket booking'}
                  value={form.purpose}
                  onChange={(e) => setForm({ ...form, purpose: e.target.value })}
                  required
                />
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-date">Date *</label>
                <input
                  id="rec-date"
                  type="date"
                  className="form-input"
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="rec-method">Payment Method</label>
                <select
                  id="rec-method"
                  className="form-input"
                  value={form.paymentMethod}
                  onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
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
                  onChange={(e) => setForm({ ...form, allowAdvance: e.target.checked })}
                />
                Allow advance repayment / credit balance above outstanding
              </label>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="rec-notes">Notes (optional)</label>
              <textarea
                id="rec-notes"
                rows={2}
                className="form-input"
                placeholder="Optional notes..."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Saving...' : isEdit ? 'Update Record' : 'Save Record'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
