import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link, useOutletContext } from 'react-router-dom';
import {
  ArrowLeft, Edit2, Trash2, HandCoins, ArrowDownLeft, Landmark,
  RefreshCw, History, Phone, Mail
} from 'lucide-react';
import { peopleService } from '../services/services';
import { useOffline } from '../context/OfflineContext';
import { formatCurrency, formatDate } from '../utils/helpers';
import { PersonFormModal, MoneyRecordModal } from '../components/PersonActionModals';
import toast from 'react-hot-toast';

const RECORD_BADGES = {
  lending: { label: 'Money Given', className: 'badge-receivable', sign: '+' },
  repayment_received: { label: 'Repayment Received', className: 'badge-income', sign: '-' },
  borrowing: { label: 'Money Borrowed', className: 'badge-payable', sign: '+' },
  repayment_paid: { label: 'Borrowed Repaid', className: 'badge-expense', sign: '-' },
};

const PersonDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const outlet = useOutletContext() || {};
  const { syncVersion } = useOffline();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showEditPerson, setShowEditPerson] = useState(false);
  const [recordModal, setRecordModal] = useState(null);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const { data } = await peopleService.getById(id, params);
      setDetail(data.data);
    } catch {
      toast.error('Failed to load person ledger');
      navigate('/people');
    } finally {
      setLoading(false);
    }
  }, [id, startDate, endDate, navigate]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail, outlet.refreshTick, syncVersion]);

  const handleDeletePerson = async () => {
    if (!window.confirm(`Delete ${detail?.person?.name} and all associated lending/borrowing records?`)) {
      return;
    }
    try {
      await peopleService.delete(id, true);
      toast.success('Person deleted');
      navigate('/people');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete person');
    }
  };

  const handleDeleteRecord = async (item) => {
    if (!window.confirm('Delete this record? Balances will recalculate automatically.')) return;
    try {
      if (item.recordType === 'lending') await peopleService.deleteLending(item._id);
      else if (item.recordType === 'borrowing') await peopleService.deleteBorrowing(item._id);
      else await peopleService.deleteRepayment(item._id);
      toast.success('Record deleted');
      fetchDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete record');
    }
  };

  if (loading && !detail) {
    return (
      <div style={{ display: 'grid', gap: 14 }}>
        <div style={{ height: 120 }} className="skeleton" />
        <div style={{ height: 220 }} className="skeleton" />
      </div>
    );
  }

  if (!detail) return null;
  const { person, ledger, history, auditLogs } = detail;

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 16 }}>
        <Link to="/people" className="btn btn-secondary btn-sm">
          <ArrowLeft size={15} /> Back to People
        </Link>
      </div>

      {/* Person Header Card */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>{person.name}</h2>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 6, fontSize: 13, color: 'var(--text-secondary)' }}>
              {person.phone && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Phone size={13} /> {person.phone}
                </span>
              )}
              {person.email && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Mail size={13} /> {person.email}
                </span>
              )}
            </div>
            {person.notes && <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 6 }}>{person.notes}</p>}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-sm" onClick={() => setRecordModal({ mode: 'lending' })}>
              <HandCoins size={15} /> Give Money
            </button>
            <button className="btn btn-success btn-sm" onClick={() => setRecordModal({ mode: 'repayment_received' })}>
              <ArrowDownLeft size={15} /> Receive Repayment
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setRecordModal({ mode: 'borrowing' })}>
              <Landmark size={15} /> Borrow
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setRecordModal({ mode: 'repayment_paid' })}>
              <RefreshCw size={15} /> Repay
            </button>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowEditPerson(true)}>
              <Edit2 size={14} /> Edit
            </button>
            <button className="btn btn-danger btn-sm" onClick={handleDeletePerson}>
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </div>

        {/* Ledger Cards */}
        <div className="responsive-2col" style={{ marginTop: 20 }}>
          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(2,132,199,0.08)', border: '1px solid rgba(2,132,199,0.2)' }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#0284c7', marginBottom: 8 }}>LENDING (OWED TO ME)</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Given</p>
                <p style={{ fontSize: 16, fontWeight: 700 }}>{formatCurrency(ledger.totalGiven)}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Received</p>
                <p style={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}>{formatCurrency(ledger.totalReceivedBack)}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Outstanding</p>
                <p style={{ fontSize: 18, fontWeight: 800, color: '#0284c7' }} id="person-outstanding-receivable">
                  {formatCurrency(ledger.outstandingReceivable)}
                </p>
              </div>
            </div>
          </div>

          <div style={{ padding: 14, borderRadius: 12, background: 'rgba(217,119,6,0.08)', border: '1px solid rgba(217,119,6,0.2)' }}>
            <p style={{ fontSize: 12, fontWeight: 700, color: '#d97706', marginBottom: 8 }}>BORROWING (I OWE THEM)</p>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Borrowed</p>
                <p style={{ fontSize: 16, fontWeight: 700 }}>{formatCurrency(ledger.totalBorrowed)}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Total Repaid</p>
                <p style={{ fontSize: 16, fontWeight: 700, color: '#10b981' }}>{formatCurrency(ledger.totalRepaid)}</p>
              </div>
              <div>
                <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>Remaining Payable</p>
                <p style={{ fontSize: 18, fontWeight: 800, color: '#d97706' }} id="person-outstanding-payable">
                  {formatCurrency(ledger.outstandingPayable)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* History Filter + List */}
      <div className="card" style={{ marginBottom: 20, padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>Transaction History ({history.length})</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ width: 150 }} />
            <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ width: 150 }} />
            {(startDate || endDate) && (
              <button className="btn btn-secondary btn-sm" onClick={() => { setStartDate(''); setEndDate(''); }}>
                Clear
              </button>
            )}
          </div>
        </div>

        {history.length === 0 ? (
          <div className="empty-state">
            <p style={{ color: 'var(--text-muted)' }}>No transaction history for this person yet.</p>
          </div>
        ) : (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {history.map((item) => {
              const badge = RECORD_BADGES[item.recordType];
              return (
                <div
                  key={item._id}
                  style={{
                    background: 'var(--bg-secondary)',
                    borderRadius: 12,
                    padding: 14,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className={`badge ${badge.className}`}>{badge.label}</span>
                      <strong style={{ fontSize: 14 }}>{item.title}</strong>
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
                      {formatDate(item.date)} · {item.paymentMethod}
                      {item.notes ? ` · ${item.notes}` : ''}
                    </p>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <strong style={{ fontSize: 16 }}>{formatCurrency(item.amount)}</strong>
                    <button
                      onClick={() => setRecordModal({ mode: item.recordType, editRecord: { ...item, personId: person._id } })}
                      style={{ background: 'rgba(79,70,229,0.1)', border: 'none', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#4f46e5' }}
                      title="Edit"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteRecord(item)}
                      style={{ background: 'rgba(239,68,68,0.1)', border: 'none', borderRadius: 6, padding: '6px 8px', cursor: 'pointer', color: '#ef4444' }}
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Audit Trail */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <History size={17} color="#4f46e5" />
          <h3 style={{ fontSize: 15, fontWeight: 700 }}>Audit Trail</h3>
        </div>
        {auditLogs.length === 0 ? (
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No audit entries yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {auditLogs.map((log) => (
              <div key={log._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 12px', borderRadius: 10, background: 'var(--bg-secondary)' }}>
                <span>
                  <strong style={{ color: 'var(--primary)', marginRight: 8 }}>{log.action.toUpperCase()}</strong>
                  {log.summary}
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>{formatDate(log.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {showEditPerson && (
        <PersonFormModal
          editPerson={person}
          onClose={() => setShowEditPerson(false)}
          onSaved={fetchDetail}
        />
      )}

      {recordModal && (
        <MoneyRecordModal
          mode={recordModal.mode}
          people={[{ ...person, ...ledger }]}
          defaultPersonId={person._id}
          editRecord={recordModal.editRecord || null}
          onClose={() => setRecordModal(null)}
          onSaved={fetchDetail}
        />
      )}
    </div>
  );
};

export default PersonDetailPage;
