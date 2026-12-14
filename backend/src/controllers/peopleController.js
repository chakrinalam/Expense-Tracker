const Person = require('../models/Person');
const LendingRecord = require('../models/LendingRecord');
const BorrowingRecord = require('../models/BorrowingRecord');
const Repayment = require('../models/Repayment');
const AuditLog = require('../models/AuditLog');
const { toPaise, fromPaise, readDocPaise } = require('../utils/money');
const { calculatePersonLedger, validateRepaymentAmount } = require('../utils/financeCalculations');
const { recordAudit } = require('../utils/audit');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildDateFilter = (startDate, endDate) => {
  if (!startDate && !endDate) return null;
  const dateFilter = {};
  if (startDate) {
    const s = new Date(startDate);
    if (!Number.isNaN(s.getTime())) {
      s.setHours(0, 0, 0, 0);
      dateFilter.$gte = s;
    }
  }
  if (endDate) {
    const e = new Date(endDate);
    if (!Number.isNaN(e.getTime())) {
      e.setHours(23, 59, 59, 999);
      dateFilter.$lte = e;
    }
  }
  return Object.keys(dateFilter).length ? dateFilter : null;
};

const resolveOrCreatePerson = async ({ userId, personId, personName, personPhone, personEmail }) => {
  if (personId) {
    const person = await Person.findOne({ _id: personId, userId });
    return person;
  }
  if (personName) {
    const trimmed = personName.trim();
    let person = await Person.findOne({
      userId,
      name: { $regex: `^${escapeRegex(trimmed)}$`, $options: 'i' },
    });
    if (!person) {
      person = await Person.create({
        userId,
        name: trimmed,
        phone: personPhone || '',
        email: personEmail || '',
      });
      await recordAudit({
        userId,
        entityType: 'person',
        entityId: person._id,
        personId: person._id,
        action: 'create',
        summary: `Added person "${person.name}"`,
        after: { name: person.name, phone: person.phone, email: person.email },
      });
    }
    return person;
  }
  return null;
};

const getPersonRawRecords = async (userId, personId, dateFilter = null) => {
  const baseQuery = { userId, personId };
  if (dateFilter) baseQuery.date = dateFilter;

  const [lendingRecords, borrowingRecords, repayments] = await Promise.all([
    LendingRecord.find(baseQuery).sort({ date: -1, createdAt: -1 }),
    BorrowingRecord.find(baseQuery).sort({ date: -1, createdAt: -1 }),
    Repayment.find(baseQuery).sort({ date: -1, createdAt: -1 }),
  ]);

  return { lendingRecords, borrowingRecords, repayments };
};

// @desc    Get all people with computed lending/borrowing balances
// @route   GET /api/people
const getPeople = async (req, res, next) => {
  try {
    const { search, status = 'all', startDate, endDate } = req.query;
    const personFilter = { userId: req.user._id };

    if (search && String(search).trim()) {
      const safe = escapeRegex(String(search).trim());
      personFilter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { phone: { $regex: safe, $options: 'i' } },
        { email: { $regex: safe, $options: 'i' } },
      ];
    }

    const people = await Person.find(personFilter).sort({ name: 1 });
    const personIds = people.map((p) => p._id);
    const dateFilter = buildDateFilter(startDate, endDate);

    const recordFilter = { userId: req.user._id, personId: { $in: personIds } };
    if (dateFilter) recordFilter.date = dateFilter;

    const [lendings, borrowings, repayments] = await Promise.all([
      LendingRecord.find(recordFilter),
      BorrowingRecord.find(recordFilter),
      Repayment.find(recordFilter),
    ]);

    const groupByPerson = (docs) => {
      const map = new Map();
      for (const d of docs) {
        const key = String(d.personId);
        if (!map.has(key)) map.set(key, []);
        map.get(key).push(d);
      }
      return map;
    };

    const lendingMap = groupByPerson(lendings);
    const borrowingMap = groupByPerson(borrowings);
    const repaymentMap = groupByPerson(repayments);

    let enriched = people.map((p) => {
      const key = String(p._id);
      const pLendings = lendingMap.get(key) || [];
      const pBorrowings = borrowingMap.get(key) || [];
      const pRepayments = repaymentMap.get(key) || [];

      const ledger = calculatePersonLedger({
        lendingRecords: pLendings,
        borrowingRecords: pBorrowings,
        repayments: pRepayments,
      });

      const allDates = [...pLendings, ...pBorrowings, ...pRepayments].map((r) => new Date(r.date).getTime());
      const lastActivityDate = allDates.length ? new Date(Math.max(...allDates)) : p.updatedAt;

      return {
        _id: p._id,
        name: p.name,
        phone: p.phone,
        email: p.email,
        notes: p.notes,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
        lastActivityDate,
        transactionCount: pLendings.length + pBorrowings.length + pRepayments.length,
        ...ledger,
      };
    });

    // Aggregate overall summary across all matched people before status filter
    const summaryTotals = enriched.reduce(
      (acc, p) => {
        acc.totalGivenPaise += p.totalGivenPaise;
        acc.totalReceivedBackPaise += p.totalReceivedBackPaise;
        acc.totalReceivablePaise += Math.max(0, p.outstandingReceivablePaise);
        acc.totalBorrowedPaise += p.totalBorrowedPaise;
        acc.totalRepaidPaise += p.totalRepaidPaise;
        acc.totalPayablePaise += Math.max(0, p.outstandingPayablePaise);
        if (p.outstandingReceivablePaise > 0 || p.outstandingPayablePaise > 0) acc.pendingPeopleCount += 1;
        if (p.isFullySettled) acc.settledPeopleCount += 1;
        return acc;
      },
      {
        totalGivenPaise: 0,
        totalReceivedBackPaise: 0,
        totalReceivablePaise: 0,
        totalBorrowedPaise: 0,
        totalRepaidPaise: 0,
        totalPayablePaise: 0,
        pendingPeopleCount: 0,
        settledPeopleCount: 0,
      }
    );

    if (status === 'pending') {
      enriched = enriched.filter((p) => p.outstandingReceivablePaise > 0 || p.outstandingPayablePaise > 0);
    } else if (status === 'settled') {
      enriched = enriched.filter((p) => p.isFullySettled);
    } else if (status === 'receivable') {
      enriched = enriched.filter((p) => p.outstandingReceivablePaise > 0);
    } else if (status === 'payable') {
      enriched = enriched.filter((p) => p.outstandingPayablePaise > 0);
    }

    // Sort pending/active people first by latest activity
    enriched.sort((a, b) => new Date(b.lastActivityDate) - new Date(a.lastActivityDate));

    res.json({
      success: true,
      data: enriched,
      summary: {
        totalPeople: people.length,
        pendingPeopleCount: summaryTotals.pendingPeopleCount,
        settledPeopleCount: summaryTotals.settledPeopleCount,
        totalGiven: fromPaise(summaryTotals.totalGivenPaise),
        totalReceivedBack: fromPaise(summaryTotals.totalReceivedBackPaise),
        totalReceivable: fromPaise(summaryTotals.totalReceivablePaise),
        totalBorrowed: fromPaise(summaryTotals.totalBorrowedPaise),
        totalRepaid: fromPaise(summaryTotals.totalRepaidPaise),
        totalPayable: fromPaise(summaryTotals.totalPayablePaise),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a person
// @route   POST /api/people
const createPerson = async (req, res, next) => {
  try {
    const { name, phone, email, notes } = req.body;
    const person = await Person.create({
      userId: req.user._id,
      name: name.trim(),
      phone: phone || '',
      email: email || '',
      notes: notes || '',
    });

    await recordAudit({
      userId: req.user._id,
      entityType: 'person',
      entityId: person._id,
      personId: person._id,
      action: 'create',
      summary: `Created person "${person.name}"`,
      after: { name: person.name, phone: person.phone, email: person.email },
    });

    res.status(201).json({
      success: true,
      data: {
        ...person.toObject(),
        ...calculatePersonLedger(),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single person with full history and audit trail
// @route   GET /api/people/:id
const getPersonDetail = async (req, res, next) => {
  try {
    const person = await Person.findOne({ _id: req.params.id, userId: req.user._id });
    if (!person) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    const dateFilter = buildDateFilter(req.query.startDate, req.query.endDate);

    // Always compute ledger on ALL records so balance is accurate even when history is filtered
    const [allRecords, filteredRecords, auditLogs] = await Promise.all([
      getPersonRawRecords(req.user._id, person._id, null),
      dateFilter ? getPersonRawRecords(req.user._id, person._id, dateFilter) : null,
      AuditLog.find({ userId: req.user._id, personId: person._id }).sort({ createdAt: -1 }).limit(50),
    ]);

    const ledger = calculatePersonLedger(allRecords);
    const active = filteredRecords || allRecords;

    const history = [
      ...active.lendingRecords.map((r) => ({
        _id: r._id,
        recordType: 'lending',
        title: r.purpose,
        amount: fromPaise(readDocPaise(r)),
        amountPaise: readDocPaise(r),
        date: r.date,
        paymentMethod: r.paymentMethod,
        notes: r.notes,
        createdAt: r.createdAt,
      })),
      ...active.borrowingRecords.map((r) => ({
        _id: r._id,
        recordType: 'borrowing',
        title: r.purpose,
        amount: fromPaise(readDocPaise(r)),
        amountPaise: readDocPaise(r),
        date: r.date,
        paymentMethod: r.paymentMethod,
        notes: r.notes,
        createdAt: r.createdAt,
      })),
      ...active.repayments.map((r) => ({
        _id: r._id,
        recordType: r.direction === 'payable' ? 'repayment_paid' : 'repayment_received',
        direction: r.direction,
        title: r.direction === 'payable' ? 'Repaid borrowed money' : 'Received repayment',
        amount: fromPaise(readDocPaise(r)),
        amountPaise: readDocPaise(r),
        date: r.date,
        paymentMethod: r.paymentMethod,
        notes: r.notes,
        allowAdvance: r.allowAdvance,
        createdAt: r.createdAt,
      })),
    ].sort((a, b) => new Date(b.date) - new Date(a.date) || new Date(b.createdAt) - new Date(a.createdAt));

    res.json({
      success: true,
      data: {
        person,
        ledger,
        history,
        auditLogs,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update person
// @route   PUT /api/people/:id
const updatePerson = async (req, res, next) => {
  try {
    const person = await Person.findOne({ _id: req.params.id, userId: req.user._id });
    if (!person) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    const before = { name: person.name, phone: person.phone, email: person.email, notes: person.notes };
    const { name, phone, email, notes } = req.body;
    if (name !== undefined) person.name = name.trim();
    if (phone !== undefined) person.phone = phone;
    if (email !== undefined) person.email = email;
    if (notes !== undefined) person.notes = notes;
    await person.save();

    await recordAudit({
      userId: req.user._id,
      entityType: 'person',
      entityId: person._id,
      personId: person._id,
      action: 'update',
      summary: `Updated details for "${person.name}"`,
      before,
      after: { name: person.name, phone: person.phone, email: person.email, notes: person.notes },
    });

    res.json({ success: true, data: person });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete person (and optionally cascade records if force=true)
// @route   DELETE /api/people/:id
const deletePerson = async (req, res, next) => {
  try {
    const person = await Person.findOne({ _id: req.params.id, userId: req.user._id });
    if (!person) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    const [lendCount, borrowCount, repayCount] = await Promise.all([
      LendingRecord.countDocuments({ userId: req.user._id, personId: person._id }),
      BorrowingRecord.countDocuments({ userId: req.user._id, personId: person._id }),
      Repayment.countDocuments({ userId: req.user._id, personId: person._id }),
    ]);

    const totalRecords = lendCount + borrowCount + repayCount;
    if (totalRecords > 0 && req.query.force !== 'true') {
      return res.status(400).json({
        success: false,
        message: `This person has ${totalRecords} financial record(s). Pass ?force=true to delete person and all their records.`,
      });
    }

    await Promise.all([
      LendingRecord.deleteMany({ userId: req.user._id, personId: person._id }),
      BorrowingRecord.deleteMany({ userId: req.user._id, personId: person._id }),
      Repayment.deleteMany({ userId: req.user._id, personId: person._id }),
      Person.deleteOne({ _id: person._id, userId: req.user._id }),
    ]);

    await recordAudit({
      userId: req.user._id,
      entityType: 'person',
      entityId: person._id,
      personId: person._id,
      action: 'delete',
      summary: `Deleted person "${person.name}" (${totalRecords} associated record(s))`,
      before: { name: person.name, totalRecords },
    });

    res.json({ success: true, message: 'Person deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Record money given to someone
// @route   POST /api/people/lending
const createLending = async (req, res, next) => {
  try {
    const {
      personId,
      personName,
      personPhone,
      personEmail,
      amount,
      date,
      paymentMethod,
      purpose,
      notes,
      clientMutationId,
    } = req.body;

    if (clientMutationId) {
      const existing = await LendingRecord.findOne({ userId: req.user._id, clientMutationId });
      if (existing) {
        return res.status(200).json({ success: true, data: existing, deduplicated: true });
      }
    }

    const person = await resolveOrCreatePerson({
      userId: req.user._id,
      personId,
      personName,
      personPhone,
      personEmail,
    });
    if (!person) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    const amountPaise = toPaise(amount);
    const record = await LendingRecord.create({
      userId: req.user._id,
      personId: person._id,
      amountPaise,
      amount: fromPaise(amountPaise),
      date: new Date(date),
      paymentMethod: paymentMethod || 'UPI',
      purpose: purpose.trim(),
      notes: notes || '',
      clientMutationId: clientMutationId || null,
    });

    await recordAudit({
      userId: req.user._id,
      entityType: 'lending',
      entityId: record._id,
      personId: person._id,
      action: 'create',
      summary: `Gave ₹${record.amount} to ${person.name} (${record.purpose})`,
      after: { amount: record.amount, date: record.date, purpose: record.purpose },
    });

    const raw = await getPersonRawRecords(req.user._id, person._id);
    const ledger = calculatePersonLedger(raw);

    res.status(201).json({ success: true, data: record, person, ledger });
  } catch (error) {
    next(error);
  }
};

// @desc    Update lending record
// @route   PUT /api/people/lending/:id
const updateLending = async (req, res, next) => {
  try {
    const record = await LendingRecord.findOne({ _id: req.params.id, userId: req.user._id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Lending record not found' });
    }

    const before = {
      amount: record.amount,
      date: record.date,
      purpose: record.purpose,
      paymentMethod: record.paymentMethod,
      notes: record.notes,
    };

    const { amount, date, paymentMethod, purpose, notes } = req.body;
    if (amount !== undefined) {
      const amountPaise = toPaise(amount);
      record.amountPaise = amountPaise;
      record.amount = fromPaise(amountPaise);
    }
    if (date !== undefined) record.date = new Date(date);
    if (paymentMethod !== undefined) record.paymentMethod = paymentMethod;
    if (purpose !== undefined) record.purpose = purpose.trim();
    if (notes !== undefined) record.notes = notes;
    await record.save();

    await recordAudit({
      userId: req.user._id,
      entityType: 'lending',
      entityId: record._id,
      personId: record.personId,
      action: 'update',
      summary: `Updated lending record (${record.purpose}) to ₹${record.amount}`,
      before,
      after: {
        amount: record.amount,
        date: record.date,
        purpose: record.purpose,
        paymentMethod: record.paymentMethod,
        notes: record.notes,
      },
    });

    const raw = await getPersonRawRecords(req.user._id, record.personId);
    res.json({ success: true, data: record, ledger: calculatePersonLedger(raw) });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete lending record
// @route   DELETE /api/people/lending/:id
const deleteLending = async (req, res, next) => {
  try {
    const record = await LendingRecord.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Lending record not found' });
    }

    await recordAudit({
      userId: req.user._id,
      entityType: 'lending',
      entityId: record._id,
      personId: record.personId,
      action: 'delete',
      summary: `Deleted lending record of ₹${record.amount} (${record.purpose})`,
      before: { amount: record.amount, date: record.date, purpose: record.purpose },
    });

    const raw = await getPersonRawRecords(req.user._id, record.personId);
    res.json({ success: true, message: 'Lending record deleted', ledger: calculatePersonLedger(raw) });
  } catch (error) {
    next(error);
  }
};

// @desc    Record money borrowed from someone
// @route   POST /api/people/borrowing
const createBorrowing = async (req, res, next) => {
  try {
    const {
      personId,
      personName,
      personPhone,
      personEmail,
      amount,
      date,
      paymentMethod,
      purpose,
      notes,
      clientMutationId,
    } = req.body;

    if (clientMutationId) {
      const existing = await BorrowingRecord.findOne({ userId: req.user._id, clientMutationId });
      if (existing) {
        return res.status(200).json({ success: true, data: existing, deduplicated: true });
      }
    }

    const person = await resolveOrCreatePerson({
      userId: req.user._id,
      personId,
      personName,
      personPhone,
      personEmail,
    });
    if (!person) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    const amountPaise = toPaise(amount);
    const record = await BorrowingRecord.create({
      userId: req.user._id,
      personId: person._id,
      amountPaise,
      amount: fromPaise(amountPaise),
      date: new Date(date),
      paymentMethod: paymentMethod || 'UPI',
      purpose: purpose.trim(),
      notes: notes || '',
      clientMutationId: clientMutationId || null,
    });

    await recordAudit({
      userId: req.user._id,
      entityType: 'borrowing',
      entityId: record._id,
      personId: person._id,
      action: 'create',
      summary: `Borrowed ₹${record.amount} from ${person.name} (${record.purpose})`,
      after: { amount: record.amount, date: record.date, purpose: record.purpose },
    });

    const raw = await getPersonRawRecords(req.user._id, person._id);
    const ledger = calculatePersonLedger(raw);

    res.status(201).json({ success: true, data: record, person, ledger });
  } catch (error) {
    next(error);
  }
};

// @desc    Update borrowing record
// @route   PUT /api/people/borrowing/:id
const updateBorrowing = async (req, res, next) => {
  try {
    const record = await BorrowingRecord.findOne({ _id: req.params.id, userId: req.user._id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Borrowing record not found' });
    }

    const before = {
      amount: record.amount,
      date: record.date,
      purpose: record.purpose,
      paymentMethod: record.paymentMethod,
      notes: record.notes,
    };

    const { amount, date, paymentMethod, purpose, notes } = req.body;
    if (amount !== undefined) {
      const amountPaise = toPaise(amount);
      record.amountPaise = amountPaise;
      record.amount = fromPaise(amountPaise);
    }
    if (date !== undefined) record.date = new Date(date);
    if (paymentMethod !== undefined) record.paymentMethod = paymentMethod;
    if (purpose !== undefined) record.purpose = purpose.trim();
    if (notes !== undefined) record.notes = notes;
    await record.save();

    await recordAudit({
      userId: req.user._id,
      entityType: 'borrowing',
      entityId: record._id,
      personId: record.personId,
      action: 'update',
      summary: `Updated borrowing record (${record.purpose}) to ₹${record.amount}`,
      before,
      after: {
        amount: record.amount,
        date: record.date,
        purpose: record.purpose,
        paymentMethod: record.paymentMethod,
        notes: record.notes,
      },
    });

    const raw = await getPersonRawRecords(req.user._id, record.personId);
    res.json({ success: true, data: record, ledger: calculatePersonLedger(raw) });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete borrowing record
// @route   DELETE /api/people/borrowing/:id
const deleteBorrowing = async (req, res, next) => {
  try {
    const record = await BorrowingRecord.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!record) {
      return res.status(404).json({ success: false, message: 'Borrowing record not found' });
    }

    await recordAudit({
      userId: req.user._id,
      entityType: 'borrowing',
      entityId: record._id,
      personId: record.personId,
      action: 'delete',
      summary: `Deleted borrowing record of ₹${record.amount} (${record.purpose})`,
      before: { amount: record.amount, date: record.date, purpose: record.purpose },
    });

    const raw = await getPersonRawRecords(req.user._id, record.personId);
    res.json({ success: true, message: 'Borrowing record deleted', ledger: calculatePersonLedger(raw) });
  } catch (error) {
    next(error);
  }
};

// @desc    Record repayment (receivable = received back from person, payable = repaid to person)
// @route   POST /api/people/repayments
const createRepayment = async (req, res, next) => {
  try {
    const {
      personId,
      direction = 'receivable',
      amount,
      date,
      paymentMethod,
      notes,
      allowAdvance = false,
      clientMutationId,
    } = req.body;

    if (clientMutationId) {
      const existing = await Repayment.findOne({ userId: req.user._id, clientMutationId });
      if (existing) {
        return res.status(200).json({ success: true, data: existing, deduplicated: true });
      }
    }

    const person = await Person.findOne({ _id: personId, userId: req.user._id });
    if (!person) {
      return res.status(404).json({ success: false, message: 'Person not found' });
    }

    const raw = await getPersonRawRecords(req.user._id, person._id);
    const currentLedger = calculatePersonLedger(raw);
    const repaymentPaise = toPaise(amount);

    const currentOutstandingPaise =
      direction === 'payable'
        ? currentLedger.outstandingPayablePaise
        : currentLedger.outstandingReceivablePaise;

    const validation = validateRepaymentAmount({
      repaymentPaise,
      currentOutstandingPaise,
      allowAdvance: Boolean(allowAdvance),
    });

    if (!validation.valid) {
      return res.status(400).json({ success: false, message: validation.message });
    }

    const repayment = await Repayment.create({
      userId: req.user._id,
      personId: person._id,
      direction,
      amountPaise: repaymentPaise,
      amount: fromPaise(repaymentPaise),
      date: new Date(date),
      paymentMethod: paymentMethod || 'UPI',
      notes: notes || '',
      allowAdvance: Boolean(allowAdvance),
      clientMutationId: clientMutationId || null,
    });

    await recordAudit({
      userId: req.user._id,
      entityType: 'repayment',
      entityId: repayment._id,
      personId: person._id,
      action: 'create',
      summary:
        direction === 'payable'
          ? `Repaid ₹${repayment.amount} to ${person.name}`
          : `Received repayment of ₹${repayment.amount} from ${person.name}`,
      after: { direction, amount: repayment.amount, date: repayment.date, allowAdvance: repayment.allowAdvance },
    });

    const updatedRaw = await getPersonRawRecords(req.user._id, person._id);
    const ledger = calculatePersonLedger(updatedRaw);

    res.status(201).json({ success: true, data: repayment, person, ledger });
  } catch (error) {
    next(error);
  }
};

// @desc    Update repayment
// @route   PUT /api/people/repayments/:id
const updateRepayment = async (req, res, next) => {
  try {
    const repayment = await Repayment.findOne({ _id: req.params.id, userId: req.user._id });
    if (!repayment) {
      return res.status(404).json({ success: false, message: 'Repayment not found' });
    }

    const before = {
      amount: repayment.amount,
      date: repayment.date,
      paymentMethod: repayment.paymentMethod,
      notes: repayment.notes,
      allowAdvance: repayment.allowAdvance,
    };

    const { amount, date, paymentMethod, notes, allowAdvance } = req.body;
    const effectiveAllowAdvance = allowAdvance !== undefined ? Boolean(allowAdvance) : repayment.allowAdvance;

    if (amount !== undefined) {
      const newPaise = toPaise(amount);
      const raw = await getPersonRawRecords(req.user._id, repayment.personId);
      const filteredRepayments = raw.repayments.filter((r) => String(r._id) !== String(repayment._id));
      const ledgerWithoutThis = calculatePersonLedger({
        ...raw,
        repayments: filteredRepayments,
      });

      const currentOutstandingPaise =
        repayment.direction === 'payable'
          ? ledgerWithoutThis.outstandingPayablePaise
          : ledgerWithoutThis.outstandingReceivablePaise;

      const validation = validateRepaymentAmount({
        repaymentPaise: newPaise,
        currentOutstandingPaise,
        allowAdvance: effectiveAllowAdvance,
      });

      if (!validation.valid) {
        return res.status(400).json({ success: false, message: validation.message });
      }

      repayment.amountPaise = newPaise;
      repayment.amount = fromPaise(newPaise);
    }

    if (date !== undefined) repayment.date = new Date(date);
    if (paymentMethod !== undefined) repayment.paymentMethod = paymentMethod;
    if (notes !== undefined) repayment.notes = notes;
    if (allowAdvance !== undefined) repayment.allowAdvance = Boolean(allowAdvance);

    await repayment.save();

    await recordAudit({
      userId: req.user._id,
      entityType: 'repayment',
      entityId: repayment._id,
      personId: repayment.personId,
      action: 'update',
      summary: `Updated repayment (${repayment.direction}) to ₹${repayment.amount}`,
      before,
      after: {
        amount: repayment.amount,
        date: repayment.date,
        paymentMethod: repayment.paymentMethod,
        notes: repayment.notes,
      },
    });

    const raw = await getPersonRawRecords(req.user._id, repayment.personId);
    res.json({ success: true, data: repayment, ledger: calculatePersonLedger(raw) });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete repayment
// @route   DELETE /api/people/repayments/:id
const deleteRepayment = async (req, res, next) => {
  try {
    const repayment = await Repayment.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!repayment) {
      return res.status(404).json({ success: false, message: 'Repayment not found' });
    }

    await recordAudit({
      userId: req.user._id,
      entityType: 'repayment',
      entityId: repayment._id,
      personId: repayment.personId,
      action: 'delete',
      summary: `Deleted repayment (${repayment.direction}) of ₹${repayment.amount}`,
      before: { direction: repayment.direction, amount: repayment.amount, date: repayment.date },
    });

    const raw = await getPersonRawRecords(req.user._id, repayment.personId);
    res.json({ success: true, message: 'Repayment deleted', ledger: calculatePersonLedger(raw) });
  } catch (error) {
    next(error);
  }
};

// @desc    Get audit trail for people/lending/borrowing
// @route   GET /api/people/audit
const getAuditLogs = async (req, res, next) => {
  try {
    const filter = { userId: req.user._id };
    if (req.query.personId) filter.personId = req.query.personId;

    const logs = await AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(200, parseInt(req.query.limit, 10) || 50));

    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPeople,
  createPerson,
  getPersonDetail,
  updatePerson,
  deletePerson,
  createLending,
  updateLending,
  deleteLending,
  createBorrowing,
  updateBorrowing,
  deleteBorrowing,
  createRepayment,
  updateRepayment,
  deleteRepayment,
  getAuditLogs,
};
