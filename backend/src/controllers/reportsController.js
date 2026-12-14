const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');
const Person = require('../models/Person');
const LendingRecord = require('../models/LendingRecord');
const BorrowingRecord = require('../models/BorrowingRecord');
const Repayment = require('../models/Repayment');
const { fromPaise, readDocPaise, toPaise } = require('../utils/money');
const { calculateBudgetMetrics, calculatePersonLedger, getPeriodRange } = require('../utils/financeCalculations');

const csvEscape = (value) => {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

// @desc    Get comprehensive financial report JSON (personal + lending/borrowing + budgets)
// @route   GET /api/reports/summary
const getReportSummary = async (req, res, next) => {
  try {
    const { period = 'this_month', startDate: customStart, endDate: customEnd } = req.query;
    const { startDate, endDate } = getPeriodRange(period, customStart, customEnd);
    const userId = req.user._id;

    const dateMatch = {};
    if (startDate) dateMatch.$gte = startDate;
    if (endDate) dateMatch.$lte = endDate;
    const hasDateFilter = Object.keys(dateMatch).length > 0;

    const txFilter = { userId, ...(hasDateFilter && { date: dateMatch }) };
    const lendFilter = { userId, ...(hasDateFilter && { date: dateMatch }) };
    const borrowFilter = { userId, ...(hasDateFilter && { date: dateMatch }) };
    const repayFilter = { userId, ...(hasDateFilter && { date: dateMatch }) };

    const refDate = endDate || startDate || new Date();
    const targetMonth = refDate.getMonth() + 1;
    const targetYear = refDate.getFullYear();

    const [
      transactions,
      people,
      periodLendings,
      periodBorrowings,
      periodRepayments,
      allLendings,
      allBorrowings,
      allRepayments,
      budgets,
    ] = await Promise.all([
      Transaction.find(txFilter).sort({ date: -1 }),
      Person.find({ userId }).sort({ name: 1 }),
      LendingRecord.find(lendFilter).sort({ date: -1 }),
      BorrowingRecord.find(borrowFilter).sort({ date: -1 }),
      Repayment.find(repayFilter).sort({ date: -1 }),
      LendingRecord.find({ userId }),
      BorrowingRecord.find({ userId }),
      Repayment.find({ userId }),
      Budget.find({ userId, month: targetMonth, year: targetYear }),
    ]);

    let totalIncomePaise = 0;
    let totalExpensePaise = 0;
    const expenseByCategoryPaise = {};
    const incomeByCategoryPaise = {};

    for (const tx of transactions) {
      const p = readDocPaise(tx);
      if (tx.type === 'income') {
        totalIncomePaise += p;
        incomeByCategoryPaise[tx.category] = (incomeByCategoryPaise[tx.category] || 0) + p;
      } else {
        totalExpensePaise += p;
        expenseByCategoryPaise[tx.category] = (expenseByCategoryPaise[tx.category] || 0) + p;
      }
    }

    const toBreakdown = (mapPaise, grandPaise) =>
      Object.entries(mapPaise)
        .map(([category, paise]) => ({
          category,
          total: fromPaise(paise),
          percentage: grandPaise > 0 ? Math.round((paise / grandPaise) * 100) : 0,
        }))
        .sort((a, b) => b.total - a.total);

    const personBalances = people.map((p) => {
      const pid = String(p._id);
      const ledger = calculatePersonLedger({
        lendingRecords: allLendings.filter((l) => String(l.personId) === pid),
        borrowingRecords: allBorrowings.filter((b) => String(b.personId) === pid),
        repayments: allRepayments.filter((r) => String(r.personId) === pid),
      });
      return {
        personId: p._id,
        name: p.name,
        phone: p.phone,
        ...ledger,
      };
    });

    const periodLentPaise = periodLendings.reduce((s, r) => s + readDocPaise(r), 0);
    const periodBorrowedPaise = periodBorrowings.reduce((s, r) => s + readDocPaise(r), 0);
    const periodReceivedBackPaise = periodRepayments
      .filter((r) => r.direction !== 'payable')
      .reduce((s, r) => s + readDocPaise(r), 0);
    const periodRepaidPaise = periodRepayments
      .filter((r) => r.direction === 'payable')
      .reduce((s, r) => s + readDocPaise(r), 0);

    const budgetReport = budgets.map((b) => {
      const isOverall = Boolean(b.isOverall || b.category === 'Overall');
      const allocatedPaise = typeof b.amountPaise === 'number' ? b.amountPaise : toPaise(b.amount);
      const spentPaise = isOverall ? totalExpensePaise : expenseByCategoryPaise[b.category] || 0;
      return {
        _id: b._id,
        category: isOverall ? 'Overall' : b.category,
        isOverall,
        ...calculateBudgetMetrics({ allocatedPaise, spentPaise }),
      };
    });

    res.json({
      success: true,
      data: {
        period,
        startDate,
        endDate,
        personalSummary: {
          totalIncome: fromPaise(totalIncomePaise),
          totalExpenses: fromPaise(totalExpensePaise),
          netSavings: fromPaise(totalIncomePaise - totalExpensePaise),
          incomeCount: transactions.filter((t) => t.type === 'income').length,
          expenseCount: transactions.filter((t) => t.type === 'expense').length,
        },
        expenseCategories: toBreakdown(expenseByCategoryPaise, totalExpensePaise),
        incomeCategories: toBreakdown(incomeByCategoryPaise, totalIncomePaise),
        lendingBorrowingSummary: {
          periodLent: fromPaise(periodLentPaise),
          periodReceivedBack: fromPaise(periodReceivedBackPaise),
          periodBorrowed: fromPaise(periodBorrowedPaise),
          periodRepaid: fromPaise(periodRepaidPaise),
          outstandingReceivable: fromPaise(
            personBalances.reduce((s, p) => s + Math.max(0, p.outstandingReceivablePaise), 0)
          ),
          outstandingPayable: fromPaise(
            personBalances.reduce((s, p) => s + Math.max(0, p.outstandingPayablePaise), 0)
          ),
        },
        personBalances,
        budgets: budgetReport,
        transactions,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Export financial records as CSV
// @route   GET /api/reports/export/csv
const exportCsv = async (req, res, next) => {
  try {
    const {
      reportType = 'all',
      period = 'this_month',
      startDate: customStart,
      endDate: customEnd,
    } = req.query;
    const { startDate, endDate } = getPeriodRange(period, customStart, customEnd);
    const userId = req.user._id;

    const dateMatch = {};
    if (startDate) dateMatch.$gte = startDate;
    if (endDate) dateMatch.$lte = endDate;
    const hasDate = Object.keys(dateMatch).length > 0;

    const rows = [];

    if (reportType === 'outstanding' || reportType === 'lending') {
      const [people, lendings, borrowings, repayments] = await Promise.all([
        Person.find({ userId }).sort({ name: 1 }),
        LendingRecord.find({ userId }),
        BorrowingRecord.find({ userId }),
        Repayment.find({ userId }),
      ]);

      rows.push([
        'Person',
        'Phone',
        'Total Given (INR)',
        'Received Back (INR)',
        'Outstanding Receivable (INR)',
        'Total Borrowed (INR)',
        'Repaid (INR)',
        'Outstanding Payable (INR)',
        'Status',
      ]);

      for (const p of people) {
        const pid = String(p._id);
        const ledger = calculatePersonLedger({
          lendingRecords: lendings.filter((l) => String(l.personId) === pid),
          borrowingRecords: borrowings.filter((b) => String(b.personId) === pid),
          repayments: repayments.filter((r) => String(r.personId) === pid),
        });
        rows.push([
          p.name,
          p.phone || '',
          ledger.totalGiven,
          ledger.totalReceivedBack,
          ledger.outstandingReceivable,
          ledger.totalBorrowed,
          ledger.totalRepaid,
          ledger.outstandingPayable,
          ledger.isFullySettled ? 'Settled' : 'Pending',
        ]);
      }
    } else {
      const txFilter = { userId, ...(hasDate && { date: dateMatch }) };
      if (reportType === 'income') txFilter.type = 'income';
      if (reportType === 'expense') txFilter.type = 'expense';

      const txs = await Transaction.find(txFilter).sort({ date: -1 });
      rows.push([
        'Date',
        'Type',
        'Category',
        'Description',
        'Merchant / Source',
        'Payment Method',
        'Amount (INR)',
        'Notes',
      ]);

      for (const tx of txs) {
        rows.push([
          new Date(tx.date).toISOString().slice(0, 10),
          tx.type,
          tx.category,
          tx.description,
          tx.type === 'income' ? tx.source || '' : tx.merchant || '',
          tx.paymentMethod,
          fromPaise(readDocPaise(tx)),
          tx.notes || '',
        ]);
      }
    }

    const csvContent = '\uFEFF' + rows.map((row) => row.map(csvEscape).join(',')).join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="expenseflow-${reportType}-${period}.csv"`);
    res.send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = { getReportSummary, exportCsv };
