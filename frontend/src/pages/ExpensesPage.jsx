import TransactionLedgerView from '../components/TransactionLedgerView';

const ExpensesPage = () => (
  <TransactionLedgerView
    mode="expense"
    title="Expense Management"
    subtitle="Track daily expenses, custom categories, merchants, and payment methods"
    addLabel="Add Expense"
  />
);

export default ExpensesPage;
