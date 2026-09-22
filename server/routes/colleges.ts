import { Router, Request, Response } from 'express';
import { db } from '../db/index.ts';
import { colleges, courses, instituteAgreements } from '../db/schema.ts';
import { eq, and } from 'drizzle-orm';

export const collegesRouter = Router();

/**
 * GET /api/colleges - List verified colleges
 */
collegesRouter.get('/', async (req: Request, res: Response) => {
  const { district, status } = req.query;
  try {
    const allColleges = await db.select().from(colleges);
    let filtered = allColleges;

    if (district) {
      filtered = filtered.filter(c => c.district.toLowerCase() === (district as string).toLowerCase());
    }
    if (status) {
      filtered = filtered.filter(c => c.approvalStatus === status);
    } else {
      filtered = filtered.filter(c => c.approvalStatus === 'verified');
    }

    const results = await Promise.all(
      filtered.map(async (col) => {
        const colCourses = await db.select().from(courses).where(and(eq(courses.collegeId, col.id), eq(courses.isActive, true)));
        const colAgreements = await db.select().from(instituteAgreements).where(and(eq(instituteAgreements.collegeId, col.id), eq(instituteAgreements.status, 'active')));
        return {
          ...col,
          courses: colCourses.map(c => ({
            ...c,
            eligibilityCriteria: c.eligibilityCriteria ? JSON.parse(c.eligibilityCriteria) : null,
          })),
          agreement: colAgreements[0] || null,
        };
      })
    );

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/courses - List courses
 */
collegesRouter.get('/courses', async (req: Request, res: Response) => {
  const { category, district } = req.query;
  try {
    const allCourses = await db.select().from(courses).where(eq(courses.isActive, true));
    const allColleges = await db.select().from(colleges);
    const collegeMap = new Map(allColleges.map(c => [c.id, c]));

    let results = allCourses.map(c => ({
      ...c,
      eligibilityCriteria: c.eligibilityCriteria ? JSON.parse(c.eligibilityCriteria) : null,
      college: collegeMap.get(c.collegeId) || null,
    }));

    if (category) {
      results = results.filter(r => r.category.toLowerCase() === (category as string).toLowerCase());
    }
    if (district) {
      results = results.filter(r => r.college && r.college.district.toLowerCase() === (district as string).toLowerCase());
    }

    res.json(results);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});
