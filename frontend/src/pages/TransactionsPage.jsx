import TransactionLedgerView from '../components/TransactionLedgerView';

const TransactionsPage = () => (
  <TransactionLedgerView
    mode="all"
    title="All Transactions"
    addLabel="Add Transaction"
  />
);

export default TransactionsPage;
