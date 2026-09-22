import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { campaigns, campaignApplications, brands, creatorDeliverables, users, studentProfiles } from '../db/schema.ts';
import { eq, and } from 'drizzle-orm';

export const campaignsRouter = Router();

const ASCI_DISCLOSURE_CLAUSE = `\n\n[MANDATORY ASCI COMPLIANCE DISCLOSURE]
You MUST include upfront disclosure in the caption: "#Ad #Sponsored #CampusCashPartner" in the first 3 lines of your caption per ASCI & regulatory guidelines. Submissions lacking this disclosure will be automatically BLOCKED from approval.`;

/**
 * GET /api/campaigns - List campaigns
 */
campaignsRouter.get('/', async (req: Request, res: Response) => {
  const { brandId, district, status } = req.query;
  try {
    let allCamps = await db.select().from(campaigns);

    if (brandId) allCamps = allCamps.filter(c => c.brandId === brandId);
    if (status) allCamps = allCamps.filter(c => c.status === status);

    const allBrands = await db.select().from(brands);
    const brandMap = new Map(allBrands.map(b => [b.id, b]));

    let results = allCamps.map(c => ({
      ...c,
      targetDistricts: JSON.parse(c.targetDistricts || '[]'),
      brand: brandMap.get(c.brandId) || null,
    }));

    if (district) {
      results = results.filter(c => c.targetDistricts.includes(district as string) || c.targetDistricts.includes('All'));
    }

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/campaigns - Create campaign brief
 */
campaignsRouter.post('/', async (req: Request, res: Response) => {
  const { brandId, title, brief, contentGuidelines, deliverableType, budgetTotal, perCreatorPayout, maxCreators, applicationDeadline, submissionDeadline, targetDistricts = ['Kanpur'] } = req.body;

  if (!brandId || !title || !brief || !perCreatorPayout || !maxCreators) {
    return res.status(400).json({ error: 'Missing required campaign parameters.' });
  }

  const calculatedBudget = perCreatorPayout * maxCreators;
  if (budgetTotal && calculatedBudget > budgetTotal) {
    return res.status(400).json({ error: `Budget error: perCreatorPayout * maxCreators (₹${calculatedBudget}) exceeds total budget (₹${budgetTotal}).` });
  }

  try {
    const finalBrief = brief.includes('MANDATORY ASCI COMPLIANCE DISCLOSURE') ? brief : brief + ASCI_DISCLOSURE_CLAUSE;
    const newId = `cmp_${Date.now()}`;

    const newCampaign = {
      id: newId,
      brandId,
      title,
      brief: finalBrief,
      contentGuidelines: contentGuidelines || '',
      deliverableType: deliverableType || 'instagram_reel',
      budgetTotal: budgetTotal || calculatedBudget,
      perCreatorPayout,
      maxCreators,
      applicationDeadline: applicationDeadline || new Date(Date.now() + 14 * 86400000).toISOString(),
      submissionDeadline: submissionDeadline || new Date(Date.now() + 28 * 86400000).toISOString(),
      targetDistricts: JSON.stringify(targetDistricts),
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    await db.insert(campaigns).values(newCampaign);
    res.status(201).json({ success: true, campaign: { ...newCampaign, targetDistricts } });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/campaigns/applications - List creator applications
 */
campaignsRouter.get('/applications', async (req: Request, res: Response) => {
  const { campaignId, studentId, status } = req.query;
  try {
    let apps = await db.select().from(campaignApplications);
    if (campaignId) apps = apps.filter(a => a.campaignId === campaignId);
    if (studentId) apps = apps.filter(a => a.studentId === studentId);
    if (status) apps = apps.filter(a => a.status === status);

    const allCamps = await db.select().from(campaigns);
    const allUsers = await db.select().from(users);
    const allProfiles = await db.select().from(studentProfiles);

    const campMap = new Map(allCamps.map(c => [c.id, c]));
    const userMap = new Map(allUsers.map(u => [u.id, u]));
    const profileMap = new Map(allProfiles.map(p => [p.userId, p]));

    const result = await Promise.all(
      apps.map(async (app) => {
        const deliverables = await db.select().from(creatorDeliverables).where(eq(creatorDeliverables.campaignApplicationId, app.id));
        return {
          ...app,
          campaign: campMap.get(app.campaignId) || null,
          student: userMap.get(app.studentId) || null,
          studentProfile: profileMap.get(app.studentId) || null,
          deliverable: deliverables[0] || null,
        };
      })
    );

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/campaigns/:id/apply - Apply to campaign
 */
campaignsRouter.post('/:id/apply', async (req: Request, res: Response) => {
  const campaignId = req.params.id;
  const { studentId, pitchNote } = req.body;

  if (!studentId) return res.status(400).json({ error: 'studentId is required.' });

  try {
    const existing = await db.select().from(campaignApplications).where(
      and(eq(campaignApplications.campaignId, campaignId), eq(campaignApplications.studentId, studentId))
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'You have already applied to this campaign.' });
    }

    const appId = `capp_${Date.now()}`;
    const newApp = {
      id: appId,
      campaignId,
      studentId,
      status: 'applied',
      pitchNote: pitchNote || '',
      appliedAt: new Date().toISOString(),
    };

    await db.insert(campaignApplications).values(newApp);
    res.status(201).json({ success: true, application: newApp });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/campaigns/applications/:id/status - Update creator application status
 */
campaignsRouter.patch('/applications/:id/status', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, decidedBy } = req.body;

  try {
    await db.update(campaignApplications)
      .set({
        status,
        decidedBy: decidedBy || 'brand_manager',
        decidedAt: new Date().toISOString(),
      })
      .where(eq(campaignApplications.id, id));

    res.json({ success: true, status });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
