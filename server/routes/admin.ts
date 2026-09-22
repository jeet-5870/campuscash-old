import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { colleges, payoutRequests, auditLogs, wallets, users, bankAccounts } from '../db/schema.ts';
import { eq, desc } from 'drizzle-orm';
import { maskPII } from '../services/piiEncryption.ts';

export const adminRouter = Router();

/**
 * GET /api/admin/payouts - Get all payout requests
 */
adminRouter.get('/payouts', async (_req: Request, res: Response) => {
  try {
    const requests = await db.select().from(payoutRequests).orderBy(desc(payoutRequests.createdAt));
    const allWallets = await db.select().from(wallets);
    const allUsers = await db.select().from(users);
    const allBanks = await db.select().from(bankAccounts);

    const wMap = new Map(allWallets.map(w => [w.id, w]));
    const uMap = new Map(allUsers.map(u => [u.id, u]));
    const bMap = new Map(allBanks.map(b => [b.id, b]));

    const result = requests.map(r => {
      const wallet = wMap.get(r.walletId);
      const student = wallet ? uMap.get(wallet.userId) : null;
      const bank = bMap.get(r.bankAccountId);
      return {
        ...r,
        student: student ? {
          id: student.id,
          fullName: student.fullName,
          phone: student.phone,
          kycStatus: student.kycStatus,
          panMasked: maskPII(student.panNumber, 'pan'),
        } : null,
        bankAccount: bank ? {
          id: bank.id,
          accountHolderName: bank.accountHolderName,
          accountNumberMasked: maskPII(bank.accountNumber, 'bank'),
          ifsc: bank.ifsc,
          upiId: bank.upiId,
        } : null,
      };
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/admin/payouts/:id - Complete or fail payout request
 */
adminRouter.patch('/payouts/:id', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, processedBy, failureReason } = req.body;

  try {
    await db.update(payoutRequests)
      .set({
        status,
        processedBy: processedBy || 'super_admin',
        processedAt: new Date().toISOString(),
        failureReason: failureReason || null,
      })
      .where(eq(payoutRequests.id, id));

    res.json({ success: true, status });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/admin/colleges/:id/approval - Super Admin verifies or suspends institute
 */
adminRouter.patch('/colleges/:id/approval', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { approvalStatus, onboardedBy } = req.body;

  try {
    await db.update(colleges)
      .set({
        approvalStatus,
        onboardedBy: onboardedBy || 'super_admin',
      })
      .where(eq(colleges.id, id));

    res.json({ success: true, approvalStatus });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/admin/audit-logs - Read-only view over system audit logs
 */
adminRouter.get('/audit-logs', async (_req: Request, res: Response) => {
  try {
    const logs = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(100);
    res.json(logs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
