import  pool  from '../config/database';

export interface Hostel {
  id: string;
  name: string;
  location: string;
  is_active?: boolean;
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
  try {
    const result = await pool.query('SELECT id, name, location, COALESCE(is_active, true) as is_active FROM hostels ORDER BY name');
    return result.rows;
  } catch (error: any) {
    // If is_active column doesn't exist, query without it
    if (error.message.includes('is_active')) {
      const result = await pool.query('SELECT id, name, location FROM hostels ORDER BY name');
      return result.rows.map((row: any) => ({ ...row, is_active: true }));
    }
    throw error;
  }
};

/**
 * Get hostel by ID
 */
export const getHostelById = async (id: string): Promise<Hostel | null> => {
  try {
    const result = await pool.query('SELECT id, name, location, COALESCE(is_active, true) as is_active FROM hostels WHERE id = $1', [id]);
    return result.rows[0] || null;
  } catch (error: any) {
    // If is_active column doesn't exist, query without it
    if (error.message.includes('is_active')) {
      const result = await pool.query('SELECT id, name, location FROM hostels WHERE id = $1', [id]);
      return result.rows[0] ? { ...result.rows[0], is_active: true } : null;
    }
    throw error;
  }
};

/**
 * Activate or deactivate a hostel
 */
export const updateHostelStatus = async (id: string, is_active: boolean): Promise<Hostel> => {
  try {
    // First check if column exists
    const checkColumn = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name='hostels' AND column_name='is_active'
    `);

    if (checkColumn.rows.length === 0) {
      // Column doesn't exist, add it
      await pool.query('ALTER TABLE hostels ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true');
    }

    const result = await pool.query(
      'UPDATE hostels SET is_active = $1 WHERE id = $2 RETURNING id, name, location, COALESCE(is_active, true) as is_active',
      [is_active, id]
    );
    if (result.rows.length === 0) {
      throw new Error('Hostel not found');
    }
    return result.rows[0];
  } catch (error: any) {
    // If still fails, return hostel without status update
    if (error.message.includes('is_active')) {
      const result = await pool.query('SELECT id, name, location FROM hostels WHERE id = $1', [id]);
      if (result.rows.length === 0) {
        throw new Error('Hostel not found');
      }
      return { ...result.rows[0], is_active: true };
    }
    throw error;
  }
};

/**
 * Update hostel details (name, location)
 */
export const updateHostel = async (id: string, name: string, location: string): Promise<Hostel> => {
  const result = await pool.query(
    'UPDATE hostels SET name = $1, location = $2 WHERE id = $3 RETURNING id, name, location, COALESCE(is_active, true) as is_active',
    [name, location, id]
  );
  if (result.rows.length === 0) {
    throw new Error('Hostel not found');
  }
  return result.rows[0];
};

/**
 * Delete a hostel
 */
export const deleteHostel = async (id: string): Promise<void> => {
  const result = await pool.query('DELETE FROM hostels WHERE id = $1 RETURNING id', [id]);
  if (result.rows.length === 0) {
    throw new Error('Hostel not found');
  }
};

