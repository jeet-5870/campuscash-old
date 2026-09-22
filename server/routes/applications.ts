import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { applications, colleges, courses, users, admissionBenefitClaims, instituteAgreements } from '../db/schema.ts';
import { eq, and } from 'drizzle-orm';
import { upload } from '../middleware/multer.ts';

export const applicationsRouter = Router();

/**
 * GET /api/applications - List applications with scope filtering
 */
applicationsRouter.get('/', async (req: Request, res: Response) => {
  const { studentId, collegeId, status } = req.query;
  try {
    let allApps = await db.select().from(applications);

    if (studentId) {
      allApps = allApps.filter(a => a.studentId === studentId);
    }
    if (collegeId) {
      allApps = allApps.filter(a => a.collegeId === collegeId);
    }
    if (status) {
      allApps = allApps.filter(a => a.status === status);
    }

    const colList = await db.select().from(colleges);
    const courseList = await db.select().from(courses);
    const userList = await db.select().from(users);

    const colMap = new Map(colList.map(c => [c.id, c]));
    const crsMap = new Map(courseList.map(c => [c.id, c]));
    const usrMap = new Map(userList.map(u => [u.id, u]));

    const result = await Promise.all(
      allApps.map(async (app) => {
        const claims = await db.select().from(admissionBenefitClaims).where(eq(admissionBenefitClaims.applicationId, app.id));
        return {
          ...app,
          college: colMap.get(app.collegeId) || null,
          course: crsMap.get(app.courseId) || null,
          student: usrMap.get(app.studentId) || null,
          benefitClaim: claims[0] || null,
        };
      })
    );

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/applications - Submit application with duplicate check
 */
applicationsRouter.post('/', async (req: Request, res: Response) => {
  const { studentId, collegeId, courseId, academicYear = '2026-2027' } = req.body;
  if (!studentId || !collegeId || !courseId) {
    return res.status(400).json({ error: 'studentId, collegeId, and courseId are required.' });
  }

  try {
    const existing = await db.select().from(applications).where(
      and(
        eq(applications.studentId, studentId),
        eq(applications.collegeId, collegeId),
        eq(applications.academicYear, academicYear)
      )
    );

    if (existing.length > 0) {
      return res.status(400).json({
        error: `Duplicate Application Error: You have already submitted an application to this college for academic year ${academicYear}.`
      });
    }

    const newAppId = `app_${Date.now()}`;
    const newApp = {
      id: newAppId,
      studentId,
      collegeId,
      courseId,
      status: 'submitted',
      academicYear,
      submittedAt: new Date().toISOString(),
    };

    await db.insert(applications).values(newApp);
    res.status(201).json({ success: true, application: newApp });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/applications/:id/status - Update application status
 */
applicationsRouter.patch('/:id/status', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status, reviewedBy } = req.body;

  try {
    const existing = await db.select().from(applications).where(eq(applications.id, id)).limit(1);
    if (!existing.length) return res.status(404).json({ error: 'Application not found' });
    const app = existing[0];

    await db.update(applications)
      .set({
        status,
        reviewedBy: reviewedBy || app.reviewedBy,
        reviewedAt: new Date().toISOString()
      })
      .where(eq(applications.id, id));

    if (status === 'enrolled') {
      const agreements = await db.select().from(instituteAgreements).where(
        and(eq(instituteAgreements.collegeId, app.collegeId), eq(instituteAgreements.status, 'active'))
      );

      if (agreements.length > 0) {
        const agreement = agreements[0];
        const existingClaims = await db.select().from(admissionBenefitClaims).where(eq(admissionBenefitClaims.applicationId, app.id));

        if (!existingClaims.length) {
          const newClaimId = `clm_${Date.now()}`;
          const initialAuditTrail = JSON.stringify([
            {
              actor_id: reviewedBy || 'system',
              action: 'ENROLLMENT_CONFIRMED',
              note: `Student status updated to enrolled. Benefit claim initialized with earmarked benefit ₹${agreement.studentBenefitAmount}.`,
              at: new Date().toISOString(),
            }
          ]);

          await db.insert(admissionBenefitClaims).values({
            id: newClaimId,
            applicationId: app.id,
            studentId: app.studentId,
            instituteAgreementId: agreement.id,
            claimedAmount: agreement.studentBenefitAmount,
            status: 'pending_enrollment_proof',
            proofDocs: '[]',
            auditTrail: initialAuditTrail,
          });
        }
      }
    }

    res.json({ success: true, message: `Application status updated to ${status}.` });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * POST /api/applications/:id/proof - Upload fee receipt proof
 */
applicationsRouter.post('/:id/proof', (req: Request, res: Response) => {
  upload.single('proofFile')(req, res, async (err: any) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'File upload failed.' });
    }

    const { id } = req.params;
    try {
      const file = req.file;
      const fileUrl = file ? `/uploads/${file.filename}` : req.body.proofOfAdmissionUrl;

      if (!fileUrl) {
        return res.status(400).json({ error: 'File upload or proof URL is required.' });
      }

      await db.update(applications)
        .set({ proofOfAdmissionUrl: fileUrl })
        .where(eq(applications.id, id));

      const claims = await db.select().from(admissionBenefitClaims).where(eq(admissionBenefitClaims.applicationId, id));
      if (claims.length > 0) {
        const c = claims[0];
        const docs = JSON.parse(c.proofDocs || '[]');
        docs.push({ type: 'fee_receipt', url: fileUrl, uploaded_at: new Date().toISOString() });

        const auditTrail = JSON.parse(c.auditTrail || '[]');
        auditTrail.push({
          actor_id: c.studentId,
          action: 'PROOF_DOCUMENTS_UPLOADED',
          note: `Proof document uploaded: ${file ? file.originalname : 'Document URL'}. Status moved to under_institute_verification.`,
          at: new Date().toISOString(),
        });

        await db.update(admissionBenefitClaims)
          .set({
            proofDocs: JSON.stringify(docs),
            status: 'under_institute_verification',
            auditTrail: JSON.stringify(auditTrail),
          })
          .where(eq(admissionBenefitClaims.id, c.id));
      }

      return res.json({ success: true, proofUrl: fileUrl });
    } catch (dbErr: any) {
      console.error('Error saving proof upload to DB:', dbErr);
      return res.status(500).json({ error: dbErr.message || 'Internal database error during proof save.' });
    }
  });
});
