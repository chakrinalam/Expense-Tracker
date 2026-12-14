/**
 * Monetary utilities using integer minor currency units (paise = 1/100 INR)
 * to eliminate IEEE-754 floating-point precision errors.
 */

const MAX_PAISE = Number.MAX_SAFE_INTEGER;

/**
 * Convert a rupee amount (number or numeric string) into integer paise.
 * @param {number|string} rupees
 * @returns {number} integer paise
 */
const toPaise = (rupees) => {
  if (rupees === null || rupees === undefined || rupees === '') {
    throw new Error('Amount is required');
  }
  const num = typeof rupees === 'string' ? Number(rupees.trim()) : Number(rupees);
  if (!Number.isFinite(num)) {
    throw new Error('Amount must be a finite number');
  }
  const paise = Math.round((num + Number.EPSILON) * 100);
  if (!Number.isSafeInteger(paise) || paise < 0 || paise > MAX_PAISE) {
    throw new Error('Amount is out of valid range');
  }
  return paise;
};

/**
 * Convert integer paise to rupees with up to 2 decimal places.
 * @param {number} paise
 * @returns {number}
 */
const fromPaise = (paise) => {
  if (paise === null || paise === undefined || Number.isNaN(Number(paise))) return 0;
  return Number((Math.round(Number(paise)) / 100).toFixed(2));
};

/**
 * Read paise from a document or aggregate row that may carry either `amountPaise` or legacy `amount`.
 * @param {object} doc
 * @returns {number}
 */
const readDocPaise = (doc) => {
  if (!doc) return 0;
  if (typeof doc.amountPaise === 'number' && Number.isFinite(doc.amountPaise)) {
    return Math.round(doc.amountPaise);
  }
  if (typeof doc.amount === 'number' && Number.isFinite(doc.amount)) {
    return Math.round((doc.amount + Number.EPSILON) * 100);
  }
  return 0;
};

/**
 * Format paise as an INR string with Indian numbering system (en-IN).
 * @param {number} paise
 * @returns {string}
 */
const formatINRFromPaise = (paise) => {
  const rupees = fromPaise(paise);
  const hasDecimals = Math.abs(Math.round(paise) % 100) !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
};

module.exports = {
  toPaise,
  fromPaise,
  readDocPaise,
  formatINRFromPaise,
};
