import { useState, useEffect } from 'react';
import { analyticsService, transactionService, budgetService } from '../services/services';
import { formatCurrency, getMonthName, getCurrentMonthYear } from '../utils/helpers';
import toast from 'react-hot-toast';
import { Download, FileText, Calendar } from 'lucide-react';

const ReportsPage = () => {
  const { month, year } = getCurrentMonthYear();
  const [summary, setSummary] = useState(null);
  const [categories, setCategories] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [txStats, setTxStats] = useState({ total: 0, income: 0, expense: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [sumRes, catRes, budgRes, allTxRes, incRes, expRes] = await Promise.all([
          analyticsService.getSummary({ period: 'this_month' }),
          analyticsService.getCategories({ period: 'this_month' }),
          budgetService.getAll({ month, year }),
          transactionService.getAll({ limit: 1 }),
          transactionService.getAll({ type: 'income', limit: 1 }),
          transactionService.getAll({ type: 'expense', limit: 1 }),
        ]);
        setSummary(sumRes.data.data);
        setCategories(catRes.data.data);
        setBudgets(budgRes.data.data);
        setTxStats({
          total: allTxRes.data.pagination.total,
          income: incRes.data.pagination.total,
          expense: expRes.data.pagination.total,
        });
      } catch {
        toast.error('Failed to load report data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleDownload = () => {
    const lines = [
      `ExpenseFlow - Monthly Financial Report`,
      `Period: ${getMonthName(month)} ${year}`,
      `Generated: ${new Date().toLocaleDateString('en-IN')}`,
      ``,
      `=== MONTHLY SUMMARY ===`,
      `Total Income: ${formatCurrency(summary?.totalIncome)}`,
      `Total Expenses: ${formatCurrency(summary?.totalExpenses)}`,
      `Net Savings: ${formatCurrency(summary?.savings)}`,
      `Avg Daily Spending: ${formatCurrency(summary?.avgDailySpending)}`,
      ``,
      `=== TRANSACTIONS ===`,
      `Total Transactions: ${txStats.total}`,
      `Income Transactions: ${txStats.income}`,
      `Expense Transactions: ${txStats.expense}`,
      ``,
      `=== CATEGORY BREAKDOWN ===`,
      ...categories.map((c) => `${c.category}: ${formatCurrency(c.total)} (${c.percentage}%)`),
      ``,
      `=== BUDGET OVERVIEW ===`,
      ...budgets.map((b) => `${b.category}: Spent ${formatCurrency(b.spent)} of ${formatCurrency(b.amount)} (${b.percentage}%)`),
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ExpenseFlow-Report-${getMonthName(month)}-${year}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success('Report downloaded!');
  };

  const StatRow = ({ label, value, color }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 14, color: 'var(--text-secondary)' }}>{label}</span>
      <strong style={{ fontSize: 14, color: color || 'var(--text-primary)' }}>{value}</strong>
    </div>
  );

  return (
    <div className="animate-fade-in" style={{ paddingBottom: 40 }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>Financial Reports</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            <Calendar size={14} style={{ display: 'inline', marginRight: 4 }} />
            {getMonthName(month)} {year}
          </p>
        </div>
        <button className="btn btn-primary" onClick={handleDownload} id="download-report-btn">
          <Download size={16} /> Download Report
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {Array(4).fill(0).map((_, i) => (
            <div key={i} style={{ height: 200 }} className="skeleton" />
          ))}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          {/* Monthly Summary */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={18} color="#6366f1" />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Monthly Summary</h3>
            </div>
            <StatRow label="Total Income" value={formatCurrency(summary?.totalIncome)} color="#10b981" />
            <StatRow label="Total Expenses" value={formatCurrency(summary?.totalExpenses)} color="#ef4444" />
            <StatRow label="Net Savings" value={formatCurrency(summary?.savings)} color={summary?.savings >= 0 ? '#10b981' : '#ef4444'} />
            <StatRow label="Avg Daily Spending" value={formatCurrency(summary?.avgDailySpending)} />
            <StatRow label="Savings Rate" value={summary?.totalIncome > 0 ? `${Math.round((summary.savings / summary.totalIncome) * 100)}%` : 'N/A'} color="#6366f1" />
          </div>

          {/* Transaction Summary */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FileText size={18} color="#10b981" />
              </div>
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Transaction Summary</h3>
            </div>
            <StatRow label="Total Transactions" value={txStats.total} />
            <StatRow label="Income Entries" value={txStats.income} color="#10b981" />
            <StatRow label="Expense Entries" value={txStats.expense} color="#ef4444" />
            <StatRow label="Largest Transaction" value={formatCurrency(summary?.largestTransaction?.amount)} />
            {summary?.largestTransaction && (
              <StatRow label="Largest Category" value={summary.largestTransaction.category} />
            )}
          </div>

          {/* Category Summary */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Category Summary</h3>
            {categories.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>No expense data</p>
            ) : (
              categories.map((c) => (
                <div key={c.category}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 14 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{c.category}</span>
                    <span style={{ fontWeight: 700 }}>{formatCurrency(c.total)} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({c.percentage}%)</span></span>
                  </div>
                  <div className="progress-bar" style={{ marginBottom: 10 }}>
                    <div className="progress-fill" style={{ width: `${c.percentage}%`, background: '#6366f1' }} />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Budget Usage */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 20 }}>Budget Usage</h3>
            {budgets.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: 20 }}>No budgets set</p>
            ) : (
              budgets.map((b) => (
                <div key={b._id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{b.category}</span>
                    <span style={{ color: b.percentage > 100 ? '#ef4444' : b.percentage > 80 ? '#f59e0b' : '#10b981', fontWeight: 700 }}>
                      {b.percentage}%
                    </span>
                  </div>
                  <div className="progress-bar" style={{ marginBottom: 10 }}>
                    <div className="progress-fill" style={{
                      width: `${Math.min(b.percentage, 100)}%`,
                      background: b.percentage > 100 ? '#ef4444' : b.percentage > 80 ? '#f59e0b' : '#10b981',
                    }} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
