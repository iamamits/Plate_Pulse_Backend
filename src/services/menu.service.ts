import { pool } from '../config/database';

export interface MenuItem {
  id: string;
  hostel_id: string;
  day: string;
  meal_type: string;
  items: string;
}

/**
 * Create a menu item
 */
export const createMenuItem = async (
  hostel_id: string,
  day: string,
  meal_type: string,
  items: string
): Promise<MenuItem> => {
  const result = await pool.query(
    'INSERT INTO menu (hostel_id, day, meal_type, items) VALUES ($1, $2, $3, $4) RETURNING id, hostel_id, day, meal_type, items',
    [hostel_id, day, meal_type, items]
  );
  return result.rows[0];
};

/**
 * Get menu items for a hostel
 */
export const getMenuByHostel = async (hostel_id: string): Promise<MenuItem[]> => {
  const result = await pool.query(
    'SELECT id, hostel_id, day, meal_type, items FROM menu WHERE hostel_id = $1 ORDER BY day, meal_type',
    [hostel_id]
  );
  return result.rows;
};

