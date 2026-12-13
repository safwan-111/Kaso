import React, { useState, useEffect } from 'react';
import { ParsedTransactionResult, PaymentMethod, Transaction, TransactionCategory, TransactionType } from '../types';
import { copy, categoryLabels, paymentMethodLabels } from '../utils/translations';
import { speechService } from '../services/speechService';
import { parseTransactionWithGemini } from '../services/geminiService';
import { Mic, Sparkles, Check, X, AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import confetti from 'canvas-confetti';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTransaction: (tx: Omit<Transaction, 'id' | 'createdAt'>) => void;
  soundEnabled: boolean;
  authToken: string;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  onSaveTransaction,
  soundEnabled,
  authToken,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(copy.ready);
  const [error, setError] = useState<string | null>(null);

  // Parsed result staging area for user confirmation
  const [parsedResult, setParsedResult] = useState<ParsedTransactionResult | null>(null);
  const [editAmount, setEditAmount] = useState<string>('');
  const [editType, setEditType] = useState<TransactionType>('EXPENSE');
  const [editCategory, setEditCategory] = useState<TransactionCategory>('Food');
  const [editPaymentMethod, setEditPaymentMethod] = useState<PaymentMethod>('UPI');
  const [editNote, setEditNote] = useState<string>('');

  // Manual typing fallback
  const [manualInput, setManualInput] = useState('');

  // English-only sample phrases
  const samplePhrases = [
    { text: 'I spent 150 on lunch via UPI', label: 'Lunch ₹150' },
    { text: 'Received 5000 freelance payment', label: 'Freelance +₹5000' },
    { text: 'Paid 60 for cab ride in cash', label: 'Cab ₹60' },
    { text: 'Got 45000 monthly salary', label: 'Salary +₹45000' },
    { text: 'Bought groceries for 850 by card', label: 'Groceries ₹850' },
    { text: 'Paid 299 for mobile recharge', label: 'Recharge ₹299' },
    { text: 'Coffee and snacks 80 via Google Pay', label: 'Coffee ₹80' },
    { text: 'Spent 350 on petrol via UPI', label: 'Petrol ₹350' },
  ];

  useEffect(() => {
    if (isOpen) {
      setTranscript('');
      setInterimText('');
      setParsedResult(null);
      setError(null);
      setStatusMessage(copy.ready);
      const timer = setTimeout(() => {
        handleToggleListening(true);
      }, 350);
      return () => clearTimeout(timer);
    } else {
      speechService.stopListening();
      setIsListening(false);
    }
  }, [isOpen]);

  const handleToggleListening = (forceStart = false) => {
    if (isListening && !forceStart) {
      speechService.stopListening();
      setIsListening(false);
      setStatusMessage(copy.ready);
      return;
    }

    setError(null);
    setTranscript('');
    setInterimText('');
    setParsedResult(null);

    speechService.startListening(
      (text, isFinal) => {
        if (isFinal) {
          setTranscript(text);
          setInterimText('');
          setIsListening(false);
          handleAnalyzeSpeech(text);
        } else {
          setInterimText(text);
        }
      },
      (err) => {
        setError(err);
        setIsListening(false);
        setStatusMessage(copy.ready);
        if (soundEnabled) speechService.playChime('error');
      },
      () => {
        setIsListening(true);
        setStatusMessage(copy.listening);
      },
      () => {
        setIsListening(false);
      }
    );
  };

  const handleAnalyzeSpeech = async (spokenText: string) => {
    if (!spokenText.trim()) return;

    setIsProcessing(true);
    setStatusMessage(copy.processing);

    try {
      const result = await parseTransactionWithGemini(spokenText, authToken);
      setParsedResult(result);

      if (result.amount !== null) {
        setEditAmount(result.amount.toString());
      } else {
        setEditAmount('');
      }

      setEditType(result.type === 'INCOME' ? 'INCOME' : 'EXPENSE');
      setEditCategory(result.category || 'Other');
      setEditPaymentMethod(result.paymentMethod || 'UPI');
      setEditNote(result.description || spokenText);

      if (soundEnabled) {
        speechService.playChime('success');
        const replyText = result.confirmationSpeech || `${result.type} recognized`;
        speechService.speak(replyText);
      }

      setStatusMessage(copy.ready);
    } catch (err: any) {
      console.error('Speech parsing error:', err);
      setError('Could not analyze the transaction details.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleConfirmAndSave = () => {
    const amt = parseFloat(editAmount);
    if (isNaN(amt) || amt <= 0) {
      setError('Please enter a valid amount.');
      return;
    }

    onSaveTransaction({
      amount: amt,
      type: editType,
      category: editCategory,
      paymentMethod: editPaymentMethod,
      note: editNote || transcript || 'Voice Transaction',
    });

    if (soundEnabled) {
      speechService.playChime('success');
    }

    try {
      confetti({
        particleCount: 40,
        spread: 60,
        origin: { y: 0.7 },
        colors: ['#10b981', '#3b82f6', '#f59e0b'],
      });
    } catch {
      // ignore
    }

    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl bg-slate-900 border border-slate-700/80 shadow-2xl p-6 overflow-hidden">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-emerald-500/15 rounded-full blur-3xl pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-white text-base">KASO Voice Assistant</h3>
              <p className="text-xs text-slate-400">
                Speak naturally in English to log expenses & income
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Central Voice Recording Hub */}
        <div className="py-6 flex flex-col items-center justify-center">
          <div className="relative my-2">
            {isListening && (
              <div className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping pointer-events-none" />
            )}
            <button
              onClick={() => handleToggleListening()}
              disabled={isProcessing}
              className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center shadow-xl transition-all duration-300 ${
                isListening
                  ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 shadow-emerald-500/50 scale-105 mic-active-pulse'
                  : 'bg-gradient-to-tr from-slate-800 to-slate-700 text-emerald-400 hover:text-white hover:border-emerald-500/50 border border-slate-600 shadow-slate-950/80'
              }`}
            >
              {isListening ? (
                <Mic className="w-9 h-9 animate-pulse" />
              ) : isProcessing ? (
                <RefreshCw className="w-8 h-8 animate-spin text-emerald-400" />
              ) : (
                <Mic className="w-9 h-9" />
              )}
            </button>
          </div>

          {isListening && (
            <div className="flex items-center gap-1.5 h-8 my-2">
              {[40, 75, 55, 90, 60, 85, 45, 95, 70, 50].map((h, i) => (
                <div
                  key={i}
                  className="w-1 bg-emerald-400 rounded-full animate-pulse"
                  style={{
                    height: `${h}%`,
                    animationDelay: `${i * 0.1}s`,
                    animationDuration: '0.8s',
                  }}
                />
              ))}
            </div>
          )}

          <p className="text-sm font-semibold text-slate-200 mt-2 flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                isListening ? 'bg-emerald-400 animate-ping' : isProcessing ? 'bg-amber-400' : 'bg-slate-500'
              }`}
            />
            <span>{statusMessage}</span>
          </p>

          {(transcript || interimText) && (
            <div className="w-full mt-4 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase block mb-1">
                {copy.spokenWords}
              </span>
              <p className="text-sm sm:text-base font-medium text-emerald-300">
                "{transcript || interimText}"
              </p>
            </div>
          )}

          {error && (
            <div className="w-full mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Parsed Result Verification Section */}
        {parsedResult && (
          <div className="p-4 rounded-2xl bg-slate-950/90 border border-emerald-500/40 mb-4 animate-in fade-in-50 slide-in-from-bottom-2 duration-300">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-800">
              <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1.5">
                <Check className="w-4 h-4" />
                <span>Detected Transaction</span>
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                {Math.round((parsedResult.confidence || 0.9) * 100)}% {copy.confidence}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">{copy.amount} (₹)</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-bold">
                    ₹
                  </span>
                  <input
                    type="number"
                    step="any"
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value)}
                    placeholder="0"
                    className="w-full pl-7 pr-3 py-1.5 text-base font-bold bg-slate-900 border border-slate-700 rounded-xl text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">{copy.type}</label>
                <div className="grid grid-cols-2 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-700">
                  <button
                    type="button"
                    onClick={() => setEditType('EXPENSE')}
                    className={`text-xs py-1 rounded-lg font-semibold transition-all ${
                      editType === 'EXPENSE'
                        ? 'bg-rose-500 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {copy.expense}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditType('INCOME')}
                    className={`text-xs py-1 rounded-lg font-semibold transition-all ${
                      editType === 'INCOME'
                        ? 'bg-emerald-500 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {copy.income}
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-3">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">{copy.category}</label>
                <select
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as TransactionCategory)}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  {(Object.keys(categoryLabels) as TransactionCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {categoryLabels[cat].label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">{copy.paymentMethod}</label>
                <select
                  value={editPaymentMethod}
                  onChange={(e) => setEditPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  {(Object.keys(paymentMethodLabels) as PaymentMethod[]).map((method) => (
                    <option key={method} value={method}>
                      {paymentMethodLabels[method]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mb-3">
              <label className="text-[11px] text-slate-400 block mb-1">{copy.note}</label>
              <input
                type="text"
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="w-full px-3 py-1.5 text-xs bg-slate-900 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              onClick={handleConfirmAndSave}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>{copy.save}</span>
            </button>
          </div>
        )}

        {/* Quick Sample Voice Phrases & Manual Type Sim */}
        {!parsedResult && (
          <div className="space-y-3 pt-2 border-t border-slate-800">
            <div>
              <span className="text-[11px] font-semibold text-slate-400 block mb-1.5">
                {copy.trySamplePhrases}:
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                {samplePhrases.map((phrase, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setTranscript(phrase.text);
                      handleAnalyzeSpeech(phrase.text);
                    }}
                    className="px-2.5 py-1 text-xs rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all text-left flex items-center gap-1 cursor-pointer"
                  >
                    <span>{phrase.label}</span>
                    <ArrowRight className="w-2.5 h-2.5 opacity-60" />
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder={copy.typeToSimulate}
                  value={manualInput}
                  onChange={(e) => setManualInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && manualInput.trim()) {
                      setTranscript(manualInput);
                      handleAnalyzeSpeech(manualInput);
                      setManualInput('');
                    }
                  }}
                  className="flex-1 px-3 py-1.5 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (manualInput.trim()) {
                      setTranscript(manualInput);
                      handleAnalyzeSpeech(manualInput);
                      setManualInput('');
                    }
                  }}
                  disabled={!manualInput.trim()}
                  className="px-3 py-1.5 text-xs rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-emerald-400 font-medium border border-slate-700 transition-colors"
                >
                  {copy.parseAndSave}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
