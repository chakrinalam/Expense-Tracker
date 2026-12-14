const { fromPaise, readDocPaise } = require('./money');

/**
 * Calculate true available liquid balance without mixing lending/borrowing into income/expenses.
 * Formula:
 *   availableBalance = (income - expenses) - (lent - receivedBack) + (borrowed - repaid)
 * All inputs in integer paise.
 */
const calculateAvailableBalancePaise = ({
  incomePaise = 0,
  expensePaise = 0,
  lentPaise = 0,
  receivedBackPaise = 0,
  borrowedPaise = 0,
  repaidPaise = 0,
} = {}) => {
  const netPersonal = Math.round(incomePaise) - Math.round(expensePaise);
  const netLentOut = Math.round(lentPaise) - Math.round(receivedBackPaise);
  const netBorrowedIn = Math.round(borrowedPaise) - Math.round(repaidPaise);
  return netPersonal - netLentOut + netBorrowedIn;
};

/**
 * Compute budget metrics and alert status (80% warning, 100% exceeded).
 */
const calculateBudgetMetrics = ({ allocatedPaise = 0, spentPaise = 0 } = {}) => {
  const allocated = Math.max(0, Math.round(allocatedPaise));
  const spent = Math.max(0, Math.round(spentPaise));
  const remainingPaise = allocated - spent;
  const percentage = allocated > 0 ? Math.round((spent / allocated) * 100) : 0;

  let alertLevel = 'ok';
  if (allocated > 0 && percentage >= 100) {
    alertLevel = 'exceeded';
  } else if (allocated > 0 && percentage >= 80) {
    alertLevel = 'warning';
  }

  return {
    allocatedPaise: allocated,
    spentPaise: spent,
    remainingPaise,
    amount: fromPaise(allocated),
    spent: fromPaise(spent),
    remaining: fromPaise(remainingPaise),
    percentage,
    alertLevel,
    isWarning: alertLevel === 'warning',
    isExceeded: alertLevel === 'exceeded',
  };
};

/**
 * Compute lending & borrowing totals and outstanding balances for a person from their records.
 */
const calculatePersonLedger = ({
  lendingRecords = [],
  borrowingRecords = [],
  repayments = [],
} = {}) => {
  const totalGivenPaise = lendingRecords.reduce((sum, r) => sum + readDocPaise(r), 0);
  const totalBorrowedPaise = borrowingRecords.reduce((sum, r) => sum + readDocPaise(r), 0);

  let totalReceivedBackPaise = 0;
  let totalRepaidPaise = 0;

  for (const rep of repayments) {
    const p = readDocPaise(rep);
    if (rep.direction === 'payable') {
      totalRepaidPaise += p;
    } else {
      totalReceivedBackPaise += p;
    }
  }

  // Positive = they owe user; Negative = advance/credit balance
  const outstandingReceivablePaise = totalGivenPaise - totalReceivedBackPaise;
  // Positive = user owes them; Negative = user overpaid/advance credit
  const outstandingPayablePaise = totalBorrowedPaise - totalRepaidPaise;
  // Net position: > 0 means others owe me overall; < 0 means I owe them overall
  const netBalancePaise = outstandingReceivablePaise - outstandingPayablePaise;

  const isLendingSettled = totalGivenPaise > 0 && outstandingReceivablePaise === 0;
  const isBorrowingSettled = totalBorrowedPaise > 0 && outstandingPayablePaise === 0;
  const isFullySettled =
    outstandingReceivablePaise === 0 &&
    outstandingPayablePaise === 0 &&
    (totalGivenPaise > 0 || totalBorrowedPaise > 0);

  return {
    totalGivenPaise,
    totalReceivedBackPaise,
    outstandingReceivablePaise,
    totalBorrowedPaise,
    totalRepaidPaise,
    outstandingPayablePaise,
    netBalancePaise,
    totalGiven: fromPaise(totalGivenPaise),
    totalReceivedBack: fromPaise(totalReceivedBackPaise),
    outstandingReceivable: fromPaise(outstandingReceivablePaise),
    totalBorrowed: fromPaise(totalBorrowedPaise),
    totalRepaid: fromPaise(totalRepaidPaise),
    outstandingPayable: fromPaise(outstandingPayablePaise),
    netBalance: fromPaise(netBalancePaise),
    isLendingSettled,
    isBorrowingSettled,
    isFullySettled,
  };
};

/**
 * Validate whether a repayment amount is allowed against current outstanding balance.
 */
const validateRepaymentAmount = ({
  repaymentPaise,
  currentOutstandingPaise,
  allowAdvance = false,
}) => {
  if (!Number.isInteger(repaymentPaise) || repaymentPaise <= 0) {
    return { valid: false, message: 'Repayment amount must be greater than zero' };
  }
  if (!allowAdvance) {
    if (currentOutstandingPaise <= 0) {
      return {
        valid: false,
        message: 'No pending outstanding balance to repay. Enable advance repayment if recording credit.',
      };
    }
    if (repaymentPaise > currentOutstandingPaise) {
      return {
        valid: false,
        message: `Repayment (₹${fromPaise(repaymentPaise)}) exceeds outstanding balance (₹${fromPaise(currentOutstandingPaise)}). Enable advance repayment to record an overpayment.`,
      };
    }
  }
  return { valid: true };
};

/**
 * Advance a date by one recurring interval, clamping month-end dates (e.g., Jan 31 -> Feb 28/29).
 */
const computeNextRunDate = (dateInput, frequency) => {
  const base = new Date(dateInput);
  if (Number.isNaN(base.getTime())) {
    throw new Error('Invalid date for recurring schedule');
  }

  const year = base.getUTCFullYear();
  const month = base.getUTCMonth();
  const day = base.getUTCDate();
  const hours = base.getUTCHours();
  const minutes = base.getUTCMinutes();
  const seconds = base.getUTCSeconds();

  let next;
  switch (frequency) {
    case 'daily':
      next = new Date(Date.UTC(year, month, day + 1, hours, minutes, seconds));
      break;
    case 'weekly':
      next = new Date(Date.UTC(year, month, day + 7, hours, minutes, seconds));
      break;
    case 'monthly': {
      const targetMonth = month + 1;
      const daysInTargetMonth = new Date(Date.UTC(year, targetMonth + 1, 0)).getUTCDate();
      const clampedDay = Math.min(day, daysInTargetMonth);
      next = new Date(Date.UTC(year, targetMonth, clampedDay, hours, minutes, seconds));
      break;
    }
    case 'yearly': {
      const targetYear = year + 1;
      const daysInTargetMonth = new Date(Date.UTC(targetYear, month + 1, 0)).getUTCDate();
      const clampedDay = Math.min(day, daysInTargetMonth);
      next = new Date(Date.UTC(targetYear, month, clampedDay, hours, minutes, seconds));
      break;
    }
    default:
      throw new Error(`Unsupported recurring frequency: ${frequency}`);
  }
  return next;
};

/**
 * Format a deterministic period key for recurring idempotency (YYYY-MM-DD in UTC).
 */
const toPeriodKey = (dateInput) => {
  const d = new Date(dateInput);
  return d.toISOString().slice(0, 10);
};

/**
 * Parse a date range from preset period or custom startDate/endDate.
 */
const getPeriodRange = (period = 'this_month', customStart = null, customEnd = null, nowInput = new Date()) => {
  const now = new Date(nowInput);
  let startDate = null;
  let endDate = null;

  switch (period) {
    case 'today': {
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      break;
    }
    case 'this_week': {
      const dayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon...
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffToMonday, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      break;
    }
    case 'this_month': {
      startDate = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    }
    case 'last_month': {
      startDate = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      break;
    }
    case 'last_3_months': {
      startDate = new Date(now.getFullYear(), now.getMonth() - 2, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    }
    case 'last_6_months': {
      startDate = new Date(now.getFullYear(), now.getMonth() - 5, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      break;
    }
    case 'this_year': {
      startDate = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      endDate = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);
      break;
    }
    case 'custom': {
      if (customStart) {
        startDate = new Date(customStart);
        startDate.setHours(0, 0, 0, 0);
      }
      if (customEnd) {
        endDate = new Date(customEnd);
        endDate.setHours(23, 59, 59, 999);
      }
      break;
    }
    case 'all':
    default:
      break;
  }

  return { startDate, endDate };
};

module.exports = {
  calculateAvailableBalancePaise,
  calculateBudgetMetrics,
  calculatePersonLedger,
  validateRepaymentAmount,
  computeNextRunDate,
  toPeriodKey,
  getPeriodRange,
};
