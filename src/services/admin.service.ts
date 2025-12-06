import pool from '../config/database';
import { hashPassword } from './auth.service';
import { Role } from '../middleware/auth';

export interface Admin {
  id: string;
  name: string;
  email: string;
  role: Role;
  hostel_id: string;
}

/**
 * Create a new hostel admin (Super Admin only)
 */
export const createHostelAdmin = async (
  name: string,
  email: string,
  password: string,
  hostel_id: string
): Promise<Admin> => {
  // Check if email already exists
  const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingUser.rows.length > 0) {
    throw new Error('Email already exists');
  }

  // Verify hostel exists
  const hostel = await pool.query('SELECT id FROM hostels WHERE id = $1', [hostel_id]);
  if (hostel.rows.length === 0) {
    throw new Error('Hostel not found');
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user with hostel admin role
  const result = await pool.query(
    'INSERT INTO users (name, email, password, role, hostel_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, name, email, role, hostel_id',
    [name, email, hashedPassword, Role.HOSTEL_ADMIN, hostel_id]
  );

  return result.rows[0];
};

/**
 * Get all hostel admins (Super Admin only)
 */
export const getAllHostelAdmins = async (): Promise<Admin[]> => {
  const result = await pool.query(
    'SELECT u.id, u.name, u.email, u.role, u.hostel_id, h.name as hostel_name FROM users u LEFT JOIN hostels h ON u.hostel_id = h.id WHERE u.role = $1 ORDER BY u.name',
    [Role.HOSTEL_ADMIN]
  );
  return result.rows;
};

/**
 * Create a new super admin (Super Admin only)
 */
export const createSuperAdmin = async (
  name: string,
  email: string,
  password: string
): Promise<Admin> => {
  // Check if email already exists
  const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existingUser.rows.length > 0) {
    throw new Error('Email already exists');
  }

  // Hash password
  const hashedPassword = await hashPassword(password);

  // Create user with super admin role (no hostel_id)
  const result = await pool.query(
    'INSERT INTO users (name, email, password, role, hostel_id) VALUES ($1, $2, $3, $4, NULL) RETURNING id, name, email, role, hostel_id',
    [name, email, hashedPassword, Role.SUPER_ADMIN]
  );

  return result.rows[0];
};

/**
 * Get all super admins (Super Admin only)
 */
export const getAllSuperAdmins = async (): Promise<Admin[]> => {
  const result = await pool.query(
    'SELECT id, name, email, role, hostel_id, created_at FROM users WHERE role = $1 ORDER BY created_at DESC',
    [Role.SUPER_ADMIN]
  );
  return result.rows;
};

/**
 * Get all users count by role (Super Admin analytics)
 */
export const getUserCountsByRole = async () => {
  const result = await pool.query(
    'SELECT role, COUNT(*) as count FROM users GROUP BY role'
  );
  return result.rows;
};

/**
 * Reset hostel admin password (Super Admin only)
 */
export const resetHostelAdminPassword = async (
  adminId: string,
  newPassword: string
): Promise<void> => {
  // Verify user is a hostel admin
  const admin = await pool.query(
    'SELECT id, role FROM users WHERE id = $1 AND role = $2',
    [adminId, Role.HOSTEL_ADMIN]
  );

  if (admin.rows.length === 0) {
    throw new Error('Hostel admin not found');
  }

  // Hash new password
  const hashedPassword = await hashPassword(newPassword);

  // Update password
  await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, adminId]);
};

/**
 * Reset super admin password (Super Admin only)
 */
export const resetSuperAdminPassword = async (
  adminId: string,
  newPassword: string
): Promise<void> => {
  // Verify user is a super admin
  const admin = await pool.query(
    'SELECT id, role FROM users WHERE id = $1 AND role = $2',
    [adminId, Role.SUPER_ADMIN]
  );

  if (admin.rows.length === 0) {
    throw new Error('Super admin not found');
  }

  // Hash new password
  const hashedPassword = await hashPassword(newPassword);

  // Update password
  await pool.query('UPDATE users SET password = $1 WHERE id = $2', [hashedPassword, adminId]);
};

/**
 * Update hostel admin (Super Admin only)
 */
export const updateHostelAdmin = async (
  adminId: string,
  name: string,
  email: string,
  hostel_id?: string
): Promise<Admin> => {
  // Verify user is a hostel admin
  const admin = await pool.query(
    'SELECT id, role FROM users WHERE id = $1 AND role = $2',
    [adminId, Role.HOSTEL_ADMIN]
  );

  if (admin.rows.length === 0) {
    throw new Error('Hostel admin not found');
  }

  // Check if email is being changed and if it already exists
  if (email) {
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, adminId]);
    if (existingUser.rows.length > 0) {
      throw new Error('Email already exists');
    }
  }

  // If hostel_id is provided, verify it exists
  if (hostel_id) {
    const hostel = await pool.query('SELECT id FROM hostels WHERE id = $1', [hostel_id]);
    if (hostel.rows.length === 0) {
      throw new Error('Hostel not found');
    }
  }

  // Update admin
  const updateFields: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (name) {
    updateFields.push(`name = $${paramCount++}`);
    values.push(name);
  }
  if (email) {
    updateFields.push(`email = $${paramCount++}`);
    values.push(email);
  }
  if (hostel_id !== undefined) {
    updateFields.push(`hostel_id = $${paramCount++}`);
    values.push(hostel_id);
  }

  if (updateFields.length === 0) {
    throw new Error('No fields to update');
  }

  values.push(adminId);
  const result = await pool.query(
    `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramCount} RETURNING id, name, email, role, hostel_id`,
    values
  );

  return result.rows[0];
};

/**
 * Update super admin (Super Admin only)
 */
export const updateSuperAdmin = async (
  adminId: string,
  name: string,
  email: string
): Promise<Admin> => {
  // Verify user is a super admin
  const admin = await pool.query(
    'SELECT id, role FROM users WHERE id = $1 AND role = $2',
    [adminId, Role.SUPER_ADMIN]
  );

  if (admin.rows.length === 0) {
    throw new Error('Super admin not found');
  }

  // Check if email is being changed and if it already exists
  if (email) {
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1 AND id != $2', [email, adminId]);
    if (existingUser.rows.length > 0) {
      throw new Error('Email already exists');
    }
  }

  // Update admin
  const result = await pool.query(
    'UPDATE users SET name = $1, email = $2 WHERE id = $3 RETURNING id, name, email, role, hostel_id',
    [name, email, adminId]
  );

  return result.rows[0];
};

/**
 * Delete hostel admin (Super Admin only)
 */
export const deleteHostelAdmin = async (adminId: string): Promise<void> => {
  // Verify user is a hostel admin
  const admin = await pool.query(
    'SELECT id, role FROM users WHERE id = $1 AND role = $2',
    [adminId, Role.HOSTEL_ADMIN]
  );

  if (admin.rows.length === 0) {
    throw new Error('Hostel admin not found');
  }

  // Delete admin
  await pool.query('DELETE FROM users WHERE id = $1', [adminId]);
};

/**
 * Delete super admin (Super Admin only)
 */
export const deleteSuperAdmin = async (adminId: string): Promise<void> => {
  // Verify user is a super admin
  const admin = await pool.query(
    'SELECT id, role FROM users WHERE id = $1 AND role = $2',
    [adminId, Role.SUPER_ADMIN]
  );

  if (admin.rows.length === 0) {
    throw new Error('Super admin not found');
  }

  // Delete admin
  await pool.query('DELETE FROM users WHERE id = $1', [adminId]);
};

