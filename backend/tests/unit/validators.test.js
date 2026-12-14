const {
  registerSchema,
  transactionCreateSchema,
  repaymentCreateSchema,
  recurringCreateSchema,
} = require('../../src/utils/validators');

describe('Zod request validators', () => {
  it('validates registration payloads and rejects invalid emails/short passwords', () => {
    expect(
      registerSchema.safeParse({
        name: 'Chakri',
        email: 'CHAKRI@Example.com',
        password: 'Password123',
      }).success
    ).toBe(true);

    expect(
      registerSchema.safeParse({
        name: 'A',
        email: 'not-an-email',
        password: '123',
      }).success
    ).toBe(false);
  });

  it('normalizes paymentMethod casing in transactionCreateSchema', () => {
    const res = transactionCreateSchema.safeParse({
      type: 'expense',
      amount: '450.50',
      category: 'Food',
      description: 'Dinner',
      paymentMethod: 'Debit card',
    });
    expect(res.success).toBe(true);
    expect(res.data.paymentMethod).toBe('Debit Card');
    expect(res.data.amount).toBe(450.5);
  });

  it('rejects negative or zero amounts in transactions and repayments', () => {
    expect(
      transactionCreateSchema.safeParse({
        type: 'expense',
        amount: 0,
        category: 'Food',
        description: 'Zero',
      }).success
    ).toBe(false);

    expect(
      repaymentCreateSchema.safeParse({
        personId: 'abc123',
        amount: -100,
        date: '2026-12-14',
      }).success
    ).toBe(false);
  });

  it('validates recurring frequencies', () => {
    expect(
      recurringCreateSchema.safeParse({
        type: 'expense',
        amount: 999,
        category: 'Subscriptions',
        description: 'Broadband',
        frequency: 'monthly',
        startDate: '2026-12-01',
      }).success
    ).toBe(true);

    expect(
      recurringCreateSchema.safeParse({
        type: 'expense',
        amount: 999,
        category: 'Subscriptions',
        description: 'Broadband',
        frequency: 'hourly',
        startDate: '2026-12-01',
      }).success
    ).toBe(false);
  });
});
