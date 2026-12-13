export type TransactionType = 'INCOME' | 'EXPENSE';

export type TransactionCategory =
  | 'Food'
  | 'Transport'
  | 'Shopping'
  | 'Utilities'
  | 'Health'
  | 'Education'
  | 'Salary'
  | 'Entertainment'
  | 'Investments'
  | 'Other';

export type PaymentMethod = 'UPI' | 'Cash' | 'Card' | 'Bank Transfer' | 'Other';

export interface Transaction {
  id: string;
  amount: number;
  type: TransactionType;
  category: TransactionCategory;
  note: string;
  paymentMethod: PaymentMethod;
  createdAt: number;
  tags?: string[];
}

export interface CategoryBudget {
  category: TransactionCategory;
  monthlyLimit: number;
}

export interface ParsedTransactionResult {
  amount: number | null;
  type: TransactionType | 'UNKNOWN';
  category: TransactionCategory;
  description: string;
  paymentMethod: PaymentMethod;
  confirmationSpeech?: string;
  confidence?: number;
  rawSpokenText: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
}

