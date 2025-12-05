import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extend Express Request to include user
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: number;
    hostel_id?: string;
  };
}

// Role enum
export enum Role {
  SUPER_ADMIN = 0,
  HOSTEL_ADMIN = 1,
  STUDENT = 2,
}

/**
 * JWT Authentication Middleware
 * Verifies JWT token and attaches user info to request
 */
export const authenticate = (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1]; // Bearer <token>

    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret') as any;
    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
      hostel_id: decoded.hostel_id,
    };

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

/**
 * Role-based Authorization Middleware
 * Checks if user has required role
 */
export const authorize = (...allowedRoles: Role[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: Insufficient permissions' });
    }

    next();
  };
};

/**
 * Hostel Admin or Super Admin only
 */
export const authorizeAdmin = authorize(Role.SUPER_ADMIN, Role.HOSTEL_ADMIN);

/**
 * Super Admin only
 */
export const authorizeSuperAdmin = authorize(Role.SUPER_ADMIN);

/**
 * Student only
 */
export const authorizeStudent = authorize(Role.STUDENT);

