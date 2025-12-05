import { Request, Response } from 'express';
import { loginUser } from '../services/auth.service';
import { z } from 'zod';

// Validation schema
const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

/**
 * POST /auth/login
 * Authenticate user and return JWT token
 */
export const login = async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validatedData = loginSchema.parse(req.body);

    const { user, token } = await loginUser(validatedData.email, validatedData.password);

    res.json({
      message: 'Login successful',
      user,
      token,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(401).json({ error: error.message || 'Login failed' });
  }
};

