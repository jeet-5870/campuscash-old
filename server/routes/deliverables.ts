import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { creatorDeliverables, campaignApplications, campaigns, wallets, ledgerEntries, users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export const deliverablesRouter = Router();

const ASCI_TAG_REGEX = /#(Ad|Sponsored|CampusCashPartner|Partner|Collab|PaidPartnership)\b/i;

/**
 * GET /api/deliverables - List deliverables
 */
deliverablesRouter.get('/', async (req: Request, res: Response) => {
  const { status, campaignApplicationId } = req.query;
  try {
    let delivs = await db.select().from(creatorDeliverables);
    if (status) delivs = delivs.filter(d => d.status === status);
    if (campaignApplicationId) delivs = delivs.filter(d => d.campaignApplicationId === campaignApplicationId);

    const apps = await db.select().from(campaignApplications);
    const camps = await db.select().from(campaigns);
    const usrs = await db.select().from(users);

    const appMap = new Map(apps.map(a => [a.id, a]));
    const campMap = new Map(camps.map(c => [c.id, c]));
    const userMap = new Map(usrs.map(u => [u.id, u]));

    const result = delivs.map(d => {
      const app = appMap.get(d.campaignApplicationId);
      const camp = app ? campMap.get(app.campaignId) : null;
      const student = app ? userMap.get(app.studentId) : null;
      return {
        ...d,
        campaignApplication: app || null,
        campaign: camp || null,
        student: student || null,
      };
    });

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/deliverables - Submit deliverable
 */
deliverablesRouter.post('/', async (req: Request, res: Response) => {
  const { campaignApplicationId, submissionUrl, platform = 'instagram', captionText } = req.body;

  if (!campaignApplicationId || !submissionUrl) {
    return res.status(400).json({ error: 'campaignApplicationId and submissionUrl are required.' });
  }

  try {
    const hasTag = ASCI_TAG_REGEX.test(captionText || '');

    const existing = await db.select().from(creatorDeliverables).where(eq(creatorDeliverables.campaignApplicationId, campaignApplicationId)).limit(1);

    if (existing.length > 0) {
      const d = existing[0];
      if (d.revisionCount >= 2 && d.status === 'revision_requested') {
        await db.update(creatorDeliverables)
          .set({
            status: 'rejected',
            rejectionReason: 'Revision limit (2 cycles) reached. Deliverable failed ASCI or quality standards.',
            reviewedAt: new Date().toISOString(),
          })
          .where(eq(creatorDeliverables.id, d.id));

        return res.status(400).json({
          error: 'Revision limit reached: This submission has exceeded the 2-cycle revision cap and has been auto-rejected.'
        });
      }

      await db.update(creatorDeliverables)
        .set({
          submissionUrl,
          platform,
          captionText,
          disclosureTagPresent: hasTag,
          status: 'submitted',
          submittedAt: new Date().toISOString(),
        })
        .where(eq(creatorDeliverables.id, d.id));

      return res.json({ success: true, deliverableId: d.id, disclosureTagPresent: hasTag });
    }

    const newId = `del_${Date.now()}`;
    const newDeliverable = {
      id: newId,
      campaignApplicationId,
      submissionUrl,
      platform,
      captionText: captionText || '',
      disclosureTagPresent: hasTag,
      status: 'submitted',
      revisionCount: 0,
      submittedAt: new Date().toISOString(),
    };

    await db.insert(creatorDeliverables).values(newDeliverable);
    res.status(201).json({ success: true, deliverable: newDeliverable });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/deliverables/:id/review - ASCI HARD GATE ENFORCEMENT
 */
deliverablesRouter.patch('/:id/review', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { action, reviewerId, rejectionReason, overrideDisclosureTag } = req.body;

  try {
    const records = await db.select().from(creatorDeliverables).where(eq(creatorDeliverables.id, id)).limit(1);
    if (!records.length) return res.status(404).json({ error: 'Deliverable not found' });
    const deliv = records[0];

    const isDisclosurePresent = overrideDisclosureTag !== undefined ? overrideDisclosureTag : deliv.disclosureTagPresent;

    // HARD ASCI GATE ENFORCEMENT
    if (action === 'approve' && !isDisclosurePresent) {
      return res.status(400).json({
        error: 'ASCI Compliance Hard Gate Violation: Approval is strictly blocked because mandatory ASCI disclosure tag (#Ad, #Sponsored, #CampusCashPartner) is missing from caption text.',
        code: 'ASCI_DISCLOSURE_MISSING'
      });
    }

    if (action === 'request_revision') {
      const newRevisionCount = deliv.revisionCount + 1;
      if (newRevisionCount > 2) {
        await db.update(creatorDeliverables)
          .set({
            status: 'rejected',
            rejectionReason: 'Exceeded maximum 2 revision cycles limit.',
            reviewerId: reviewerId || 'brand_manager',
            reviewedAt: new Date().toISOString(),
          })
          .where(eq(creatorDeliverables.id, id));

        return res.json({ success: true, status: 'rejected', message: 'Maximum 2 revision cycles exceeded. Deliverable auto-rejected.' });
      }

      await db.update(creatorDeliverables)
        .set({
          status: 'revision_requested',
          revisionCount: newRevisionCount,
          rejectionReason: rejectionReason || 'Please add upfront #Sponsored / #Ad disclosure tag to caption and re-submit.',
          reviewerId: reviewerId || 'brand_manager',
          reviewedAt: new Date().toISOString(),
        })
        .where(eq(creatorDeliverables.id, id));

      return res.json({ success: true, status: 'revision_requested', revisionCount: newRevisionCount });
    }

    if (action === 'reject') {
      await db.update(creatorDeliverables)
        .set({
          status: 'rejected',
          rejectionReason: rejectionReason || 'Content did not meet brand guidelines.',
          reviewerId: reviewerId || 'brand_manager',
          reviewedAt: new Date().toISOString(),
        })
        .where(eq(creatorDeliverables.id, id));

      return res.json({ success: true, status: 'rejected' });
    }

    // Approve & Release Payout
    await db.update(creatorDeliverables)
      .set({
        status: 'approved',
        disclosureTagPresent: isDisclosurePresent,
        reviewerId: reviewerId || 'brand_manager',
        reviewedAt: new Date().toISOString(),
      })
      .where(eq(creatorDeliverables.id, id));

    const apps = await db.select().from(campaignApplications).where(eq(campaignApplications.id, deliv.campaignApplicationId)).limit(1);
    let payoutAmount = 1500;
    let studentId = '';

    if (apps.length > 0) {
      studentId = apps[0].studentId;
      const camps = await db.select().from(campaigns).where(eq(campaigns.id, apps[0].campaignId)).limit(1);
      if (camps.length > 0) {
        payoutAmount = camps[0].perCreatorPayout;
      }
    }

    if (studentId) {
      const userWallets = await db.select().from(wallets).where(eq(wallets.userId, studentId)).limit(1);
      let wallet = userWallets[0];

      if (!wallet) {
        const wId = `wlt_${Date.now()}`;
        await db.insert(wallets).values({
          id: wId,
          userId: studentId,
          availableBalance: 0,
          holdBalance: 0,
          lifetimeEarned: 0,
          lifetimePaidOut: 0,
        });
        const fresh = await db.select().from(wallets).where(eq(wallets.id, wId)).limit(1);
        wallet = fresh[0];
      }

      const newBalance = wallet.availableBalance + payoutAmount;
      const newEarned = wallet.lifetimeEarned + payoutAmount;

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
        amount: payoutAmount,
        sourceType: 'campaign_payout',
        sourceId: deliv.id,
        balanceAfter: newBalance,
        note: `UGC Campaign Creator Payout: ₹${payoutAmount} credited upon ASCI-compliant approval.`,
        createdBy: reviewerId || 'brand_manager',
        createdAt: new Date().toISOString(),
      });
    }

    res.json({
      success: true,
      status: 'approved',
      payoutAmount,
      message: 'Deliverable approved (ASCI tag verified) and creator payout credited to student wallet.'
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
