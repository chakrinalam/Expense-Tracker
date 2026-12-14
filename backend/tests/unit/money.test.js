const { toPaise, fromPaise, readDocPaise, formatINRFromPaise } = require('../../src/utils/money');

describe('money utilities (paise minor units)', () => {
  it('converts rupee amounts to exact integer paise without floating-point drift', () => {
    expect(toPaise(100)).toBe(10000);
    expect(toPaise(19.99)).toBe(1999);
    expect(toPaise('250.75')).toBe(25075);
    expect(toPaise(0.1 + 0.2)).toBe(30);
  });

  it('converts paise back to rupees accurately', () => {
    expect(fromPaise(10000)).toBe(100);
    expect(fromPaise(1999)).toBe(19.99);
    expect(fromPaise(0)).toBe(0);
    expect(fromPaise(null)).toBe(0);
  });

  it('reads paise from either amountPaise or legacy rupee amount', () => {
    expect(readDocPaise({ amountPaise: 50000 })).toBe(50000);
    expect(readDocPaise({ amount: 250.5 })).toBe(25050);
    expect(readDocPaise(null)).toBe(0);
  });

  it('formats Indian Rupee amounts with en-IN grouping', () => {
    expect(formatINRFromPaise(12345600)).toBe('₹1,23,456');
    expect(formatINRFromPaise(123450)).toBe('₹1,234.50');
  });

  it('rejects invalid, empty, or negative amounts', () => {
    expect(() => toPaise('')).toThrow();
    expect(() => toPaise(null)).toThrow();
    expect(() => toPaise('abc')).toThrow();
    expect(() => toPaise(-50)).toThrow();
    expect(() => toPaise(Infinity)).toThrow();
  });
});
