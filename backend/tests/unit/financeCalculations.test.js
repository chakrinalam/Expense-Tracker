const {
  calculateAvailableBalancePaise,
  calculateBudgetMetrics,
  calculatePersonLedger,
  validateRepaymentAmount,
  computeNextRunDate,
  toPeriodKey,
} = require('../../src/utils/financeCalculations');

describe('financeCalculations', () => {
  it('computes available balance accurately without double counting lending/borrowing', () => {
    // Income: ₹10,000, Expense: ₹3,000, Lent: ₹2,000, Received Back: ₹700, Borrowed: ₹1,000, Repaid: ₹400
    // Net Personal = +7,000; Net Lent Out = +1,300; Net Borrowed In = +600
    // Available Balance = 7,000 - 1,300 + 600 = ₹6,300 (630000 paise)
    const bal = calculateAvailableBalancePaise({
      incomePaise: 1000000,
      expensePaise: 300000,
      lentPaise: 200000,
      receivedBackPaise: 70000,
      borrowedPaise: 100000,
      repaidPaise: 40000,
    });
    expect(bal).toBe(630000);
  });

  it('computes budget utilisation and 80% / 100% alert thresholds', () => {
    const ok = calculateBudgetMetrics({ allocatedPaise: 100000, spentPaise: 79000 });
    expect(ok.percentage).toBe(79);
    expect(ok.alertLevel).toBe('ok');

    const warn = calculateBudgetMetrics({ allocatedPaise: 100000, spentPaise: 80000 });
    expect(warn.percentage).toBe(80);
    expect(warn.alertLevel).toBe('warning');
    expect(warn.isWarning).toBe(true);

    const exceeded = calculateBudgetMetrics({ allocatedPaise: 100000, spentPaise: 105000 });
    expect(exceeded.percentage).toBe(105);
    expect(exceeded.alertLevel).toBe('exceeded');
    expect(exceeded.isExceeded).toBe(true);
    expect(exceeded.remaining).toBe(-50);
  });

  it('tracks Rahul partial repayment example accurately (2000 - 700 = 1300)', () => {
    const ledger = calculatePersonLedger({
      lendingRecords: [{ amountPaise: 120000 }, { amountPaise: 80000 }],
      borrowingRecords: [{ amountPaise: 50000 }],
      repayments: [
        { direction: 'receivable', amountPaise: 70000 },
        { direction: 'payable', amountPaise: 50000 },
      ],
    });

    expect(ledger.totalGiven).toBe(2000);
    expect(ledger.totalReceivedBack).toBe(700);
    expect(ledger.outstandingReceivable).toBe(1300);
    expect(ledger.totalBorrowed).toBe(500);
    expect(ledger.totalRepaid).toBe(500);
    expect(ledger.outstandingPayable).toBe(0);
    expect(ledger.isBorrowingSettled).toBe(true);
    expect(ledger.isLendingSettled).toBe(false);
    expect(ledger.isFullySettled).toBe(false);
  });

  it('enforces repayment bounds unless allowAdvance is explicitly enabled', () => {
    expect(
      validateRepaymentAmount({
        repaymentPaise: 70000,
        currentOutstandingPaise: 130000,
        allowAdvance: false,
      }).valid
    ).toBe(true);

    expect(
      validateRepaymentAmount({
        repaymentPaise: 130000,
        currentOutstandingPaise: 130000,
        allowAdvance: false,
      }).valid
    ).toBe(true);

    const over = validateRepaymentAmount({
      repaymentPaise: 140000,
      currentOutstandingPaise: 130000,
      allowAdvance: false,
    });
    expect(over.valid).toBe(false);

    const advanceAllowed = validateRepaymentAmount({
      repaymentPaise: 140000,
      currentOutstandingPaise: 130000,
      allowAdvance: true,
    });
    expect(advanceAllowed.valid).toBe(true);
  });

  it('computes recurring nextRunDate with month-end clamping', () => {
    expect(toPeriodKey(computeNextRunDate('2026-01-31T00:00:00.000Z', 'monthly'))).toBe('2026-02-28');
    expect(toPeriodKey(computeNextRunDate('2024-01-31T00:00:00.000Z', 'monthly'))).toBe('2024-02-29');
    expect(toPeriodKey(computeNextRunDate('2026-03-01T00:00:00.000Z', 'weekly'))).toBe('2026-03-08');
    expect(toPeriodKey(computeNextRunDate('2026-03-01T00:00:00.000Z', 'daily'))).toBe('2026-03-02');
    expect(toPeriodKey(computeNextRunDate('2024-02-29T00:00:00.000Z', 'yearly'))).toBe('2025-02-28');
  });
});
