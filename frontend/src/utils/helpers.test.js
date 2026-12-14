import { describe, it, expect } from 'vitest';
import { formatCurrency, formatPdfINR, getProgressColor } from './helpers';

describe('frontend formatting helpers', () => {
  it('formats INR with Indian numbering commas and compact suffixes', () => {
    expect(formatCurrency(123456)).toBe('₹1,23,456');
    expect(formatCurrency(1500.5)).toBe('₹1,500.50');
    expect(formatCurrency(250000, true)).toBe('₹2.5L');
    expect(formatCurrency(4500, true)).toBe('₹4.5K');
    expect(formatCurrency(null)).toBe('₹0');
  });

  it('formats PDF INR strings safely without ₹ glyph dependency', () => {
    expect(formatPdfINR(125000)).toBe('Rs. 1,25,000');
  });

  it('returns proper budget alert colors at 80% and 100% thresholds', () => {
    expect(getProgressColor(50)).toBe('#10b981');
    expect(getProgressColor(80)).toBe('#f59e0b');
    expect(getProgressColor(100)).toBe('#ef4444');
  });
});
