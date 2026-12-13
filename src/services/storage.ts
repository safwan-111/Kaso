import { CategoryBudget, Transaction } from '../types';

const TRANSACTIONS_KEY_PREFIX = 'kaso_transactions_v1_';
const BUDGETS_KEY_PREFIX = 'kaso_budgets_v1_';

function getUserScope(userEmail?: string): string {
  if (!userEmail) return 'default';
  return userEmail.trim().toLowerCase().replace(/[^a-z0-9._@-]/g, '_');
}

export const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-1',
    amount: 45000,
    type: 'INCOME',
    category: 'Salary',
    note: 'Monthly salary credited to bank account',
    paymentMethod: 'Bank Transfer',
    createdAt: Date.now() - 5 * 24 * 60 * 60 * 1000,
    tags: ['salary', 'bank'],
  },
  {
    id: 'tx-2',
    amount: 180,
    type: 'EXPENSE',
    category: 'Food',
    note: 'Lunch and tea at Paragon Restaurant',
    paymentMethod: 'UPI',
    createdAt: Date.now() - 4 * 24 * 60 * 60 * 1000 + 3600000,
    tags: ['food', 'lunch'],
  },
  {
    id: 'tx-3',
    amount: 65,
    type: 'EXPENSE',
    category: 'Transport',
    note: 'Express bus ticket',
    paymentMethod: 'Cash',
    createdAt: Date.now() - 3 * 24 * 60 * 60 * 1000,
    tags: ['bus', 'travel'],
  },
  {
    id: 'tx-4',
    amount: 1420,
    type: 'EXPENSE',
    category: 'Shopping',
    note: 'Monthly grocery shopping at Supermarket',
    paymentMethod: 'Card',
    createdAt: Date.now() - 2 * 24 * 60 * 60 * 1000,
    tags: ['groceries', 'home'],
  },
  {
    id: 'tx-5',
    amount: 650,
    type: 'EXPENSE',
    category: 'Utilities',
    note: 'Electricity bill payment via Google Pay',
    paymentMethod: 'UPI',
    createdAt: Date.now() - 1 * 24 * 60 * 60 * 1000,
    tags: ['electricity', 'bill'],
  },
  {
    id: 'tx-6',
    amount: 350,
    type: 'EXPENSE',
    category: 'Health',
    note: 'Doctor consultation & medicines',
    paymentMethod: 'UPI',
    createdAt: Date.now() - 14 * 60 * 60 * 1000,
    tags: ['medical', 'pharmacy'],
  },
  {
    id: 'tx-7',
    amount: 3500,
    type: 'INCOME',
    category: 'Other',
    note: 'Freelance graphic design payment from client',
    paymentMethod: 'UPI',
    createdAt: Date.now() - 6 * 60 * 60 * 1000,
    tags: ['freelance', 'income'],
  },
];

export const INITIAL_BUDGETS: CategoryBudget[] = [
  { category: 'Food', monthlyLimit: 7500 },
  { category: 'Transport', monthlyLimit: 3000 },
  { category: 'Shopping', monthlyLimit: 6000 },
  { category: 'Utilities', monthlyLimit: 3500 },
  { category: 'Health', monthlyLimit: 2500 },
  { category: 'Entertainment', monthlyLimit: 2000 },
];

export function loadTransactions(userEmail?: string): Transaction[] {
  const key = `${TRANSACTIONS_KEY_PREFIX}${getUserScope(userEmail)}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      saveTransactions(INITIAL_TRANSACTIONS, userEmail);
      return INITIAL_TRANSACTIONS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_TRANSACTIONS;
  } catch (err) {
    console.warn('Failed to load transactions, using initial:', err);
    return INITIAL_TRANSACTIONS;
  }
}

export function saveTransactions(transactions: Transaction[], userEmail?: string) {
  const key = `${TRANSACTIONS_KEY_PREFIX}${getUserScope(userEmail)}`;
  try {
    localStorage.setItem(key, JSON.stringify(transactions));
  } catch (err) {
    console.error('Failed to save transactions:', err);
  }
}

export function loadBudgets(userEmail?: string): CategoryBudget[] {
  const key = `${BUDGETS_KEY_PREFIX}${getUserScope(userEmail)}`;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      saveBudgets(INITIAL_BUDGETS, userEmail);
      return INITIAL_BUDGETS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_BUDGETS;
  } catch {
    return INITIAL_BUDGETS;
  }
}

export function saveBudgets(budgets: CategoryBudget[], userEmail?: string) {
  const key = `${BUDGETS_KEY_PREFIX}${getUserScope(userEmail)}`;
  try {
    localStorage.setItem(key, JSON.stringify(budgets));
  } catch (err) {
    console.error('Failed to save budgets:', err);
  }
}

export function exportTransactionsToCsv(transactions: Transaction[]) {
  const headers = ['ID', 'Date', 'Type', 'Category', 'Amount (INR)', 'Payment Method', 'Note'];
  const rows = transactions.map((t) => [
    t.id,
    new Date(t.createdAt).toISOString(),
    t.type,
    t.category,
    t.amount.toString(),
    t.paymentMethod,
    `"${(t.note || '').replace(/"/g, '""')}"`,
  ]);

  const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `kaso_transactions_${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
