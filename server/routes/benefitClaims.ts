import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { admissionBenefitClaims, applications, colleges, users, wallets, ledgerEntries, instituteAgreements } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export const benefitClaimsRouter = Router();

/**
 * GET /api/benefit-claims - List claims with filter
 */
benefitClaimsRouter.get('/', async (req: Request, res: Response) => {
  const { studentId, collegeId, status } = req.query;
  try {
    let claims = await db.select().from(admissionBenefitClaims);

    if (studentId) claims = claims.filter(c => c.studentId === studentId);
    if (status) claims = claims.filter(c => c.status === status);

    const apps = await db.select().from(applications);
    const cols = await db.select().from(colleges);
    const usrs = await db.select().from(users);
    const agrs = await db.select().from(instituteAgreements);

    const appMap = new Map(apps.map(a => [a.id, a]));
    const colMap = new Map(cols.map(c => [c.id, c]));
    const usrMap = new Map(usrs.map(u => [u.id, u]));
    const agrMap = new Map(agrs.map(a => [a.id, a]));

    if (collegeId) {
      claims = claims.filter(c => {
        const app = appMap.get(c.applicationId);
        return app && app.collegeId === collegeId;
      });
    }

    const result = claims.map(c => {
      const app = appMap.get(c.applicationId);
      return {
        ...c,
        proofDocs: JSON.parse(c.proofDocs || '[]'),
        auditTrail: JSON.parse(c.auditTrail || '[]'),
        application: app || null,
        college: app ? colMap.get(app.collegeId) : null,
        student: usrMap.get(c.studentId) || null,
        agreement: agrMap.get(c.instituteAgreementId) || null,
      };
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/benefit-claims/:id/institute-verify - Institute admin verifies fee receipt
 */
benefitClaimsRouter.patch('/:id/institute-verify', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { verifiedBy, action, note } = req.body;

  try {
    const claims = await db.select().from(admissionBenefitClaims).where(eq(admissionBenefitClaims.id, id)).limit(1);
    if (!claims.length) return res.status(404).json({ error: 'Claim record not found' });
    const claim = claims[0];

    const auditTrail = JSON.parse(claim.auditTrail || '[]');
    const nextStatus = action === 'approve' ? 'under_admin_audit' : 'rejected';

    auditTrail.push({
      actor_id: verifiedBy || 'institute_admin',
      action: action === 'approve' ? 'INSTITUTE_VERIFIED' : 'INSTITUTE_REJECTED',
      note: note || (action === 'approve' ? 'Fee receipt and enrollment confirmed by institute.' : 'Disputed by institute admin.'),
      at: new Date().toISOString(),
    });

    await db.update(admissionBenefitClaims)
      .set({
        status: nextStatus,
        instituteVerifiedBy: verifiedBy || 'institute_admin',
        instituteVerifiedAt: new Date().toISOString(),
        auditTrail: JSON.stringify(auditTrail),
      })
      .where(eq(admissionBenefitClaims.id, id));

    res.json({ success: true, status: nextStatus, message: `Claim status updated to ${nextStatus}` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/benefit-claims/:id/admin-audit - Super admin audits claim & triggers Double-Entry Wallet Ledger credit!
 */
benefitClaimsRouter.patch('/:id/admin-audit', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { auditedBy, action, note, approvedAmount } = req.body;

  try {
    const claims = await db.select().from(admissionBenefitClaims).where(eq(admissionBenefitClaims.id, id)).limit(1);
    if (!claims.length) return res.status(404).json({ error: 'Claim record not found' });
    const claim = claims[0];

    const auditTrail = JSON.parse(claim.auditTrail || '[]');
    if (action === 'reject') {
      auditTrail.push({
        actor_id: auditedBy || 'super_admin',
        action: 'ADMIN_AUDIT_REJECTED',
        note: note || 'Claim rejected during administrative audit.',
        at: new Date().toISOString(),
      });

      await db.update(admissionBenefitClaims)
        .set({
          status: 'rejected',
          adminAuditedBy: auditedBy || 'super_admin',
          adminAuditedAt: new Date().toISOString(),
          auditTrail: JSON.stringify(auditTrail),
        })
        .where(eq(admissionBenefitClaims.id, id));

      return res.json({ success: true, status: 'rejected' });
    }

    const finalApprovedAmount = approvedAmount || claim.claimedAmount;

    auditTrail.push({
      actor_id: auditedBy || 'super_admin',
      action: 'ADMIN_AUDIT_APPROVED_DISBURSED',
      note: note || `Audited and approved for disbursement of ₹${finalApprovedAmount}.`,
      at: new Date().toISOString(),
    });

    await db.update(admissionBenefitClaims)
      .set({
        status: 'disbursed',
        approvedAmount: finalApprovedAmount,
        adminAuditedBy: auditedBy || 'super_admin',
        adminAuditedAt: new Date().toISOString(),
        auditTrail: JSON.stringify(auditTrail),
      })
      .where(eq(admissionBenefitClaims.id, id));

    // Double-Entry Ledger Credit
    const userWallets = await db.select().from(wallets).where(eq(wallets.userId, claim.studentId)).limit(1);
    let wallet = userWallets[0];

    if (!wallet) {
      const wId = `wlt_${Date.now()}`;
      await db.insert(wallets).values({
        id: wId,
        userId: claim.studentId,
        availableBalance: 0,
        holdBalance: 0,
        lifetimeEarned: 0,
        lifetimePaidOut: 0,
      });
      const fresh = await db.select().from(wallets).where(eq(wallets.id, wId)).limit(1);
      wallet = fresh[0];
    }

    const newBalance = wallet.availableBalance + finalApprovedAmount;
    const newEarned = wallet.lifetimeEarned + finalApprovedAmount;

    await db.update(wallets)
      .set({
        availableBalance: newBalance,
        lifetimeEarned: newEarned,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(wallets.id, wallet.id));

    await db.insert(ledgerEntries).values({
      id: `ldg_${Date.now()}_${Math.floor(Math.random()*1000)}`,
      walletId: wallet.id,
      entryType: 'credit',
      amount: finalApprovedAmount,
      sourceType: 'admission_benefit',
      sourceId: claim.id,
      balanceAfter: newBalance,
      note: `Admission Benefit Disbursed: ₹${finalApprovedAmount} for Application ${claim.applicationId}`,
      createdBy: auditedBy || 'super_admin',
      createdAt: new Date().toISOString(),
    });

    res.json({
      success: true,
      status: 'disbursed',
      disbursedAmount: finalApprovedAmount,
      newAvailableBalance: newBalance,
      message: 'Claim audited, approved, and disbursed to student wallet.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
