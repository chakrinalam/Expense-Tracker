import { useState, useEffect, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  UserPlus, HandCoins, ArrowDownLeft, Landmark, RefreshCw,
  Search, ChevronRight, Users, CheckCircle2, Clock, History
} from 'lucide-react';
import { peopleService } from '../services/services';
import { useOffline } from '../context/OfflineContext';
import { formatCurrency, formatDate } from '../utils/helpers';
import { PersonFormModal, MoneyRecordModal } from '../components/PersonActionModals';
import toast from 'react-hot-toast';

const STATUS_TABS = [
  { id: 'all', label: 'All People' },
  { id: 'pending', label: 'Pending' },
  { id: 'receivable', label: 'Owes Me' },
  { id: 'payable', label: 'I Owe' },
  { id: 'settled', label: 'Settled' },
];

const PeoplePage = () => {
  const outlet = useOutletContext() || {};
  const { syncVersion } = useOffline();
  const [people, setPeople] = useState([]);
  const [summary, setSummary] = useState(null);
  const [auditLogs, setAuditLogs] = useState([]);
  const [showAudit, setShowAudit] = useState(false);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [showPersonModal, setShowPersonModal] = useState(false);
  const [recordModal, setRecordModal] = useState(null); // { mode, personId }

  const fetchPeople = useCallback(async () => {
    setLoading(true);
    try {
      const params = { status };
      if (search.trim()) params.search = search.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const [peopleRes, auditRes] = await Promise.all([
        peopleService.getAll(params),
        peopleService.getAuditLogs({ limit: 30 }),
      ]);
      setPeople(peopleRes.data.data || []);
      setSummary(peopleRes.data.summary || null);
      setAuditLogs(auditRes.data.data || []);
    } catch {
      toast.error('Failed to load people ledger');
    } finally {
      setLoading(false);
    }
  }, [search, status, startDate, endDate]);

  useEffect(() => {
    fetchPeople();
  }, [fetchPeople, outlet.refreshTick, syncVersion]);

  return (
    <div className="animate-fade-in">
      {/* Header & Quick Actions */}
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>People &amp; Money Tracker</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Track money given, partial repayments, and money borrowed separately from personal expenses
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="btn btn-primary btn-sm"
            onClick={() => setRecordModal({ mode: 'lending', personId: '' })}
            id="give-money-btn"
          >
            <HandCoins size={15} /> Give Money
          </button>
          <button
            className="btn btn-success btn-sm"
            onClick={() => setRecordModal({ mode: 'repayment_received', personId: '' })}
            id="receive-repayment-btn"
          >
            <ArrowDownLeft size={15} /> Receive Repayment
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setRecordModal({ mode: 'borrowing', personId: '' })}
            id="borrow-money-btn"
          >
            <Landmark size={15} /> Borrow
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setRecordModal({ mode: 'repayment_paid', personId: '' })}
            id="repay-borrowed-btn"
          >
            <RefreshCw size={15} /> Repay
          </button>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setShowPersonModal(true)}
            id="add-person-btn"
          >
            <UserPlus size={15} /> Add Person
          </button>
        </div>
      </div>

      {/* Receivables vs Payables Summary */}
      <div className="responsive-2col" style={{ marginBottom: 20 }}>
        <div className="card" style={{ borderLeft: '4px solid #0284c7' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-receivable">Money Others Owe Me (Receivables)</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Lending</span>
          </div>
          <div className="responsive-3col" style={{ gap: 10 }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Total Given</p>
              <p style={{ fontSize: 18, fontWeight: 700 }}>{formatCurrency(summary?.totalGiven)}</p>
            </div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Received Back</p>
              <p style={{ fontSize: 18, fontWeight: 700, color: '#10b981' }}>{formatCurrency(summary?.totalReceivedBack)}</p>
            </div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Outstanding</p>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#0284c7' }} id="total-receivable">
                {formatCurrency(summary?.totalReceivable)}
              </p>
            </div>
          </div>
        </div>

        <div className="card" style={{ borderLeft: '4px solid #d97706' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span className="badge badge-payable">Money I Owe Others (Payables)</span>
            <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Borrowing</span>
          </div>
          <div className="responsive-3col" style={{ gap: 10 }}>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Total Borrowed</p>
              <p style={{ fontSize: 18, fontWeight: 700 }}>{formatCurrency(summary?.totalBorrowed)}</p>
            </div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Repaid</p>
              <p style={{ fontSize: 18, fontWeight: 700, color: '#10b981' }}>{formatCurrency(summary?.totalRepaid)}</p>
            </div>
            <div>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Remaining Payable</p>
              <p style={{ fontSize: 20, fontWeight: 800, color: '#d97706' }} id="total-payable">
                {formatCurrency(summary?.totalPayable)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="card" style={{ marginBottom: 18, padding: '14px 18px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatus(tab.id)}
                className={`btn btn-sm ${status === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setShowAudit((s) => !s)}
          >
            <History size={15} /> {showAudit ? 'Hide Audit Trail' : `Audit Trail (${auditLogs.length})`}
          </button>
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 220px' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              id="people-search"
              type="text"
              className="form-input"
              placeholder="Search by person name, phone, email..."
              style={{ paddingLeft: 36 }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>From:</label>
            <input type="date" className="form-input" value={startDate} onChange={(e) => setStartDate(e.target.value)} style={{ width: 150 }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)' }}>To:</label>
            <input type="date" className="form-input" value={endDate} onChange={(e) => setEndDate(e.target.value)} style={{ width: 150 }} />
          </div>
          {(search || startDate || endDate) && (
            <button
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setSearch('');
                setStartDate('');
                setEndDate('');
              }}
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Audit Trail Panel */}
      {showAudit && (
        <div className="card" style={{ marginBottom: 18 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 12 }}>Recent Financial Audit Trail</h3>
          {auditLogs.length === 0 ? (
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No audit activity recorded yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 260, overflowY: 'auto' }}>
              {auditLogs.map((log) => (
                <div
                  key={log._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '8px 12px',
                    borderRadius: 10,
                    background: 'var(--bg-secondary)',
                    fontSize: 13,
                  }}
                >
                  <div>
                    <span className="badge" style={{ marginRight: 8, background: 'rgba(79,70,229,0.12)', color: 'var(--primary)' }}>
                      {log.action.toUpperCase()}
                    </span>
                    <span>{log.summary}</span>
                  </div>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {formatDate(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* People List */}
      {loading ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {Array(3).fill(0).map((_, i) => (
            <div key={i} style={{ height: 110 }} className="skeleton" />
          ))}
        </div>
      ) : people.length === 0 ? (
        <div className="empty-state card">
          <Users size={44} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
          <p style={{ fontWeight: 700, fontSize: 16, marginBottom: 6 }}>No people found</p>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 18 }}>
            Add a friend or record money lent/borrowed to track balances automatically.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button className="btn btn-primary" onClick={() => setRecordModal({ mode: 'lending', personId: '' })}>
              <HandCoins size={16} /> Record Money Given
            </button>
            <button className="btn btn-secondary" onClick={() => setShowPersonModal(true)}>
              <UserPlus size={16} /> Add Person
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 14 }}>
          {people.map((person) => {
            const hasPending = person.outstandingReceivable > 0 || person.outstandingPayable > 0;
            return (
              <div key={person._id} className="card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 44, height: 44, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #4f46e5, #0284c7)',
                      color: 'white', fontWeight: 700, fontSize: 17,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                    }}>
                      {person.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Link
                          to={`/people/${person._id}`}
                          style={{ fontSize: 17, fontWeight: 700, color: 'var(--text-primary)', textDecoration: 'none' }}
                        >
                          {person.name}
                        </Link>
                        {person.isFullySettled && (
                          <span className="badge badge-income">
                            <CheckCircle2 size={12} /> Settled
                          </span>
                        )}
                        {hasPending && (
                          <span className="badge badge-warning">
                            <Clock size={12} /> Pending
                          </span>
                        )}
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                        {person.phone ? `${person.phone} · ` : ''}
                        {person.transactionCount} record(s)
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => setRecordModal({ mode: 'lending', personId: person._id })}
                    >
                      + Give
                    </button>
                    {person.outstandingReceivable > 0 && (
                      <button
                        className="btn btn-success btn-sm"
                        onClick={() => setRecordModal({ mode: 'repayment_received', personId: person._id })}
                      >
                        Receive
                      </button>
                    )}
                    {person.outstandingPayable > 0 && (
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => setRecordModal({ mode: 'repayment_paid', personId: person._id })}
                      >
                        Repay
                      </button>
                    )}
                    <Link to={`/people/${person._id}`} className="btn btn-primary btn-sm">
                      Ledger <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>

                {/* Metrics Row */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                  gap: 10,
                  marginTop: 14,
                  paddingTop: 14,
                  borderTop: '1px solid var(--border)',
                }}>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Given</p>
                    <p style={{ fontSize: 15, fontWeight: 700 }}>{formatCurrency(person.totalGiven)}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Received Back</p>
                    <p style={{ fontSize: 15, fontWeight: 700, color: '#10b981' }}>{formatCurrency(person.totalReceivedBack)}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Outstanding Receivable</p>
                    <p style={{ fontSize: 15, fontWeight: 800, color: person.outstandingReceivable > 0 ? '#0284c7' : person.outstandingReceivable < 0 ? '#8b5cf6' : 'var(--text-primary)' }}>
                      {person.outstandingReceivable < 0
                        ? `Credit ${formatCurrency(Math.abs(person.outstandingReceivable))}`
                        : formatCurrency(person.outstandingReceivable)}
                    </p>
                  </div>
                  {person.totalBorrowed > 0 && (
                    <>
                      <div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Total Borrowed</p>
                        <p style={{ fontSize: 15, fontWeight: 700 }}>{formatCurrency(person.totalBorrowed)}</p>
                      </div>
                      <div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Repaid</p>
                        <p style={{ fontSize: 15, fontWeight: 700, color: '#10b981' }}>{formatCurrency(person.totalRepaid)}</p>
                      </div>
                      <div>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>Remaining Payable</p>
                        <p style={{ fontSize: 15, fontWeight: 800, color: '#d97706' }}>{formatCurrency(person.outstandingPayable)}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showPersonModal && (
        <PersonFormModal
          onClose={() => setShowPersonModal(false)}
          onSaved={fetchPeople}
        />
      )}

      {recordModal && (
        <MoneyRecordModal
          mode={recordModal.mode}
          people={people}
          defaultPersonId={recordModal.personId}
          onClose={() => setRecordModal(null)}
          onSaved={fetchPeople}
        />
      )}
    </div>
  );
};

export default PeoplePage;
