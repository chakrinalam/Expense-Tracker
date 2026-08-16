import { useState, useEffect } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Legend, LineChart, Line, AreaChart, Area
} from 'recharts';
import { analyticsService } from '../services/services';
import { formatCurrency, getCategoryColor } from '../utils/helpers';
import toast from 'react-hot-toast';
import { TrendingUp, TrendingDown, DollarSign, Activity, ArrowUp, BarChart3 } from 'lucide-react';

const PERIODS = [
  { label: 'This Month', value: 'this_month' },
  { label: 'Last Month', value: 'last_month' },
  { label: 'Last 3 Months', value: 'last_3_months' },
  { label: 'Last 6 Months', value: 'last_6_months' },
  { label: 'This Year', value: 'this_year' },
];

const AnalyticsPage = () => {
  const [period, setPeriod] = useState('this_month');
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [trend, setTrend] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sumRes, catRes, monRes, trendRes] = await Promise.all([
        analyticsService.getSummary({ period }),
        analyticsService.getCategories({ period }),
        analyticsService.getMonthly(),
        analyticsService.getTrend(),
      ]);
      setSummary(sumRes.data.data);
      setCategories(catRes.data.data);
      setMonthly(monRes.data.data);
      setTrend(trendRes.data.data);
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [period]);

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, padding: '10px 14px', fontSize: 13 }}>
          <p style={{ fontWeight: 600, marginBottom: 6 }}>{label}</p>
          {payload.map((p) => (
            <p key={p.name} style={{ color: p.color }}>{p.name}: {formatCurrency(p.value)}</p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>Analytics</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Detailed financial insights</p>
        </div>
        {/* Period Filter */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`btn btn-sm ${period === p.value ? 'btn-primary' : 'btn-secondary'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Total Income', value: formatCurrency(summary?.totalIncome), icon: TrendingUp, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
          { label: 'Total Expenses', value: formatCurrency(summary?.totalExpenses), icon: TrendingDown, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
          { label: 'Net Savings', value: formatCurrency(summary?.savings), icon: DollarSign, color: '#6366f1', bg: 'rgba(99,102,241,0.1)' },
          { label: 'Avg Daily Spend', value: formatCurrency(summary?.avgDailySpending), icon: Activity, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
          { label: 'Total Transactions', value: summary?.totalTransactions || 0, icon: BarChart3, color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)' },
          { label: 'Largest Transaction', value: formatCurrency(summary?.largestTransaction?.amount), icon: ArrowUp, color: '#3b82f6', bg: 'rgba(59,130,246,0.1)' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} style={{ background: bg, border: `1px solid ${color}25`, borderRadius: 14, padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Icon size={16} color={color} />
              <span style={{ fontSize: 12, color, fontWeight: 600 }}>{label}</span>
            </div>
            {loading ? (
              <div style={{ height: 24, width: '70%' }} className="skeleton" />
            ) : (
              <p style={{ fontSize: 20, fontWeight: 800, color }}>{value}</p>
            )}
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {/* Category Breakdown */}
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Expense by Category</h3>
          {loading ? (
            <div style={{ height: 260 }} className="skeleton" />
          ) : categories.length === 0 ? (
            <div className="empty-state" style={{ padding: 40 }}>
              <p style={{ color: 'var(--text-muted)' }}>No expense data</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={categories} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={3} dataKey="total">
                  {categories.map((entry, index) => (
                    <Cell key={index} fill={getCategoryColor(entry.category)} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend formatter={(value) => <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{value}</span>} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Monthly Comparison */}
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Monthly Comparison</h3>
          {loading ? (
            <div style={{ height: 260 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={260}>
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
      </div>

      {/* Spending Trend */}
      <div className="chart-container" style={{ marginBottom: 20 }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Spending Trend (30 Days)</h3>
        {loading ? (
          <div style={{ height: 200 }} className="skeleton" />
        ) : (
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} interval={4} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v/1000).toFixed(0)}K` : v}`} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="amount" name="Expenses" stroke="#6366f1" strokeWidth={2.5} fill="url(#areaGrad)" dot={false} activeDot={{ r: 5, fill: '#6366f1' }} />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Category Table */}
      {!loading && categories.length > 0 && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700 }}>Category Breakdown</h3>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Transactions</th>
                <th>Total Spent</th>
                <th>% of Total</th>
                <th>Distribution</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.category}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: 2, background: getCategoryColor(c.category) }} />
                      <strong>{c.category}</strong>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{c.count}</td>
                  <td style={{ fontWeight: 700, color: '#ef4444' }}>{formatCurrency(c.total)}</td>
                  <td>{c.percentage}%</td>
                  <td style={{ width: 200 }}>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${c.percentage}%`, background: getCategoryColor(c.category) }} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;
