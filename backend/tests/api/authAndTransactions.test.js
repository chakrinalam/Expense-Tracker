const request = require('supertest');
const app = require('../../src/app');
const { connectTestDb, clearTestDb, disconnectTestDb } = require('./helpers/testDb');

describe('Auth & Transactions API (Supertest)', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  const registerUser = async (name, email, password = 'Password@123') => {
    const res = await request(app).post('/api/auth/register').send({ name, email, password });
    return res;
  };

  it('registers, logs in, checks /me, and rejects invalid auth requests', async () => {
    const reg = await registerUser('Alice', 'alice@example.com');
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeTruthy();
    expect(reg.body.user.email).toBe('alice@example.com');

    // Duplicate email rejected
    const dup = await registerUser('Alice 2', 'alice@example.com');
    expect(dup.status).toBe(400);

    // Wrong password rejected
    const badLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'WrongPassword' });
    expect(badLogin.status).toBe(401);

    // Valid login
    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'Password@123' });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();

    // Protected /me without token -> 401
    const unauth = await request(app).get('/api/auth/me');
    expect(unauth.status).toBe(401);

    // Protected /me with token -> 200
    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('alice@example.com');
  });

  it('creates, filters, edits, deletes transactions and enforces strict user isolation', async () => {
    const userA = await registerUser('User A', 'usera@example.com');
    const userB = await registerUser('User B', 'userb@example.com');
    const tokenA = userA.body.token;
    const tokenB = userB.body.token;

    // Add income
    const incRes = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'income',
        amount: 25000,
        category: 'Internship',
        source: 'Tech Corp',
        description: 'Monthly Stipend',
        paymentMethod: 'Bank transfer',
        date: '2026-12-01',
      });
    expect(incRes.status).toBe(201);
    expect(incRes.body.data.amount).toBe(25000);
    expect(incRes.body.data.amountPaise).toBe(2500000);

    // Add expense with custom category and clientMutationId
    const expRes = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 450.75,
        category: 'Coffee & Snacks',
        merchant: 'Third Wave',
        description: 'Cold brew',
        paymentMethod: 'UPI',
        date: '2026-12-05',
        clientMutationId: 'offline-sync-1',
      });
    expect(expRes.status).toBe(201);
    const expId = expRes.body.data._id;

    // Idempotent duplicate offline sync returns existing without creating second record
    const dupSync = await request(app)
      .post('/api/transactions')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({
        type: 'expense',
        amount: 450.75,
        category: 'Coffee & Snacks',
        description: 'Cold brew',
        clientMutationId: 'offline-sync-1',
      });
    expect(dupSync.status).toBe(200);
    expect(dupSync.body.deduplicated).toBe(true);

    // User B cannot view, edit, or delete User A's transaction
    const bGet = await request(app)
      .get(`/api/transactions/${expId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bGet.status).toBe(404);

    const bPut = await request(app)
      .put(`/api/transactions/${expId}`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ amount: 100 });
    expect(bPut.status).toBe(404);

    const bDel = await request(app)
      .delete(`/api/transactions/${expId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    expect(bDel.status).toBe(404);

    // User A edits and deletes own transaction
    const upd = await request(app)
      .put(`/api/transactions/${expId}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ amount: 500 });
    expect(upd.status).toBe(200);
    expect(upd.body.data.amount).toBe(500);

    const list = await request(app)
      .get('/api/transactions?search=Cold')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(list.status).toBe(200);
    expect(list.body.data).toHaveLength(1);

    const del = await request(app)
      .delete(`/api/transactions/${expId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    expect(del.status).toBe(200);
  });
});
