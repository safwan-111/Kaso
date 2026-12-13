import { ParsedTransactionResult, TransactionCategory, PaymentMethod, TransactionType } from '../types';

const englishNumberWords: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const scaleWords: Record<string, number> = {
  hundred: 100,
  thousand: 1000,
  lakh: 100000,
  million: 1000000,
};

function parseEnglishNumberWords(text: string): number | null {
  const tokens = text
    .toLowerCase()
    .replace(/-/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  let current = 0;
  let total = 0;
  let found = false;

  for (const token of tokens) {
    if (token in englishNumberWords) {
      current += englishNumberWords[token];
      found = true;
    } else if (token === 'hundred') {
      current = (current || 1) * 100;
      found = true;
    } else if (token in scaleWords) {
      total += (current || 1) * scaleWords[token];
      current = 0;
      found = true;
    } else if (token === 'and' && found) {
      continue;
    } else if (found) {
      break;
    }
  }

  const result = total + current;
  return found && result > 0 ? result : null;
}

export function parseAmount(text: string): number | null {
  const normalized = text.toLowerCase().replace(/,/g, '');

  // Check for shorthand like "5k" or "1.5k"
  const kMatch = normalized.match(/(\d+(?:\.\d+)?)\s*k\b/i);
  if (kMatch && kMatch[1]) {
    const val = parseFloat(kMatch[1]) * 1000;
    if (!isNaN(val) && val > 0) return val;
  }

  // Check for digits directly (e.g. 500, 150.50, ₹100, $50, 100rs)
  const digitMatch = normalized.match(/(?:₹|\$|rs\.?|inr|usd)?\s*(\d+(?:\.\d{1,2})?)/i);
  if (digitMatch && digitMatch[1]) {
    const parsed = parseFloat(digitMatch[1]);
    if (!isNaN(parsed) && parsed > 0) return parsed;
  }

  return parseEnglishNumberWords(normalized);
}

export function parseTransactionLocally(spokenText: string): ParsedTransactionResult {
  const lower = spokenText.toLowerCase();
  const amount = parseAmount(spokenText);

  const expenseKeywords = [
    'spent',
    'paid',
    'bought',
    'purchased',
    'ordered',
    'expense',
    'cost',
    'bill',
    'fee',
    'charge',
    'charged',
    'subscription',
    'tipped',
    'rent',
    'ate',
    'drank',
    'booked',
    'recharged',
  ];

  const incomeKeywords = [
    'received',
    'earned',
    'income',
    'got',
    'salary',
    'profit',
    'advance',
    'bonus',
    'refund',
    'reimbursed',
    'credited',
    'sold',
    'dividend',
    'stipend',
    'paycheck',
  ];

  const hasExpense = expenseKeywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower));
  const hasIncome = incomeKeywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(lower));

  let type: TransactionType | 'UNKNOWN' = 'EXPENSE';
  if (hasIncome && !hasExpense) {
    type = 'INCOME';
  } else if (hasExpense && !hasIncome) {
    type = 'EXPENSE';
  }

  let category: TransactionCategory = 'Other';

  if (
    [
      'food',
      'lunch',
      'dinner',
      'breakfast',
      'brunch',
      'tea',
      'coffee',
      'chai',
      'snack',
      'snacks',
      'biryani',
      'pizza',
      'burger',
      'meals',
      'meal',
      'hotel',
      'restaurant',
      'cafe',
      'swiggy',
      'zomato',
      'bakery',
      'dining',
    ].some((k) => lower.includes(k))
  ) {
    category = 'Food';
  } else if (
    [
      'travel',
      'bus',
      'taxi',
      'cab',
      'uber',
      'ola',
      'lyft',
      'auto',
      'rickshaw',
      'train',
      'metro',
      'subway',
      'petrol',
      'diesel',
      'gas',
      'fuel',
      'ticket',
      'flight',
      'parking',
      'toll',
    ].some((k) => lower.includes(k))
  ) {
    category = 'Transport';
  } else if (
    ['salary', 'stipend', 'freelance', 'bonus', 'paycheck', 'wage', 'wages'].some((k) =>
      lower.includes(k)
    )
  ) {
    category = 'Salary';
    type = 'INCOME';
  } else if (
    [
      'shop',
      'shopping',
      'dress',
      'clothes',
      'shoes',
      'flipkart',
      'amazon',
      'supermarket',
      'mall',
      'grocery',
      'groceries',
      'store',
    ].some((k) => lower.includes(k))
  ) {
    category = 'Shopping';
  } else if (
    [
      'recharge',
      'bill',
      'electricity',
      'water',
      'internet',
      'wifi',
      'broadband',
      'phone',
      'mobile',
      'rent',
      'utility',
      'utilities',
    ].some((k) => lower.includes(k))
  ) {
    category = 'Utilities';
  } else if (
    ['hospital', 'doctor', 'medicine', 'pharmacy', 'clinic', 'tablet', 'medical', 'health', 'dental'].some(
      (k) => lower.includes(k)
    )
  ) {
    category = 'Health';
  } else if (
    ['book', 'books', 'school', 'college', 'tuition', 'study', 'course', 'fees', 'class', 'workshop'].some(
      (k) => lower.includes(k)
    )
  ) {
    category = 'Education';
  } else if (
    ['movie', 'cinema', 'theatre', 'film', 'netflix', 'spotify', 'game', 'concert', 'entertainment'].some(
      (k) => lower.includes(k)
    )
  ) {
    category = 'Entertainment';
  } else if (
    ['sip', 'mutual fund', 'shares', 'stock', 'stocks', 'gold', 'savings', 'investment', 'invested', 'deposit'].some(
      (k) => lower.includes(k)
    )
  ) {
    category = 'Investments';
  }

  let paymentMethod: PaymentMethod = 'UPI';
  if (['cash', 'notes', 'coins'].some((k) => lower.includes(k))) {
    paymentMethod = 'Cash';
  } else if (['card', 'debit', 'credit', 'visa', 'mastercard', 'swipe'].some((k) => lower.includes(k))) {
    paymentMethod = 'Card';
  } else if (['bank', 'transfer', 'neft', 'imps', 'wire', 'ach'].some((k) => lower.includes(k))) {
    paymentMethod = 'Bank Transfer';
  } else if (['gpay', 'google pay', 'phonepe', 'paytm', 'upi'].some((k) => lower.includes(k))) {
    paymentMethod = 'UPI';
  }

  const formattedAmt = amount ? `₹${amount}` : '';
  const confirmationSpeech =
    type === 'INCOME'
      ? `Recorded ${formattedAmt} income.`
      : `Recorded ${formattedAmt} expense for ${category}.`;

  return {
    amount,
    type,
    category,
    description: spokenText.trim(),
    paymentMethod,
    confirmationSpeech,
    confidence: amount !== null ? 0.9 : 0.45,
    rawSpokenText: spokenText,
  };
}
