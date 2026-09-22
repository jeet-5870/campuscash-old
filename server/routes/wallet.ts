import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { wallets, ledgerEntries, bankAccounts, payoutRequests, users } from '../db/schema.ts';
import { eq, desc } from 'drizzle-orm';
import { decryptPII, maskPII, encryptPII } from '../services/piiEncryption.ts';

export const walletRouter = Router();

/**
 * GET /api/wallet - Fetch user wallet summary
 */
walletRouter.get('/:userId', async (req: Request, res: Response) => {
  const { userId } = req.params;
  try {
    const userWallets = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
    let wallet = userWallets[0];

    if (!wallet) {
      const wId = `wlt_${Date.now()}`;
      await db.insert(wallets).values({
        id: wId,
        userId,
        availableBalance: 0,
        holdBalance: 0,
        lifetimeEarned: 0,
        lifetimePaidOut: 0,
      });
      const fresh = await db.select().from(wallets).where(eq(wallets.id, wId)).limit(1);
      wallet = fresh[0];
    }

    const banks = await db.select().from(bankAccounts).where(eq(bankAccounts.userId, userId));
    const uList = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    const u = uList[0];

    res.json({
      wallet,
      userKycStatus: u ? u.kycStatus : 'unverified',
      panMasked: u ? maskPII(u.panNumber, 'pan') : 'Not Provided',
      isPanCaptured: u ? !!decryptPII(u.panNumber) : false,
      bankAccounts: banks.map(b => ({
        ...b,
        accountNumberMasked: maskPII(b.accountNumber, 'bank'),
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/wallet/:userId/ledger - Get append-only double-entry ledger history
 */
walletRouter.get('/:userId/ledger', async (req: Request, res: Response) => {
  const { userId } = req.params;
  try {
    const userWallets = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
    if (!userWallets.length) return res.json([]);
    const wallet = userWallets[0];

    const entries = await db.select().from(ledgerEntries).where(eq(ledgerEntries.walletId, wallet.id)).orderBy(desc(ledgerEntries.createdAt));
    res.json(entries);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/wallet/bank-account - Add / Update Bank Account
 */
walletRouter.post('/bank-account', async (req: Request, res: Response) => {
  const { userId, accountHolderName, accountNumber, ifsc, upiId } = req.body;
  if (!userId || !accountHolderName || (!accountNumber && !upiId)) {
    return res.status(400).json({ error: 'Account holder name and account number or UPI ID are required.' });
  }

  try {
    const newId = `bnk_${Date.now()}`;
    const newAccount = {
      id: newId,
      userId,
      accountHolderName,
      accountNumber: encryptPII(accountNumber || 'UPI_DIRECT'),
      ifsc: ifsc ? ifsc.toUpperCase() : null,
      upiId: upiId || null,
      verificationStatus: 'verified',
      verifiedAt: new Date().toISOString(),
    };

    await db.insert(bankAccounts).values(newAccount);
    res.status(201).json({ success: true, bankAccount: { ...newAccount, accountNumberMasked: maskPII(newAccount.accountNumber, 'bank') } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/wallet/payout-request - Initiate payout
 */
walletRouter.post('/payout-request', async (req: Request, res: Response) => {
  const { userId, requestedAmount, bankAccountId } = req.body;
  const amount = parseFloat(requestedAmount);

  if (isNaN(amount) || amount < 200) {
    return res.status(400).json({
      error: 'Minimum Payout Threshold Error: Payout requests must be at least ₹200.',
      code: 'MIN_PAYOUT_THRESHOLD'
    });
  }

  try {
    const uList = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!uList.length) return res.status(404).json({ error: 'User not found' });
    const user = uList[0];

    const userWallets = await db.select().from(wallets).where(eq(wallets.userId, userId)).limit(1);
    if (!userWallets.length) return res.status(400).json({ error: 'Wallet not initialized' });
    const wallet = userWallets[0];

    if (amount > wallet.availableBalance) {
      return res.status(400).json({
        error: `Insufficient Wallet Balance: You requested ₹${amount}, but your available balance is ₹${wallet.availableBalance}.`,
        code: 'INSUFFICIENT_FUNDS'
      });
    }

    const decryptedPan = decryptPII(user.panNumber);
    if (amount >= 10000 && (!decryptedPan || user.kycStatus !== 'verified')) {
      return res.status(400).json({
        error: 'KYC & PAN Gate Violation: Mandatory PAN capture and verified KYC status are required for payout requests of ₹10,000 or above per statutory 194R/194C guidelines.',
        code: 'KYC_PAN_REQUIRED'
      });
    }

    let tdsRate = 0;
    if (amount >= 10000 || decryptedPan) {
      tdsRate = 0.10;
    }
    const tdsAmount = Math.round(amount * tdsRate * 100) / 100;
    const netAmount = amount - tdsAmount;

    const newAvailable = wallet.availableBalance - amount;
    const newPaidOut = wallet.lifetimePaidOut + netAmount;

    await db.update(wallets)
      .set({
        availableBalance: newAvailable,
        lifetimePaidOut: newPaidOut,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(wallets.id, wallet.id));

    const payoutId = `payout_${Date.now()}`;
    await db.insert(payoutRequests).values({
      id: payoutId,
      walletId: wallet.id,
      requestedAmount: amount,
      bankAccountId,
      status: 'processing',
      tdsAmount,
      netAmount,
      processedAt: new Date().toISOString(),
    });

    await db.insert(ledgerEntries).values({
      id: `ldg_${Date.now()}_dr`,
      walletId: wallet.id,
      entryType: 'debit',
      amount: amount,
      sourceType: 'adjustment',
      sourceId: payoutId,
      balanceAfter: newAvailable,
      note: `Payout request initiated. Requested: ₹${amount}, TDS (194R/194C): ₹${tdsAmount}, Net Transfer: ₹${netAmount}`,
      createdBy: userId,
      createdAt: new Date().toISOString(),
    });

    if (tdsAmount > 0) {
      await db.insert(ledgerEntries).values({
        id: `ldg_${Date.now()}_tds`,
        walletId: wallet.id,
        entryType: 'tds_deduction',
        amount: tdsAmount,
        sourceType: 'adjustment',
        sourceId: payoutId,
        balanceAfter: newAvailable,
        note: `Statutory TDS deduction (10% under Sec 194R/194C) remitted to IT Dept for Payout ${payoutId}`,
        createdBy: 'system',
        createdAt: new Date().toISOString(),
      });
    }

    res.json({
      success: true,
      payoutId,
      requestedAmount: amount,
      tdsAmount,
      netAmount,
      newAvailableBalance: newAvailable,
      message: `Payout request of ₹${netAmount} (after ₹${tdsAmount} TDS) successfully initiated.`
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
