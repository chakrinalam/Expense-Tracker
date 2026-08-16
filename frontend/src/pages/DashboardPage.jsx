import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp, TrendingDown, Wallet, Target, Plus,
  ArrowUpRight, ArrowDownLeft, ArrowRight
} from 'lucide-react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend,
  LineChart, Line, Area, AreaChart
} from 'recharts';
import { analyticsService, transactionService } from '../services/services';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDate, getCategoryColor, getGreeting } from '../utils/helpers';
import TransactionModal from '../components/TransactionModal';
import toast from 'react-hot-toast';

const SummaryCard = ({ title, value, subtitle, icon: Icon, color, bg }) => (
  <div className="summary-card animate-fade-in">
    <div className="summary-icon" style={{ background: bg }}>
      <Icon size={22} color={color} />
    </div>
    <div style={{ flex: 1 }}>
      <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>{title}</p>
      <p style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
        {value}
      </p>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</p>
    </div>
  </div>
);

const SkeletonCard = () => (
  <div className="summary-card">
    <div style={{ width: 48, height: 48, borderRadius: 12 }} className="skeleton" />
    <div style={{ flex: 1 }}>
      <div style={{ height: 14, width: '60%', marginBottom: 8 }} className="skeleton" />
      <div style={{ height: 22, width: '80%', marginBottom: 6 }} className="skeleton" />
      <div style={{ height: 12, width: '40%' }} className="skeleton" />
    </div>
  </div>
);

const DashboardPage = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [trend, setTrend] = useState([]);
  const [recentTx, setRecentTx] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const fetchData = async () => {
    try {
      const [sumRes, catRes, monRes, trendRes, txRes] = await Promise.all([
        analyticsService.getSummary({ period: 'this_month' }),
        analyticsService.getCategories({ period: 'this_month' }),
        analyticsService.getMonthly(),
        analyticsService.getTrend(),
        transactionService.getAll({ limit: 8, sortBy: 'date', sortOrder: 'desc' }),
      ]);
      setSummary(sumRes.data.data);
      setCategories(catRes.data.data);
      setMonthly(monRes.data.data);
      setTrend(trendRes.data.data);
      setRecentTx(txRes.data.data);
    } catch (err) {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleTxSaved = () => { fetchData(); };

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

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
      {/* Header */}
      <div style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h2 style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)' }}>
            {getGreeting()}, {user?.name?.split(' ')[0]} 👋
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginTop: 4 }}>
            Here's your financial overview for this month
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)} id="dashboard-add-tx">
          <Plus size={18} /> Add Transaction
        </button>
      </div>

      {/* Summary Cards */}
      <div className="summary-grid" style={{ marginBottom: 28 }}>
        {loading ? (
          Array(4).fill(0).map((_, i) => <SkeletonCard key={i} />)
        ) : (
          <>
            <SummaryCard
              title="Total Balance"
              value={formatCurrency(summary?.balance)}
              subtitle="Income − Expenses"
              icon={Wallet}
              color="#6366f1"
              bg="rgba(99,102,241,0.12)"
            />
            <SummaryCard
              title="Total Income"
              value={formatCurrency(summary?.totalIncome)}
              subtitle="This month"
              icon={TrendingUp}
              color="#10b981"
              bg="rgba(16,185,129,0.12)"
            />
            <SummaryCard
              title="Total Expenses"
              value={formatCurrency(summary?.totalExpenses)}
              subtitle="This month"
              icon={TrendingDown}
              color="#ef4444"
              bg="rgba(239,68,68,0.12)"
            />
            <SummaryCard
              title="Savings"
              value={formatCurrency(summary?.savings)}
              subtitle="Money saved"
              icon={Target}
              color="#f59e0b"
              bg="rgba(245,158,11,0.12)"
            />
          </>
        )}
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
        {/* Monthly Bar Chart */}
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>
            Income vs Expenses
          </h3>
          {loading ? (
            <div style={{ height: 220 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthly.slice(-6)} barSize={10}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}K` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expense" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Pie Chart */}
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>
            Expense by Category
          </h3>
          {loading ? (
            <div style={{ height: 220 }} className="skeleton" />
          ) : categories.length === 0 ? (
            <div className="empty-state" style={{ padding: 40 }}>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>No expense data yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={categories.slice(0, 6)}
                  cx="40%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="total"
                >
                  {categories.slice(0, 6).map((entry, index) => (
                    <Cell key={index} fill={getCategoryColor(entry.category)} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          )}
          {/* Legend */}
          {!loading && categories.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 8 }}>
              {categories.slice(0, 5).map((c) => (
                <div key={c.category} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: getCategoryColor(c.category) }} />
                    <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{c.category}</span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)' }}>
                    {c.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Spending Trend */}
      <div className="chart-container" style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20, color: 'var(--text-primary)' }}>
          Spending Trend (Last 30 Days)
        </h3>
        {loading ? (
          <div style={{ height: 180 }} className="skeleton" />
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}K` : v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="amount" name="Expenses" stroke="#6366f1" strokeWidth={2} fill="url(#trendGradient)" dot={false} activeDot={{ r: 5, fill: '#6366f1' }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Recent Transactions */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>Recent Transactions</h3>
          <Link to="/transactions" className="btn btn-secondary btn-sm" style={{ textDecoration: 'none' }}>
            View All <ArrowRight size={14} />
          </Link>
        </div>

        {loading ? (
          <div style={{ padding: 24 }}>
            {Array(5).fill(0).map((_, i) => (
              <div key={i} style={{ display: 'flex', gap: 12, marginBottom: 16, alignItems: 'center' }}>
                <div style={{ width: 36, height: 36, borderRadius: '50%' }} className="skeleton" />
                <div style={{ flex: 1 }}>
                  <div style={{ height: 14, width: '50%', marginBottom: 6 }} className="skeleton" />
                  <div style={{ height: 12, width: '30%' }} className="skeleton" />
                </div>
                <div style={{ height: 16, width: 80 }} className="skeleton" />
              </div>
            ))}
          </div>
        ) : recentTx.length === 0 ? (
          <div className="empty-state">
            <Wallet size={48} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
            <p style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>No transactions yet</p>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 20 }}>Start tracking your finances by adding your first transaction.</p>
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
                  <th>Type</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recentTx.map((tx) => (
                  <tr key={tx._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: tx.type === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                        }}>
                          {tx.type === 'income'
                            ? <ArrowUpRight size={16} color="#10b981" />
                            : <ArrowDownLeft size={16} color="#ef4444" />
                          }
                        </div>
                        <span style={{ fontWeight: 500, fontSize: 14 }}>{tx.description}</span>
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
                    <td>
                      <span className={`badge badge-${tx.type}`}>
                        {tx.type}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: tx.type === 'income' ? '#10b981' : '#ef4444' }}>
                      {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Mobile cards */}
            <div className="mobile-cards" style={{ padding: 16 }}>
              {recentTx.map((tx) => (
                <div key={tx._id} style={{
                  background: 'var(--bg-secondary)', borderRadius: 12, padding: 14,
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: 10,
                      background: tx.type === 'income' ? 'rgba(16,185,129,0.12)' : 'rgba(239,68,68,0.12)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      {tx.type === 'income' ? <ArrowUpRight size={18} color="#10b981" /> : <ArrowDownLeft size={18} color="#ef4444" />}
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
        <TransactionModal onClose={() => setShowModal(false)} onSaved={handleTxSaved} />
      )}
    </div>
  );
};

export default DashboardPage;
