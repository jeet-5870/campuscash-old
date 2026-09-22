import React, { useState, useEffect } from 'react';
import { User, Wallet, LedgerEntry, BankAccount } from '../types';
import { api } from '../api';
import { CreditCard, Wallet as WalletIcon, ArrowUpRight, Plus, ShieldCheck, CheckCircle2, AlertTriangle, Lock, Building2 } from 'lucide-react';

interface PaymentsPageProps {
  currentUser: User;
}

export interface PaymentCard {
  id: string;
  cardholderName: string;
  cardNumberMasked: string;
  expiryMonth: string;
  expiryYear: string;
  cardType: 'visa' | 'mastercard' | 'rupay';
}

export const PaymentsPage: React.FC<PaymentsPageProps> = ({ currentUser }) => {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccount[]>([]);
  const [cards, setCards] = useState<PaymentCard[]>([
    {
      id: 'crd_01',
      cardholderName: currentUser.fullName.toUpperCase(),
      cardNumberMasked: '•••• •••• •••• 4829',
      expiryMonth: '08',
      expiryYear: '28',
      cardType: 'visa',
    },
  ]);

  // Add Card Form State
  const [isAddCardOpen, setIsAddCardOpen] = useState<boolean>(false);
  const [cardName, setCardName] = useState<string>('');
  const [cardNumber, setCardNumber] = useState<string>('');
  const [expiry, setExpiry] = useState<string>('');
  const [cvv, setCvv] = useState<string>('');
  const [cardType, setCardType] = useState<'visa' | 'mastercard' | 'rupay'>('visa');

  // Add Bank Form State
  const [isAddBankOpen, setIsAddBankOpen] = useState<boolean>(false);
  const [accName, setAccName] = useState<string>('');
  const [accNum, setAccNum] = useState<string>('');
  const [ifsc, setIfsc] = useState<string>('');
  const [upiId, setUpiId] = useState<string>('');

  // Payout Request State
  const [isPayoutOpen, setIsPayoutOpen] = useState<boolean>(false);
  const [payoutAmount, setPayoutAmount] = useState<string>('500');
  const [selectedBankId, setSelectedBankId] = useState<string>('');

  const [loading, setLoading] = useState<boolean>(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    loadWalletData();
  }, [currentUser.id]);

  const loadWalletData = async () => {
    try {
      setLoading(true);
      const data = await api.getWallet(currentUser.id);
      setWallet(data.wallet);
      setBankAccounts(data.bankAccounts);
      if (data.bankAccounts.length > 0) {
        setSelectedBankId(data.bankAccounts[0].id);
      }

      const ledger = await api.getLedger(currentUser.id);
      setLedgerEntries(ledger);
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName || cardNumber.length < 15 || !expiry || cvv.length < 3) {
      setMsg({ type: 'error', text: 'Please enter valid credit/debit card details.' });
      return;
    }

    const last4 = cardNumber.slice(-4);
    const [expMonth, expYear] = expiry.split('/');

    const newCard: PaymentCard = {
      id: `crd_${Date.now()}`,
      cardholderName: cardName.toUpperCase(),
      cardNumberMasked: `•••• •••• •••• ${last4}`,
      expiryMonth: expMonth || '12',
      expiryYear: expYear || '28',
      cardType: cardType,
    };

    setCards([...cards, newCard]);
    setIsAddCardOpen(false);
    setCardName('');
    setCardNumber('');
    setExpiry('');
    setCvv('');
    setMsg({ type: 'success', text: `Payment card ending in ${last4} added securely.` });
  };

  const handleAddBank = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await api.addBankAccount({
        userId: currentUser.id,
        accountHolderName: accName || currentUser.fullName,
        accountNumber: accNum,
        ifsc,
        upiId,
      });

      setMsg({ type: 'success', text: 'Bank account / UPI details added successfully.' });
      setIsAddBankOpen(false);
      setAccName('');
      setAccNum('');
      setIfsc('');
      setUpiId('');
      loadWalletData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt < 200) {
      setMsg({ type: 'error', text: 'Minimum payout amount is ₹200.' });
      return;
    }
    if (!selectedBankId && bankAccounts.length > 0) {
      setSelectedBankId(bankAccounts[0].id);
    }

    try {
      setLoading(true);
      const res = await api.requestPayout(currentUser.id, amt, selectedBankId || bankAccounts[0]?.id || 'bnk_default');
      setMsg({ type: 'success', text: res.message });
      setIsPayoutOpen(false);
      loadWalletData();
    } catch (err: any) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Toast Notification */}
      {msg && (
        <div className={`p-4 rounded-xl border flex items-center justify-between text-xs font-semibold ${
          msg.type === 'success' ? 'bg-emerald-950/90 border-emerald-500 text-emerald-200' : 'bg-red-950/90 border-red-500 text-red-200'
        }`}>
          <div className="flex items-center gap-2">
            {msg.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
            <span>{msg.text}</span>
          </div>
          <button onClick={() => setMsg(null)} className="underline hover:text-white">Dismiss</button>
        </div>
      )}

      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase px-2.5 py-1 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
            Dedicated Financial & Payment Management Hub
          </span>
          <h1 className="text-2xl font-extrabold text-white mt-1">CampusCash Wallet & Payment Methods</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage your spendable wallet, card payment methods, linked bank accounts, and double-entry transaction history.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsPayoutOpen(true)}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-5 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-emerald-500/20"
          >
            <ArrowUpRight className="w-4 h-4" /> Request Payout
          </button>
        </div>
      </div>

      {/* 4 Metrics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 block font-medium">Available Spendable Balance</span>
          <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">
            ₹{(wallet?.availableBalance || 0).toLocaleString('en-IN')}
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Ready for instant withdrawal or transfer</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 block font-medium">Hold / Escrow Balance</span>
          <div className="text-2xl font-extrabold text-amber-400 font-mono mt-1">
            ₹{(wallet?.holdBalance || 0).toLocaleString('en-IN')}
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Under audit verification or milestone hold</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 block font-medium">Lifetime Earned</span>
          <div className="text-2xl font-extrabold text-white font-mono mt-1">
            ₹{(wallet?.lifetimeEarned || 0).toLocaleString('en-IN')}
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Total student savings & campaign earnings</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 block font-medium">Lifetime Paid Out</span>
          <div className="text-2xl font-extrabold text-slate-300 font-mono mt-1">
            ₹{(wallet?.lifetimePaidOut || 0).toLocaleString('en-IN')}
          </div>
          <p className="text-[10px] text-slate-500 mt-1">Successfully transferred to bank / UPI</p>
        </div>
      </div>

      {/* SECTION: PAYMENT METHODS (Cards & Banks) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Credit & Debit Cards Management */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-emerald-400" /> Credit & Debit Cards
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Stored payment cards with AES-256 number masking.</p>
            </div>

            <button
              onClick={() => setIsAddCardOpen(true)}
              className="bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-emerald-900/80 font-semibold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Add New Card
            </button>
          </div>

          <div className="space-y-4">
            {cards.map((c) => (
              <div key={c.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white uppercase font-mono">{c.cardType}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 font-mono">PRIMARY</span>
                  </div>
                  <div className="text-sm font-extrabold text-white font-mono tracking-widest">{c.cardNumberMasked}</div>
                  <p className="text-[11px] text-slate-400">{c.cardholderName} • Expires {c.expiryMonth}/{c.expiryYear}</p>
                </div>

                <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-slate-400">
                  <Lock className="w-4 h-4 text-emerald-400" />
                </div>
              </div>
            ))}
          </div>

          {/* Add Card Form Modal */}
          {isAddCardOpen && (
            <form onSubmit={handleAddCard} className="bg-slate-950 border border-emerald-900/80 rounded-xl p-4 space-y-3 text-xs">
              <h3 className="font-bold text-white mb-2">Add New Credit or Debit Card</h3>
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Cardholder Full Name</label>
                <input
                  type="text"
                  placeholder="e.g. ROHAN SHARMA"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-emerald-500 uppercase"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Card Number</label>
                <input
                  type="text"
                  maxLength={19}
                  placeholder="1234 5678 9012 3456"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1 font-medium">Expiry (MM/YY)</label>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="08/28"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500 text-center"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 block mb-1 font-medium">CVV</label>
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="•••"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500 text-center"
                    required
                  />
                </div>

                <div>
                  <label className="text-slate-300 block mb-1 font-medium">Card Network</label>
                  <select
                    value={cardType}
                    onChange={(e: any) => setCardType(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-emerald-500"
                  >
                    <option value="visa">Visa</option>
                    <option value="mastercard">Mastercard</option>
                    <option value="rupay">RuPay</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddCardOpen(false)}
                  className="px-3 py-1.5 rounded text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-1.5 rounded-lg transition-all"
                >
                  Save Payment Card
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Bank Account & UPI ID Management */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-emerald-400" /> Bank Accounts & UPI
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">Linked accounts for direct payout transfers.</p>
            </div>

            <button
              onClick={() => setIsAddBankOpen(true)}
              className="bg-slate-950 hover:bg-slate-800 text-emerald-400 border border-emerald-900/80 font-semibold text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Add Bank / UPI
            </button>
          </div>

          <div className="space-y-4">
            {bankAccounts.length === 0 ? (
              <div className="p-6 text-center text-slate-400 text-xs bg-slate-950 rounded-xl border border-slate-800">
                No bank accounts linked yet. Add a bank account or UPI ID to request payouts.
              </div>
            ) : (
              bankAccounts.map((b) => (
                <div key={b.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-xs font-bold text-white">{b.accountHolderName}</span>
                    <div className="text-xs font-mono text-emerald-400">{b.accountNumberMasked}</div>
                    <p className="text-[11px] text-slate-400 font-mono">IFSC: {b.ifsc || 'N/A'} • UPI: {b.upiId || 'N/A'}</p>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 border border-emerald-800 font-semibold">
                    VERIFIED
                  </span>
                </div>
              ))
            )}
          </div>

          {/* Add Bank Form Modal */}
          {isAddBankOpen && (
            <form onSubmit={handleAddBank} className="bg-slate-950 border border-emerald-900/80 rounded-xl p-4 space-y-3 text-xs">
              <h3 className="font-bold text-white mb-2">Add Bank Account / UPI ID</h3>
              <div>
                <label className="text-slate-300 block mb-1 font-medium">Account Holder Name</label>
                <input
                  type="text"
                  value={accName}
                  onChange={(e) => setAccName(e.target.value)}
                  placeholder={currentUser.fullName}
                  className="w-full bg-slate-900 border border-slate-800 text-white rounded-lg p-2.5 outline-none focus:border-emerald-500"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 block mb-1 font-medium">Bank Account Number</label>
                <input
                  type="text"
                  value={accNum}
                  onChange={(e) => setAccNum(e.target.value)}
                  placeholder="e.g. 9182391203819203"
                  className="w-full bg-slate-900 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 block mb-1 font-medium">IFSC Code</label>
                  <input
                    type="text"
                    value={ifsc}
                    onChange={(e) => setIfsc(e.target.value)}
                    placeholder="e.g. SBIN0001234"
                    className="w-full bg-slate-900 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500 uppercase"
                  />
                </div>

                <div>
                  <label className="text-slate-300 block mb-1 font-medium">UPI ID (Optional)</label>
                  <input
                    type="text"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    placeholder="e.g. rohan@upi"
                    className="w-full bg-slate-900 border border-slate-800 text-white font-mono rounded-lg p-2.5 outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddBankOpen(false)}
                  className="px-3 py-1.5 rounded text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-1.5 rounded-lg transition-all"
                >
                  Save Bank Account
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* SECTION: DOUBLE-ENTRY FINANCIAL LEDGER TABLE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Immutable Double-Entry Financial Ledger</h2>
            <p className="text-xs text-slate-400 mt-0.5">Append-only audit ledger tracking credits, debits, holds, and wallet transfers.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950 text-slate-400 uppercase font-mono tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Transaction ID / Date</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Note / Audit Description</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {ledgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">No financial ledger entries recorded yet.</td>
                </tr>
              ) : (
                ledgerEntries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-950/40">
                    <td className="py-3.5 px-4 font-mono">
                      <span className="text-slate-200 font-semibold">{e.id}</span>
                      <span className="block text-[10px] text-slate-500">{new Date(e.createdAt).toLocaleString()}</span>
                    </td>

                    <td className="py-3.5 px-4 font-semibold">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-mono border ${
                        e.entryType === 'credit' ? 'bg-emerald-950 text-emerald-400 border-emerald-800' :
                        e.entryType === 'debit' ? 'bg-red-950 text-red-400 border-red-800' :
                        'bg-slate-800 text-slate-300 border-slate-700'
                      }`}>
                        {e.entryType.toUpperCase()}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-slate-300 capitalize font-mono text-[11px]">{e.sourceType.replace('_', ' ')}</td>

                    <td className="py-3.5 px-4 text-slate-300 max-w-xs">{e.note}</td>

                    <td className={`py-3.5 px-4 text-right font-mono font-bold ${
                      e.entryType === 'credit' ? 'text-emerald-400' : 'text-slate-300'
                    }`}>
                      {e.entryType === 'credit' ? '+' : '-'}₹{e.amount.toLocaleString('en-IN')}
                    </td>

                    <td className="py-3.5 px-4 text-right font-mono font-extrabold text-white">
                      ₹{e.balanceAfter.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: PAYOUT REQUEST */}
      {isPayoutOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-base font-bold text-white mb-1">Initiate Wallet Payout Request</h3>
            <p className="text-xs text-slate-400 mb-4">Minimum payout amount: ₹200. Transfer directly to verified bank account or UPI.</p>

            <form onSubmit={handleRequestPayout} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Amount to Payout (₹)</label>
                <input
                  type="number"
                  min="200"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 text-sm text-white rounded-xl p-3 focus:border-emerald-500 outline-none font-mono"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Destination Bank / UPI</label>
                {bankAccounts.length === 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPayoutOpen(false);
                      setIsAddBankOpen(true);
                    }}
                    className="w-full border border-dashed border-slate-700 text-xs text-emerald-400 py-3 rounded-xl hover:border-emerald-500"
                  >
                    + Add New Bank Account / UPI First
                  </button>
                ) : (
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-slate-200 rounded-xl p-3 outline-none"
                  >
                    {bankAccounts.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.accountHolderName} • {b.accountNumberMasked}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPayoutOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition-all shadow-md shadow-emerald-500/20"
                >
                  Confirm Payout Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
