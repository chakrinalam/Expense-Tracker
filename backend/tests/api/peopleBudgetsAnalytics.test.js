const request = require('supertest');
const app = require('../../src/app');
const { processDueRecurringTransactions } = require('../../src/services/recurringService');
const { connectTestDb, clearTestDb, disconnectTestDb } = require('./helpers/testDb');

describe('People Lending/Borrowing, Budgets, Accounting & Recurring API (Supertest)', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  const createAuthedUser = async (email = 'user@example.com') => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test User',
      email,
      password: 'Password@123',
    });
    return res.body.token;
  };

  it('handles People lending, partial repayments (Rahul 2000 -> 700 -> 1300), overpayment guard, borrowing, and audit trail', async () => {
    const token = await createAuthedUser();
    const otherToken = await createAuthedUser('other@example.com');

    // Create Rahul & give ₹2,000
    const lendRes = await request(app)
      .post('/api/people/lending')
      .set('Authorization', `Bearer ${token}`)
      .send({
        personName: 'Rahul',
        amount: 2000,
        date: '2026-12-10',
        paymentMethod: 'UPI',
        purpose: 'Trip expenses',
      });
    expect(lendRes.status).toBe(201);
    const rahulId = lendRes.body.person._id;
    expect(lendRes.body.ledger.totalGiven).toBe(2000);
    expect(lendRes.body.ledger.outstandingReceivable).toBe(2000);

    // Partial repayment ₹700
    const repayRes = await request(app)
      .post('/api/people/repayments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        personId: rahulId,
        direction: 'receivable',
        amount: 700,
        date: '2026-12-12',
        paymentMethod: 'UPI',
        notes: 'Partial GPay',
      });
    expect(repayRes.status).toBe(201);
    expect(repayRes.body.ledger.totalGiven).toBe(2000);
    expect(repayRes.body.ledger.totalReceivedBack).toBe(700);
    expect(repayRes.body.ledger.outstandingReceivable).toBe(1300);

    // Reject overpayment ₹1,500 (> ₹1,300) when allowAdvance is false
    const overRes = await request(app)
      .post('/api/people/repayments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        personId: rahulId,
        direction: 'receivable',
        amount: 1500,
        date: '2026-12-13',
      });
    expect(overRes.status).toBe(400);

    // Borrow ₹1,000 from Amit & repay ₹400
    const borrowRes = await request(app)
      .post('/api/people/borrowing')
      .set('Authorization', `Bearer ${token}`)
      .send({
        personName: 'Amit',
        amount: 1000,
        date: '2026-12-11',
        purpose: 'Book purchase',
      });
    expect(borrowRes.status).toBe(201);
    const amitId = borrowRes.body.person._id;

    const repayBorrowRes = await request(app)
      .post('/api/people/repayments')
      .set('Authorization', `Bearer ${token}`)
      .send({
        personId: amitId,
        direction: 'payable',
        amount: 400,
        date: '2026-12-12',
      });
    expect(repayBorrowRes.status).toBe(201);
    expect(repayBorrowRes.body.ledger.outstandingPayable).toBe(600);

    // Check user isolation on Rahul
    const unauthorizedDetail = await request(app)
      .get(`/api/people/${rahulId}`)
      .set('Authorization', `Bearer ${otherToken}`);
    expect(unauthorizedDetail.status).toBe(404);

    // Verify audit trail exists for Rahul
    const detail = await request(app)
      .get(`/api/people/${rahulId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(detail.status).toBe(200);
    expect(detail.body.data.auditLogs.length).toBeGreaterThanOrEqual(2);
  });

  it('maintains strict accounting separation between personal spending, lending, and borrowing', async () => {
    const token = await createAuthedUser();
    const today = new Date().toISOString().slice(0, 10);

    // Income ₹10,000, Expense ₹3,000
    await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`).send({
      type: 'income', amount: 10000, category: 'Salary', description: 'Pay', date: today,
    });
    await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`).send({
      type: 'expense', amount: 3000, category: 'Food', description: 'Groceries', date: today,
    });

    // Give ₹2,000, receive ₹700 back
    const lend = await request(app).post('/api/people/lending').set('Authorization', `Bearer ${token}`).send({
      personName: 'Rahul', amount: 2000, date: today, purpose: 'Loan',
    });
    await request(app).post('/api/people/repayments').set('Authorization', `Bearer ${token}`).send({
      personId: lend.body.person._id, direction: 'receivable', amount: 700, date: today,
    });

    // Borrow ₹1,000, repay ₹400
    const borrow = await request(app).post('/api/people/borrowing').set('Authorization', `Bearer ${token}`).send({
      personName: 'Amit', amount: 1000, date: today, purpose: 'Emergency',
    });
    await request(app).post('/api/people/repayments').set('Authorization', `Bearer ${token}`).send({
      personId: borrow.body.person._id, direction: 'payable', amount: 400, date: today,
    });

    const summary = await request(app)
      .get('/api/analytics/summary?period=this_month')
      .set('Authorization', `Bearer ${token}`);
    expect(summary.status).toBe(200);
    const d = summary.body.data;

    // Lending is NOT expense; Borrowing is NOT income
    expect(d.totalIncome).toBe(10000);
    expect(d.totalExpenses).toBe(3000);
    expect(d.savings).toBe(7000);
    expect(d.moneyGiven).toBe(2000);
    expect(d.moneyReceivedBack).toBe(700);
    expect(d.outstandingToCollect).toBe(1300);
    expect(d.outstandingToReturn).toBe(600);
    // Available balance: 10000 - 3000 - 1300 + 600 = 6300
    expect(d.availableBalance).toBe(6300);
  });

  it('tracks overall & category budgets with 80% warning and 100% exceeded status', async () => {
    const token = await createAuthedUser();
    const now = new Date();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();
    const today = now.toISOString().slice(0, 10);

    await request(app).post('/api/budgets').set('Authorization', `Bearer ${token}`).send({
      category: 'Overall', isOverall: true, amount: 5000, month, year,
    });
    await request(app).post('/api/budgets').set('Authorization', `Bearer ${token}`).send({
      category: 'Food', amount: 1000, month, year,
    });

    // Spend ₹850 on Food (85% of Food) & ₹4,200 on Rent (total 5,050 = 101% of Overall)
    await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`).send({
      type: 'expense', amount: 850, category: 'Food', description: 'Dinner', date: today,
    });
    await request(app).post('/api/transactions').set('Authorization', `Bearer ${token}`).send({
      type: 'expense', amount: 4200, category: 'Accommodation', description: 'Room', date: today,
    });

    const res = await request(app)
      .get(`/api/budgets?month=${month}&year=${year}`)
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    const overall = res.body.data.find((b) => b.isOverall);
    const food = res.body.data.find((b) => b.category === 'Food');

    expect(overall.percentage).toBe(101);
    expect(overall.alertLevel).toBe('exceeded');
    expect(food.percentage).toBe(85);
    expect(food.alertLevel).toBe('warning');
  });

  it('prevents duplicate recurring transaction generation across repeated runs', async () => {
    const token = await createAuthedUser();
    const today = new Date().toISOString().slice(0, 10);

    const rec = await request(app)
      .post('/api/recurring')
      .set('Authorization', `Bearer ${token}`)
      .send({
        type: 'expense',
        amount: 999,
        category: 'Subscriptions',
        description: 'Fiber Internet',
        frequency: 'monthly',
        startDate: today,
      });
    expect(rec.status).toBe(201);

    // Run scheduler twice explicitly
    const run2 = await processDueRecurringTransactions();
    expect(run2.generatedCount).toBe(0);

    const txList = await request(app)
      .get('/api/transactions')
      .set('Authorization', `Bearer ${token}`);
    expect(txList.body.data.filter((t) => t.description === 'Fiber Internet')).toHaveLength(1);
  });
});
