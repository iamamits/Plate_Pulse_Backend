import  pool  from '../config/database';
import { hashPassword } from './auth.service';
import { Role } from '../middleware/auth';

export interface Student {
  id: string;
  name: string;
  email: string;
  role: Role;
  hostel_id: string;
  photo_url?: string;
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
    'INSERT INTO users (name, email, password, role, hostel_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, hostel_id, photo_url',
    [name, email, hashedPassword, Role.STUDENT, hostel_id]
  );

  return result.rows[0];
};

/**
 * Reset student password (Hostel Admin only)
 */
export const resetStudentPassword = async (
  studentId: string,
  newPassword: string,
  adminHostelId: string
): Promise<void> => {
  // Verify student belongs to admin's hostel
  const student = await pool.query(
    'SELECT hostel_id FROM users WHERE id = $1 AND role = $2',
    [studentId, Role.STUDENT]
  );

  if (student.rows.length === 0) {
    throw new Error('Student not found');
  }

  if (student.rows[0].hostel_id !== adminHostelId) {
    throw new Error('Unauthorized: Student does not belong to your hostel');
  }

  // Hash new password
  const hashedPassword = await hashPassword(newPassword);

  // Update password
  await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, studentId]);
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
 * Get all students for a hostel with optional pagination
 */
export const getStudentsByHostel = async (hostel_id: string, limit?: number, offset?: number): Promise<Student[]> => {
  try {
    // Check if is_active column exists
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='is_active'
    `);

    let query: string;
    let params: any[];

    if (limit !== undefined && offset !== undefined) {
      query = checkColumn.rows.length > 0
        ? 'SELECT id, name, email, role, hostel_id, photo_url, COALESCE(is_active, true) as is_active FROM users WHERE hostel_id = $1 AND role = $2 ORDER BY name LIMIT $3 OFFSET $4'
        : 'SELECT id, name, email, role, hostel_id, photo_url FROM users WHERE hostel_id = $1 AND role = $2 ORDER BY name LIMIT $3 OFFSET $4';
      params = [hostel_id, Role.STUDENT, limit, offset];
    } else {
      query = checkColumn.rows.length > 0
        ? 'SELECT id, name, email, role, hostel_id, photo_url, COALESCE(is_active, true) as is_active FROM users WHERE hostel_id = $1 AND role = $2 ORDER BY name'
        : 'SELECT id, name, email, role, hostel_id, photo_url FROM users WHERE hostel_id = $1 AND role = $2 ORDER BY name';
      params = [hostel_id, Role.STUDENT];
    }

    const result = await pool.query(query, params);
    
    if (checkColumn.rows.length === 0) {
      return result.rows.map((row: any) => ({ ...row, is_active: true }));
    }
    return result.rows;
  } catch (error: any) {
    let query: string;
    let params: any[];

    if (limit !== undefined && offset !== undefined) {
      query = 'SELECT id, name, email, role, hostel_id, photo_url FROM users WHERE hostel_id = $1 AND role = $2 ORDER BY name LIMIT $3 OFFSET $4';
      params = [hostel_id, Role.STUDENT, limit, offset];
    } else {
      query = 'SELECT id, name, email, role, hostel_id, photo_url FROM users WHERE hostel_id = $1 AND role = $2 ORDER BY name';
      params = [hostel_id, Role.STUDENT];
    }

    const result = await pool.query(query, params);
    return result.rows.map((row: any) => ({ ...row, is_active: true }));
  }
};

/**
 * Update student details (Hostel Admin only)
 */
export const updateStudent = async (
  studentId: string,
  name: string,
  email: string,
  adminHostelId: string,
  photo_url?: string
): Promise<Student> => {
  // Verify student belongs to admin's hostel
  const student = await pool.query(
    'SELECT hostel_id FROM users WHERE id = $1 AND role = $2',
    [studentId, Role.STUDENT]
  );

  if (student.rows.length === 0) {
    throw new Error('Student not found');
  }

  if (student.rows[0].hostel_id !== adminHostelId) {
    throw new Error('Unauthorized: Student does not belong to your hostel');
  }

  // Check if email is being changed and if it already exists
  if (email) {
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, studentId]);
    if (existingUser.rows.length > 0) {
      throw new Error('Email already exists');
    }
  }

  // Update student
  if (photo_url !== undefined) {
    const result = await pool.query(
      'UPDATE users SET name = $1, email = $2, photo_url = $3 WHERE id = $4 RETURNING id, name, email, role, hostel_id, photo_url',
      [name, email, photo_url, studentId]
    );
    return result.rows[0];
  } else {
    const result = await pool.query(
      'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING id, name, email, role, hostel_id, photo_url',
      [name, email, studentId]
    );
    return result.rows[0];
  }
};

/**
 * Create multiple students at once (Bulk import)
 */
export const createBulkStudents = async (
  students: Array<{ name: string; email: string; password: string }>,
  hostel_id: string
): Promise<{ created: Student[]; failed: Array<{ email: string; error: string }> }> => {
  const created: Student[] = [];
  const failed: Array<{ email: string; error: string }> = [];

  for (const studentData of students) {
    try {
      // Check if email already exists
      const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [studentData.email]);
      if (existingUser.rows.length > 0) {
        failed.push({ email: studentData.email, error: 'Email already exists' });
        continue;
      }

      // Hash password
      const hashedPassword = await hashPassword(studentData.password);

      // Create user with student role
      const result = await pool.query(
        'INSERT INTO users (name, email, password, role, hostel_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, hostel_id, photo_url',
        [studentData.name, studentData.email, hashedPassword, Role.STUDENT, hostel_id]
      );

      created.push(result.rows[0]);
    } catch (error: any) {
      failed.push({ email: studentData.email, error: error.message || 'Failed to create student' });
    }
  }

  return { created, failed };
};

/**
 * Suspend or activate a student
 */
export const updateStudentStatus = async (
  studentId: string,
  is_active: boolean,
  adminHostelId: string
): Promise<void> => {
  // Verify student belongs to admin's hostel
  const student = await pool.query(
    'SELECT hostel_id FROM users WHERE id = $1 AND role = $2',
    [studentId, Role.STUDENT]
  );

  if (student.rows.length === 0) {
    throw new Error('Student not found');
  }

  if (student.rows[0].hostel_id !== adminHostelId) {
    throw new Error('Unauthorized: Student does not belong to your hostel');
  }

  // Check if is_active column exists, if not add it
  try {
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='users' AND column_name='is_active'
    `);

    if (checkColumn.rows.length === 0) {
      await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true');
    }

    // Update student status
    await pool.query('UPDATE users SET is_active = $1 WHERE id = $2', [is_active, studentId]);
  } catch (error: any) {
    // If column doesn't exist and we can't add it, just skip
    if (!error.message.includes('is_active')) {
      throw error;
    }
  }
};

