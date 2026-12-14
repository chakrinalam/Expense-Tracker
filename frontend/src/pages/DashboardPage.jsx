import { useState, useEffect, useCallback } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, Wallet, Target, Plus, HandCoins,
  ArrowUpRight, ArrowDownLeft, ArrowRight, Landmark, PiggyBank, AlertTriangle
} from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  AreaChart, Area
} from 'recharts';
import { analyticsService, transactionService } from '../services/services';
import { useAuth } from '../context/AuthContext';
import { useOffline } from '../context/OfflineContext';
import { formatCurrency, formatDate, getCategoryColor, getGreeting } from '../utils/helpers';
import TransactionModal from '../components/TransactionModal';
import toast from 'react-hot-toast';

const DATE_FILTERS = [
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'this_week' },
  { label: 'This Month', value: 'this_month' },
  { label: 'Last Month', value: 'last_month' },
  { label: 'Custom', value: 'custom' },
];

const SummaryCard = ({ title, value, subtitle, icon: Icon, color, bg, badge }) => (
  <div className="summary-card animate-fade-in">
    <div className="summary-icon" style={{ background: bg }}>
      <Icon size={20} color={color} />
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>{title}</p>
        {badge}
      </div>
      <p style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.02em', wordBreak: 'break-word' }}>
        {value}
      </p>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</p>
    </div>
  </div>
);

const SkeletonCard = () => (
  <div className="summary-card">
    <div style={{ width: 44, height: 44, borderRadius: 12 }} className="skeleton" />
    <div style={{ flex: 1 }}>
      <div style={{ height: 12, width: '55%', marginBottom: 8 }} className="skeleton" />
      <div style={{ height: 20, width: '75%', marginBottom: 6 }} className="skeleton" />
      <div style={{ height: 11, width: '40%' }} className="skeleton" />
    </div>
  </div>
);

const DashboardPage = () => {
  const { user } = useAuth();
  const { syncVersion } = useOffline();
  const outlet = useOutletContext() || {};
  const [period, setPeriod] = useState('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [trend, setTrend] = useState([]);
  const [recentTx, setRecentTx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchData = useCallback(async () => {
    if (period === 'custom' && (!customStart || !customEnd)) return;
    setLoading(true);
    try {
      const params =
        period === 'custom'
          ? { period, startDate: customStart, endDate: customEnd }
          : { period };

      const [sumRes, catRes, monRes, trendRes, txRes] = await Promise.all([
        analyticsService.getSummary(params),
        analyticsService.getCategories(params),
        analyticsService.getMonthly(),
        analyticsService.getTrend(),
        transactionService.getAll({ limit: 8, sortBy: 'date', sortOrder: 'desc' }),
      ]);
      setSummary(sumRes.data.data);
      setCategories(catRes.data.data);
      setMonthly(monRes.data.data);
      setTrend(trendRes.data.data);
      setRecentTx(txRes.data.data);
    } catch {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    fetchData();
  }, [fetchData, outlet.refreshTick, syncVersion]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 10, padding: '10px 14px', fontSize: 13,
        }}>
          <p style={{ fontWeight: 600, marginBottom: 6 }}>{label}</p>
          {payload.map((p) => (
            <p key={p.name} style={{ color: p.color }}>
              {p.name}: {formatCurrency(p.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  const budgetPct = summary?.budgetUtilisation || 0;
  const budgetColor = budgetPct >= 100 ? '#ef4444' : budgetPct >= 80 ? '#f59e0b' : '#10b981';

  return (
    <div className="animate-fade-in">
      {/* Header + Date Filters */}
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>
            {getGreeting()}, {user?.name?.split(' ')[0]}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginTop: 2 }}>
            Personal cash flow, budgets, and lending overview
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {DATE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setPeriod(f.value)}
              className={`btn btn-sm ${period === f.value ? 'btn-primary' : 'btn-secondary'}`}
            >
              {f.label}
            </button>
          ))}
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)} id="dashboard-add-tx">
            <Plus size={16} /> Add Entry
          </button>
        </div>
      </div>

      {period === 'custom' && (
        <div className="card" style={{ marginBottom: 18, padding: '14px 18px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label className="form-label" htmlFor="dash-start">From</label>
            <input id="dash-start" type="date" className="form-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} style={{ width: 160 }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label className="form-label" htmlFor="dash-end">To</label>
            <input id="dash-end" type="date" className="form-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} style={{ width: 160 }} />
          </div>
        </div>
      )}

      {/* Primary Financial Cards */}
      <div className="summary-grid" style={{ marginBottom: 16 }}>
        {loading ? (
          Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <SummaryCard
              title="Available Balance"
              value={formatCurrency(summary?.availableBalance)}
              subtitle="Cash after lending & borrowing"
              icon={Wallet}
              color="#4f46e5"
              bg="rgba(79,70,229,0.12)"
            />
            <SummaryCard
              title="Total Income"
              value={formatCurrency(summary?.totalIncome)}
              subtitle={`${summary?.incomeCount || 0} income entries`}
              icon={TrendingUp}
              color="#10b981"
              bg="rgba(16,185,129,0.12)"
            />
            <SummaryCard
              title="Total Expenses"
              value={formatCurrency(summary?.totalExpenses)}
              subtitle={`${summary?.expenseCount || 0} expense entries`}
              icon={TrendingDown}
              color="#ef4444"
              bg="rgba(239,68,68,0.12)"
            />
            <SummaryCard
              title="Monthly Savings"
              value={formatCurrency(summary?.monthlySavings)}
              subtitle={`Spending: ${formatCurrency(summary?.monthlySpending)}`}
              icon={Target}
              color="#f59e0b"
              bg="rgba(245,158,11,0.12)"
            />
          </>
        )}
      </div>

      {/* Lending, Borrowing & Budget Row */}
      <div className="summary-grid" style={{ marginBottom: 24 }}>
        {loading ? (
          Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <SummaryCard
              title="Money Given (Period)"
              value={formatCurrency(summary?.moneyGiven)}
              subtitle={`Received back: ${formatCurrency(summary?.moneyReceivedBack)}`}
              icon={HandCoins}
              color="#0284c7"
              bg="rgba(2,132,199,0.12)"
            />
            <SummaryCard
              title="To Collect (Receivables)"
              value={formatCurrency(summary?.outstandingToCollect)}
              subtitle="Outstanding owed to you"
              icon={ArrowDownLeft}
              color="#0284c7"
              bg="rgba(2,132,199,0.12)"
              badge={<span className="badge badge-receivable">Receivable</span>}
            />
            <SummaryCard
              title="To Return (Payables)"
              value={formatCurrency(summary?.outstandingToReturn)}
              subtitle="Outstanding you owe others"
              icon={Landmark}
              color="#d97706"
              bg="rgba(217,119,6,0.12)"
              badge={<span className="badge badge-payable">Payable</span>}
            />
            <SummaryCard
              title="Budget Utilisation"
              value={`${budgetPct}%`}
              subtitle={
                summary?.budgetAllocated > 0
                  ? `${formatCurrency(summary?.monthlySpending)} of ${formatCurrency(summary?.budgetAllocated)}`
                  : 'No monthly budget set'
              }
              icon={PiggyBank}
              color={budgetColor}
              bg={`${budgetColor}1e`}
              badge={
                budgetPct >= 80 && summary?.budgetAllocated > 0 ? (
                  <span className="badge badge-warning">
                    <AlertTriangle size={11} /> {budgetPct >= 100 ? 'Exceeded' : 'High'}
                  </span>
                ) : null
              }
            />
          </>
        )}
      </div>

      {/* Charts Row */}
      <div className="responsive-2col" style={{ marginBottom: 20 }}>
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>
            Income vs Expenses (6 Months)
          </h3>
          {loading ? (
            <div style={{ height: 220 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthly.slice(-6)} barSize={12}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>
            Expense by Category
          </h3>
          {loading ? (
            <div style={{ height: 220 }} className="skeleton" />
          ) : categories.length === 0 ? (
            <div className="empty-state" style={{ padding: 36 }}>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No expense data in selected period</p>
            </div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={190}>
                <PieChart>
                  <Pie
                    data={categories.slice(0, 6)}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="total"
                  >
                    {categories.slice(0, 6).map((entry) => (
                      <Cell key={entry.category} fill={getCategoryColor(entry.category)} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5, marginTop: 6 }}>
                {categories.slice(0, 4).map((c) => (
                  <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <div style={{ width: 8, height: 8, borderRadius: 2, background: getCategoryColor(c.category) }} />
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.category}</span>
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 600 }}>
                      {formatCurrency(c.total)} ({c.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Spending Trend */}
      <div className="chart-container" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>
          Daily Spending Trend (Last 30 Days)
        </h3>
        {loading ? (
          <div style={{ height: 180 }} className="skeleton" />
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="amount" name="Expenses" stroke="#4f46e5" strokeWidth={2} fill="url(#trendGradient)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Recent Transactions */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Recent Transactions</h3>
          <Link to="/transactions" className="btn btn-secondary btn-sm">
            View All <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: 20 }}>
            {Array(4).fill(0).map((_, i) => (
              <div key={i} style={{ height: 42, marginBottom: 10 }} className="skeleton" />
            ))}
          </div>
        ) : recentTx.length === 0 ? (
          <div className="empty-state">
            <Wallet size={42} style={{ color: 'var(--text-muted)', marginBottom: 10 }} />
            <p style={{ fontWeight: 600, marginBottom: 6 }}>No transactions yet</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 16 }}>
              Add your first income or expense entry to see live analytics.
            </p>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={16} /> Add Transaction
            </button>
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
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTx.map((tx) => (
                  <tr key={tx._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 30, height: 30, borderRadius: 8,
                          background: tx.type === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          {tx.type === 'income'
                            ? <ArrowUpRight size={15} color="#10b981" />
                            : <ArrowDownLeft size={15} color="#ef4444" />}
                        </div>
                        <div>
                          <span style={{ fontWeight: 500, fontSize: 14 }}>{tx.description}</span>
                          {(tx.merchant || tx.source) && (
                            <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                              {tx.type === 'income' ? tx.source : tx.merchant}
                            </p>
                          )}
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
                    <td style={{ textAlign: 'right', fontWeight: 700, color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mobile-cards" style={{ padding: 14 }}>
              {recentTx.map((tx) => (
                <div key={tx._id} style={{
                  background: 'var(--bg-secondary)', borderRadius: 12, padding: 12,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{
                      width: 34, height: 34, borderRadius: 10,
                      background: tx.type === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {tx.type === 'income' ? <ArrowUpRight size={17} color="#10b981" /> : <ArrowDownLeft size={17} color="#ef4444" />}
                    </div>
                    <div>
                      <p style={{ fontSize: 14, fontWeight: 600 }}>{tx.description}</p>
                      <p style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{tx.category} · {formatDate(tx.date)}</p>
                    </div>
                  </div>
                  <p style={{ fontWeight: 700, color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {showModal && (
        <TransactionModal onClose={() => setShowModal(false)} onSaved={fetchData} />
      )}
    </div>
  );
};

export default DashboardPage;
