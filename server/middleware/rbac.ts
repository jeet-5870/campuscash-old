import { Request, Response, NextFunction } from 'express';

export interface AuthenticatedUser {
  id: string;
  role: 'student' | 'institute_admin' | 'brand_manager' | 'super_admin';
  fullName: string;
  email: string | null;
  phone: string;
  collegeId?: string;
  brandId?: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export function requireRole(...allowedRoles: Array<'student' | 'institute_admin' | 'brand_manager' | 'super_admin'>) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized. Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: `Forbidden. Role '${req.user.role}' lacks permission.` });
    }
    next();
  };
}

export function enforceCollegeScope(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized.' });
  if (req.user.role === 'super_admin') return next();

  const targetCollegeId = req.params.collegeId || req.body.collegeId || req.query.collegeId;
  if (req.user.role === 'institute_admin' && targetCollegeId && req.user.collegeId !== targetCollegeId) {
    return res.status(403).json({ error: 'Access denied. You can only access records for your assigned college.' });
  }
  next();
}

export function enforceBrandScope(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Unauthorized.' });
  if (req.user.role === 'super_admin') return next();

  const targetBrandId = req.params.brandId || req.body.brandId || req.query.brandId;
  if (req.user.role === 'brand_manager' && targetBrandId && req.user.brandId !== targetBrandId) {
    return res.status(403).json({ error: 'Access denied. You can only access campaigns for your assigned brand.' });
  }
  next();
}
