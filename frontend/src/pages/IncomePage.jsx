import TransactionLedgerView from '../components/TransactionLedgerView';

const IncomePage = () => (
  <TransactionLedgerView
    mode="income"
    title="Income Management"
    subtitle="Track salary, allowances, freelancing, internships, and refunds"
    addLabel="Add Income"
  />
);

export default IncomePage;
