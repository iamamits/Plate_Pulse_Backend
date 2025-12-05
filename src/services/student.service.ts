import { pool } from '../config/database';
import { hashPassword } from './auth.service';
import { Role } from '../middleware/auth';

export interface Student {
  id: string;
  name: string;
  email: string;
  role: Role;
  hostel_id: string;
}

/**
 * Create a new student
 */
export const createStudent = async (
  name: string,
  email: string,
  password: string,
  hostel_id: string
): Promise<Student> => {
  // Check if email already exists
  const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingUser.rows.length > 0) {
    throw new Error('Email already exists');
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user with student role
  const result = await pool.query(
    'INSERT INTO users (name, email, password, role, hostel_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, hostel_id',
    [name, email, hashedPassword, Role.STUDENT, hostel_id]
  );

  return result.rows[0];
};

/**
 * Delete a student
 */
export const deleteStudent = async (studentId: string, adminHostelId?: string): Promise<void> => {
  // If admin, verify student belongs to their hostel
  if (adminHostelId) {
    const student = await pool.query('SELECT hostel_id FROM users WHERE id = $1', [studentId]);
    if (student.rows.length === 0) {
      throw new Error('Student not found');
    }
    if (student.rows[0].hostel_id !== adminHostelId) {
      throw new Error('Unauthorized: Student does not belong to your hostel');
    }
  }

  await pool.query('DELETE FROM users WHERE id = $1 AND role = $2', [studentId, Role.STUDENT]);
};

/**
 * Get all students for a hostel
 */
export const getStudentsByHostel = async (hostel_id: string): Promise<Student[]> => {
  const result = await pool.query(
    'SELECT id, name, email, role, hostel_id FROM users WHERE hostel_id = $1 AND role = $2 ORDER BY name',
    [hostel_id, Role.STUDENT]
  );
  return result.rows;
};

