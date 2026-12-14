import { useState, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { reportsService } from '../services/services';
import { formatCurrency, formatPdfINR } from '../utils/helpers';
import toast from 'react-hot-toast';
import { Download, FileText, FileSpreadsheet } from 'lucide-react';

const PERIODS = [
  { label: 'This Month', value: 'this_month' },
  { label: 'Last Month', value: 'last_month' },
  { label: 'Last 3 Months', value: 'last_3_months' },
  { label: 'This Year', value: 'this_year' },
  { label: 'All Time', value: 'all' },
  { label: 'Custom', value: 'custom' },
];

const REPORT_TYPES = [
  { label: 'Complete Financial Report', value: 'all' },
  { label: 'Category-Wise Expenses', value: 'expense' },
  { label: 'Income Report', value: 'income' },
  { label: 'Lending & Borrowing', value: 'lending' },
  { label: 'Outstanding Balances', value: 'outstanding' },
];

const ReportsPage = () => {
  const [period, setPeriod] = useState('this_month');
  const [reportType, setReportType] = useState('all');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchReport = useCallback(async () => {
    if (period === 'custom' && (!customStart || !customEnd)) return;
    setLoading(true);
    try {
      const params =
        period === 'custom'
          ? { period, startDate: customStart, endDate: customEnd }
          : { period };
      const { data } = await reportsService.getSummary(params);
      setReport(data.data);
    } catch {
      toast.error('Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [period, customStart, customEnd]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleCsvExport = async () => {
    try {
      const params = {
        reportType,
        period,
        ...(period === 'custom' && { startDate: customStart, endDate: customEnd }),
      };
      const response = await reportsService.exportCsv(params);
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ExpenseFlow-${reportType}-${period}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('CSV report downloaded!');
    } catch {
      toast.error('Failed to export CSV');
    }
  };

  const handlePdfExport = () => {
    if (!report) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('ExpenseFlow Financial Report', 14, 18);
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.text(
      `Period: ${period.replace(/_/g, ' ').toUpperCase()} | Generated: ${new Date().toLocaleDateString('en-IN')}`,
      14,
      25
    );

    const ps = report.personalSummary || {};
    const lb = report.lendingBorrowingSummary || {};

    autoTable(doc, {
      startY: 32,
      head: [['Financial Metric', 'Amount (INR)']],
      body: [
        ['Total Income', formatPdfINR(ps.totalIncome)],
        ['Total Expenses', formatPdfINR(ps.totalExpenses)],
        ['Net Savings', formatPdfINR(ps.netSavings)],
        ['Money Given (Period)', formatPdfINR(lb.periodLent)],
        ['Received Back (Period)', formatPdfINR(lb.periodReceivedBack)],
        ['Outstanding Receivables (All-Time)', formatPdfINR(lb.outstandingReceivable)],
        ['Outstanding Payables (All-Time)', formatPdfINR(lb.outstandingPayable)],
      ],
      theme: 'striped',
      headStyles: { fillColor: [79, 70, 229] },
    });

    if (report.expenseCategories?.length && (reportType === 'all' || reportType === 'expense')) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Expense Category', 'Total (INR)', 'Share %']],
        body: report.expenseCategories.map((c) => [c.category, formatPdfINR(c.total), `${c.percentage}%`]),
        headStyles: { fillColor: [239, 68, 68] },
      });
    }

    if (report.incomeCategories?.length && (reportType === 'all' || reportType === 'income')) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Income Category', 'Total (INR)', 'Share %']],
        body: report.incomeCategories.map((c) => [c.category, formatPdfINR(c.total), `${c.percentage}%`]),
        headStyles: { fillColor: [16, 185, 129] },
      });
    }

    if (report.personBalances?.length && (reportType === 'all' || reportType === 'lending' || reportType === 'outstanding')) {
      autoTable(doc, {
        startY: doc.lastAutoTable.finalY + 10,
        head: [['Person', 'Given', 'Received', 'Receivable', 'Borrowed', 'Repaid', 'Payable']],
        body: report.personBalances.map((p) => [
          p.name,
          formatPdfINR(p.totalGiven),
          formatPdfINR(p.totalReceivedBack),
          formatPdfINR(p.outstandingReceivable),
          formatPdfINR(p.totalBorrowed),
          formatPdfINR(p.totalRepaid),
          formatPdfINR(p.outstandingPayable),
        ]),
        headStyles: { fillColor: [2, 132, 199] },
      });
    }

    doc.save(`ExpenseFlow-${reportType}-${period}.pdf`);
    toast.success('PDF report downloaded!');
  };

  const StatRow = ({ label, value, color }) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
      <strong style={{ fontSize: 14, color: color || 'var(--text-primary)' }}>{value}</strong>
    </div>
  );

  return (
    <div className="animate-fade-in">
      <div style={{ marginBottom: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: 22, fontWeight: 800 }}>Financial Reports &amp; Exports</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>
            Download INR-formatted CSV &amp; PDF reports for income, expenses, and lending balances
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-secondary" onClick={handleCsvExport} disabled={loading} id="export-csv-btn">
            <FileSpreadsheet size={16} /> Export CSV
          </button>
          <button className="btn btn-primary" onClick={handlePdfExport} disabled={loading || !report} id="export-pdf-btn">
            <Download size={16} /> Export PDF
          </button>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="card" style={{ marginBottom: 20, padding: '16px 18px' }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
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

          <select
            className="form-input"
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
            style={{ width: 240 }}
          >
            {REPORT_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>{rt.label}</option>
            ))}
          </select>
        </div>

        {period === 'custom' && (
          <div style={{ display: 'flex', gap: 12, marginTop: 12, flexWrap: 'wrap' }}>
            <input type="date" className="form-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} style={{ width: 160 }} />
            <input type="date" className="form-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} style={{ width: 160 }} />
          </div>
        )}
      </div>

      {loading ? (
        <div className="responsive-2col">
          {Array(4).fill(0).map((_, i) => <div key={i} style={{ height: 200 }} className="skeleton" />)}
        </div>
      ) : report && (
        <div className="responsive-2col">
          {/* Personal Finance Summary */}
          <div className="card">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <FileText size={18} color="#4f46e5" />
              <h3 style={{ fontSize: 15, fontWeight: 700 }}>Personal Income &amp; Expense Summary</h3>
            </div>
            <StatRow label="Total Income" value={formatCurrency(report.personalSummary.totalIncome)} color="#10b981" />
            <StatRow label="Total Expenses" value={formatCurrency(report.personalSummary.totalExpenses)} color="#ef4444" />
            <StatRow
              label="Net Personal Savings"
              value={formatCurrency(report.personalSummary.netSavings)}
              color={report.personalSummary.netSavings >= 0 ? '#10b981' : '#ef4444'}
            />
            <StatRow label="Income Entries" value={report.personalSummary.incomeCount} />
            <StatRow label="Expense Entries" value={report.personalSummary.expenseCount} />
          </div>

          {/* Lending & Borrowing Summary */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Lending &amp; Borrowing Summary</h3>
            <StatRow label="Money Given (Period)" value={formatCurrency(report.lendingBorrowingSummary.periodLent)} color="#0284c7" />
            <StatRow label="Received Back (Period)" value={formatCurrency(report.lendingBorrowingSummary.periodReceivedBack)} color="#10b981" />
            <StatRow label="Borrowed (Period)" value={formatCurrency(report.lendingBorrowingSummary.periodBorrowed)} color="#d97706" />
            <StatRow label="Repaid (Period)" value={formatCurrency(report.lendingBorrowingSummary.periodRepaid)} />
            <StatRow label="Outstanding Receivables (All-Time)" value={formatCurrency(report.lendingBorrowingSummary.outstandingReceivable)} color="#0284c7" />
            <StatRow label="Outstanding Payables (All-Time)" value={formatCurrency(report.lendingBorrowingSummary.outstandingPayable)} color="#d97706" />
          </div>

          {/* Category Breakdown */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>
              {reportType === 'income' ? 'Income Category Breakdown' : 'Expense Category Breakdown'}
            </h3>
            {(reportType === 'income' ? report.incomeCategories : report.expenseCategories).length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No category records in this period</p>
            ) : (
              (reportType === 'income' ? report.incomeCategories : report.expenseCategories).map((c) => (
                <div key={c.category} style={{ marginBottom: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span>{c.category}</span>
                    <strong>{formatCurrency(c.total)} ({c.percentage}%)</strong>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${c.percentage}%`, background: reportType === 'income' ? '#10b981' : '#4f46e5' }} />
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Outstanding People Balances */}
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 14 }}>Outstanding Balances by Person</h3>
            {report.personBalances.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No people records yet</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {report.personBalances.map((p) => (
                  <div key={p.personId} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '8px 10px', borderRadius: 10, background: 'var(--bg-secondary)' }}>
                    <strong>{p.name}</strong>
                    <div style={{ display: 'flex', gap: 12 }}>
                      {p.outstandingReceivable !== 0 && (
                        <span style={{ color: '#0284c7', fontWeight: 700 }}>
                          Collect: {formatCurrency(p.outstandingReceivable)}
                        </span>
                      )}
                      {p.outstandingPayable !== 0 && (
                        <span style={{ color: '#d97706', fontWeight: 700 }}>
                          Return: {formatCurrency(p.outstandingPayable)}
                        </span>
                      )}
                      {p.outstandingReceivable === 0 && p.outstandingPayable === 0 && (
                        <span style={{ color: '#10b981', fontWeight: 600 }}>Settled</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default ReportsPage;
