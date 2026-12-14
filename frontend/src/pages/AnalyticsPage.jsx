import { useState, useEffect, useCallback } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Legend, LineChart, Line, AreaChart, Area
} from 'recharts';
import { analyticsService } from '../services/services';
import { formatCurrency, getCategoryColor } from '../utils/helpers';
import toast from 'react-hot-toast';
import { TrendingUp, TrendingDown, DollarSign, Activity, HandCoins, Landmark } from 'lucide-react';

const PERIODS = [
  { label: 'Today', value: 'today' },
  { label: 'This Week', value: 'this_week' },
  { label: 'This Month', value: 'this_month' },
  { label: 'Last Month', value: 'last_month' },
  { label: '3 Months', value: 'last_3_months' },
  { label: '6 Months', value: 'last_6_months' },
  { label: 'This Year', value: 'this_year' },
  { label: 'Custom', value: 'custom' },
];

const AnalyticsPage = () => {
  const outlet = useOutletContext() || {};
  const [period, setPeriod] = useState('this_month');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [summary, setSummary] = useState(null);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [incomeCategories, setIncomeCategories] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [trend, setTrend] = useState([]);
  const [dailyPattern, setDailyPattern] = useState([]);
  const [peopleStats, setPeopleStats] = useState({ receivables: [], payables: [] });
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (period === 'custom' && (!customStart || !customEnd)) return;
    setLoading(true);
    try {
      const params =
        period === 'custom'
          ? { period, startDate: customStart, endDate: customEnd }
          : { period };

      const [sumRes, expCatRes, incCatRes, monRes, trendRes, pplRes] = await Promise.all([
        analyticsService.getSummary(params),
        analyticsService.getCategories({ ...params, type: 'expense' }),
        analyticsService.getCategories({ ...params, type: 'income' }),
        analyticsService.getMonthly(),
        analyticsService.getTrend({ days: 30 }),
        analyticsService.getPeople(),
      ]);

      setSummary(sumRes.data.data);
      setExpenseCategories(expCatRes.data.data || []);
      setIncomeCategories(incCatRes.data.data || []);
      setMonthly(monRes.data.data || []);
      setTrend(trendRes.data.data || []);
      setDailyPattern(trendRes.data.dailyPattern || []);
      setPeopleStats(pplRes.data.data || { receivables: [], payables: [] });
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    fetchData();
  }, [fetchData, outlet.refreshTick]);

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
    <div className="animate-fade-in">
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>Financial Analytics</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Spending, income, savings, and lending insights
          </p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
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

      {period === 'custom' && (
        <div className="card" style={{ marginBottom: 18, padding: '12px 16px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <input type="date" className="form-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} style={{ width: 160 }} />
          <input type="date" className="form-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} style={{ width: 160 }} />
        </div>
      )}

      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14, marginBottom: 20 }}>
        {[
          { label: 'Total Income', value: formatCurrency(summary?.totalIncome), icon: TrendingUp, color: '#10b981', bg: 'rgba(16,185,129,0.1)' },
          { label: 'Total Expenses', value: formatCurrency(summary?.totalExpenses), icon: TrendingDown, color: '#ef4444', bg: 'rgba(239,68,68,0.1)' },
          { label: 'Period Savings', value: formatCurrency(summary?.savings), icon: DollarSign, color: '#4f46e5', bg: 'rgba(79,70,229,0.1)' },
          { label: 'Avg Daily Spend', value: formatCurrency(summary?.avgDailySpending), icon: Activity, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
          { label: 'To Collect', value: formatCurrency(summary?.outstandingToCollect), icon: HandCoins, color: '#0284c7', bg: 'rgba(2,132,199,0.1)' },
          { label: 'To Return', value: formatCurrency(summary?.outstandingToReturn), icon: Landmark, color: '#d97706', bg: 'rgba(217,119,6,0.1)' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} style={{ background: bg, border: `1px solid ${color}25`, borderRadius: 14, padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Icon size={15} color={color} />
              <span style={{ fontSize: 12, color, fontWeight: 600 }}>{label}</span>
            </div>
            {loading ? <div style={{ height: 22, width: '70%' }} className="skeleton" /> : <p style={{ fontSize: 19, fontWeight: 800, color }}>{value}</p>}
          </div>
        ))}
      </div>

      {/* Row 1: Monthly Income vs Expense + Savings Trends */}
      <div className="responsive-2col" style={{ marginBottom: 20 }}>
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Monthly Income vs Expenses</h3>
          {loading ? (
            <div style={{ height: 240 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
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
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Monthly Savings &amp; Spending Trends</h3>
          {loading ? (
            <div style={{ height: 240 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={monthly}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="savings" name="Net Savings" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line type="monotone" dataKey="expense" name="Spending" stroke="#ef4444" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Row 2: Category-wise Spending + Income Distribution */}
      <div className="responsive-2col" style={{ marginBottom: 20 }}>
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Category-wise Spending</h3>
          {loading ? (
            <div style={{ height: 240 }} className="skeleton" />
          ) : expenseCategories.length === 0 ? (
            <div className="empty-state" style={{ padding: 40 }}>
              <p style={{ color: 'var(--text-muted)' }}>No expense data in period</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={expenseCategories} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="total" nameKey="category">
                  {expenseCategories.map((entry) => (
                    <Cell key={entry.category} fill={getCategoryColor(entry.category)} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Income Distribution</h3>
          {loading ? (
            <div style={{ height: 240 }} className="skeleton" />
          ) : incomeCategories.length === 0 ? (
            <div className="empty-state" style={{ padding: 40 }}>
              <p style={{ color: 'var(--text-muted)' }}>No income data in period</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={incomeCategories} cx="50%" cy="50%" innerRadius={55} outerRadius={90} paddingAngle={3} dataKey="total" nameKey="category">
                  {incomeCategories.map((entry) => (
                    <Cell key={entry.category} fill={getCategoryColor(entry.category)} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Row 3: Daily Spending Patterns (30 Days + Day of Week) */}
      <div className="responsive-2col" style={{ marginBottom: 20 }}>
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>30-Day Spending Trend</h3>
          {loading ? (
            <div style={{ height: 210 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={trend}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} interval={4} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="amount" name="Expenses" stroke="#4f46e5" strokeWidth={2} fill="url(#areaGrad)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Daily Spending Pattern (By Weekday)</h3>
          {loading ? (
            <div style={{ height: 210 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={210}>
              <BarChart data={dailyPattern} barSize={18}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="average" name="Avg Daily Spend" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Row 4: Lending & Repayment Trends + Outstanding Receivables & Payables */}
      <div className="responsive-2col">
        <div className="chart-container">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Lending &amp; Repayment Trends (6 Months)</h3>
          {loading ? (
            <div style={{ height: 220 }} className="skeleton" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthly.slice(-6)} barSize={10}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="lent" name="Given" fill="#0284c7" radius={[4, 4, 0, 0]} />
                <Bar dataKey="receivedBack" name="Received Back" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="borrowed" name="Borrowed" fill="#d97706" radius={[4, 4, 0, 0]} />
                <Bar dataKey="repaid" name="Repaid" fill="#7c3aed" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Outstanding Receivables &amp; Payables</h3>
          <div style={{ display: 'grid', gap: 14 }}>
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#0284c7', marginBottom: 6 }}>MONEY OTHERS OWE ME</p>
              {peopleStats.receivables.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No pending receivables</p>
              ) : (
                peopleStats.receivables.slice(0, 5).map((r) => (
                  <div key={r.personId} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                    <span>{r.name}</span>
                    <strong style={{ color: '#0284c7' }}>{formatCurrency(r.amount)}</strong>
                  </div>
                ))
              )}
            </div>
            <div>
              <p style={{ fontSize: 12, fontWeight: 700, color: '#d97706', marginBottom: 6 }}>MONEY I OWE OTHERS</p>
              {peopleStats.payables.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>No pending payables</p>
              ) : (
                peopleStats.payables.slice(0, 5).map((p) => (
                  <div key={p.personId} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                    <span>{p.name}</span>
                    <strong style={{ color: '#d97706' }}>{formatCurrency(p.amount)}</strong>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsPage;
