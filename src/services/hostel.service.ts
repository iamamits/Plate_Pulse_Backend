import { pool } from '../config/database';

export interface Hostel {
  id: string;
  name: string;
  location: string;
}

/**
 * Create a new hostel
 */
export const createHostel = async (name: string, location: string): Promise<Hostel> => {
  const result = await pool.query(
    'INSERT INTO hostels (name, location) VALUES ($1, $2) RETURNING id, name, location',
    [name, location]
  );
  return result.rows[0];
};

/**
 * Get all hostels
 */
export const getAllHostels = async (): Promise<Hostel[]> => {
  const result = await pool.query('SELECT id, name, location FROM hostels ORDER BY name');
  return result.rows;
};

/**
 * Get hostel by ID
 */
export const getHostelById = async (id: string): Promise<Hostel | null> => {
  const result = await pool.query('SELECT id, name, location FROM hostels WHERE id = $1', [id]);
  return result.rows[0] || null;
};

