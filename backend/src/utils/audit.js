const AuditLog = require('../models/AuditLog');

const recordAudit = async ({
  userId,
  entityType,
  entityId,
  personId = null,
  action,
  summary,
  before = null,
  after = null,
}) => {
  try {
    await AuditLog.create({
      userId,
      entityType,
      entityId,
      personId,
      action,
      summary: String(summary).slice(0, 300),
      before,
      after,
    });
  } catch (err) {
    // Audit logging should not break primary operation, but log in non-test environments
    if (process.env.NODE_ENV !== 'test') {
      console.error('AuditLog write warning:', err.message);
    }
  }
};

module.exports = { recordAudit };
