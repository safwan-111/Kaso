import { ParsedTransactionResult, Transaction } from '../types';
import { parseTransactionLocally } from './localParser';

export async function parseTransactionWithGemini(
  spokenText: string,
  authToken: string
): Promise<ParsedTransactionResult> {
  try {
    const response = await fetch('/api/parse-transaction', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ spokenText }),
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();

    if (data.fallback || !data.success) {
      return parseTransactionLocally(spokenText);
    }

    return {
      amount: typeof data.amount === 'number' ? data.amount : null,
      type: data.type === 'INCOME' || data.type === 'EXPENSE' ? data.type : 'EXPENSE',
      category: data.category || 'Other',
      description: data.description || spokenText,
      paymentMethod: data.paymentMethod || 'UPI',
      confirmationSpeech: data.confirmationSpeech || data.confirmationSpeechEnglish,
      confidence: data.confidence ?? 0.95,
      rawSpokenText: spokenText,
    };
  } catch (err) {
    console.warn('Gemini parser API unavailable, using local NLP parser:', err);
    return parseTransactionLocally(spokenText);
  }
}

export async function getFinancialAdvice(
  transactions: Transaction[],
  query: string,
  authToken: string
): Promise<string> {
  try {
    const response = await fetch('/api/financial-advice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ transactions, query }),
    });

    if (!response.ok) {
      throw new Error(`Server returned ${response.status}`);
    }

    const data = await response.json();
    return data.advice || 'No advice available at this time.';
  } catch (err) {
    console.warn('Advisor API unavailable:', err);
    return 'Track every expense consistently and try to keep your essential spending below 50% of your monthly income to maximize your emergency fund.';
  }
}
