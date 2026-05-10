import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { db } from '../db/schema.js';

export interface AuthedRequest extends Request {
  user?: { id: number; email: string; username: string };
}

const SECRET = process.env.JWT_SECRET || 'dev_secret';

export function signToken(payload: object) {
  return jwt.sign(payload, SECRET, { expiresIn: '30d' });
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Missing auth token' });
  }
  try {
    const decoded = jwt.verify(header.slice(7), SECRET) as { id: number };
    const user = db.prepare('SELECT id, email, username FROM users WHERE id=?').get(decoded.id) as any;
    if (!user) return res.status(401).json({ success: false, error: 'User not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ success: false, error: 'Invalid token' });
  }
}
