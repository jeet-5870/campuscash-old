import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { users, studentProfiles, instituteAdmins, brandManagers } from '../db/schema.ts';
import { eq } from 'drizzle-orm';
import { decryptPII, maskPII, encryptPII } from '../services/piiEncryption.ts';

export const authRouter = Router();

let currentUserId = '';

/**
 * GET /api/auth/me - Get active persona details
 */
authRouter.get('/me', async (_req: Request, res: Response) => {
  try {
    if (!currentUserId) {
      return res.status(401).json({ error: 'Unauthenticated session. Please sign in.' });
    }
    const userRecords = await db.select().from(users).where(eq(users.id, currentUserId)).limit(1);
    if (!userRecords.length) {
      return res.status(401).json({ error: 'User not found. Session expired.' });
    }
    const u = userRecords[0];

    let extraDetails: any = {};
    if (u.role === 'student') {
      const sp = await db.select().from(studentProfiles).where(eq(studentProfiles.userId, u.id)).limit(1);
      if (sp.length) extraDetails.studentProfile = sp[0];
    } else if (u.role === 'institute_admin') {
      const ia = await db.select().from(instituteAdmins).where(eq(instituteAdmins.userId, u.id)).limit(1);
      if (ia.length) extraDetails.instituteAdmin = ia[0];
    } else if (u.role === 'brand_manager') {
      const bm = await db.select().from(brandManagers).where(eq(brandManagers.userId, u.id)).limit(1);
      if (bm.length) extraDetails.brandManager = bm[0];
    }

    const decryptedPan = decryptPII(u.panNumber);

    res.json({
      id: u.id,
      role: u.role,
      phone: u.phone,
      email: u.email,
      fullName: u.fullName,
      kycStatus: u.kycStatus,
      panMasked: maskPII(u.panNumber, 'pan'),
      panDecrypted: decryptedPan,
      isPanCaptured: !!decryptedPan,
      ...extraDetails,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/switch-persona - Switch active role for demo testing
 */
authRouter.post('/switch-persona', async (req: Request, res: Response) => {
  const { role } = req.body;
  try {
    let targetRoleUser = currentUserId;
    if (role === 'student') targetRoleUser = 'usr_student_01';
    else if (role === 'institute_admin') targetRoleUser = 'usr_inst_admin_01';
    else if (role === 'brand_manager') targetRoleUser = 'usr_brand_mgr_01';
    else if (role === 'super_admin') targetRoleUser = 'usr_super_admin_01';

    currentUserId = targetRoleUser;
    
    const userRecords = await db.select().from(users).where(eq(users.id, currentUserId)).limit(1);
    res.json({ success: true, user: userRecords[0] });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/signup - Register new student profile
 */
authRouter.post('/signup', async (req: Request, res: Response) => {
  const { fullName, email, phone, city, role = 'student' } = req.body;
  if (!fullName || !phone) {
    return res.status(400).json({ error: 'Full Name and Phone Number are required for registration.' });
  }

  try {
    const existing = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
    let userId = '';

    if (existing.length > 0) {
      userId = existing[0].id;
      await db.update(users)
        .set({ fullName, email: email || existing[0].email })
        .where(eq(users.id, userId));
    } else {
      userId = `usr_student_${Date.now()}`;
      await db.insert(users).values({
        id: userId,
        role: role,
        phone: phone,
        email: email || `${phone}@campuscash.in`,
        passwordHash: 'hashed_demo_pwd',
        fullName: fullName,
        kycStatus: 'unverified',
      });

      if (role === 'student') {
        await db.insert(studentProfiles).values({
          userId: userId,
          city: city || 'Kanpur',
          district: city || 'Kanpur',
          verificationStatus: 'unverified',
        });
      }
    }

    currentUserId = userId;

    const userRecords = await db.select().from(users).where(eq(users.id, currentUserId)).limit(1);
    return res.json({ success: true, user: userRecords[0] });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/verify-kyc - Capture PAN and set KYC verified
 */
authRouter.post('/verify-kyc', async (req: Request, res: Response) => {
  const { panNumber } = req.body;
  if (!panNumber || panNumber.trim().length < 10) {
    return res.status(400).json({ error: 'A valid 10-character PAN number is required.' });
  }

  try {
    await db.update(users)
      .set({ panNumber: encryptPII(panNumber.toUpperCase()), kycStatus: 'verified' })
      .where(eq(users.id, currentUserId));

    res.json({ success: true, message: 'KYC & PAN captured and verified.' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/auth/signout - Clear persona session
 */
authRouter.post('/signout', async (_req: Request, res: Response) => {
  currentUserId = 'usr_student_01';
  return res.json({ success: true, message: 'Signed out successfully.' });
});
