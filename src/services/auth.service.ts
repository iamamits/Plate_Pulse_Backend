import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import  pool  from '../config/database';
import { Role } from '../middleware/auth';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  hostel_id?: string;
}

/**
 * Authenticate user and return JWT token
 */
export const loginUser = async (email: string, password: string) => {
  const result = await pool.query(
    'SELECT id, name, email, password, role, hostel_id FROM users WHERE email = $1',
    [email]
  );

  if (result.rows.length === 0) {
    throw new Error('Invalid email or password');
  }

  const user = result.rows[0];

  // Verify password
  const isValidPassword = await bcrypt.compare(password, user.password);
  if (!isValidPassword) {
    throw new Error('Invalid email or password');
  }

  // Generate JWT token
  const token = jwt.sign(
  {
    id: user.id,
    email: user.email,
    role: user.role,
    hostel_id: user.hostel_id,
  },
  (process.env.JWT_SECRET as string) || "default-secret",
  {
    expiresIn: (process.env.JWT_EXPIRES_IN as string) || "7d",
  } as jwt.SignOptions
);



  // Return user data (without password) and token
  const { password: _, ...userWithoutPassword } = user;
  return {
    user: userWithoutPassword,
    token,
  };
};

/**
 * Hash password using bcrypt
 */
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
};

