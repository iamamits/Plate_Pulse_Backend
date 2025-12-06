import  pool  from '../config/database';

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

/**
 * Get menu items for a specific day
 */
export const getMenuByDay = async (hostel_id: string, day: string): Promise<MenuItem[]> => {
  const result = await pool.query(
    'SELECT id, hostel_id, day, meal_type, items FROM menu WHERE hostel_id = $1 AND day = $2 ORDER BY meal_type',
    [hostel_id, day]
  );
  return result.rows;
};

/**
 * Get menu item by ID
 */
export const getMenuItemById = async (id: string): Promise<MenuItem | null> => {
  const result = await pool.query(
    'SELECT id, hostel_id, day, meal_type, items FROM menu WHERE id = $1',
    [id]
  );
  return result.rows[0] || null;
};

/**
 * Update a menu item
 */
export const updateMenuItem = async (
  id: string,
  day: string,
  meal_type: string,
  items: string,
  adminHostelId: string
): Promise<MenuItem> => {
  // Verify menu item belongs to admin's hostel
  const menuItem = await pool.query('SELECT hostel_id FROM menu WHERE id = $1', [id]);
  if (menuItem.rows.length === 0) {
    throw new Error('Menu item not found');
  }
  if (menuItem.rows[0].hostel_id !== adminHostelId) {
    throw new Error('Unauthorized: Menu item does not belong to your hostel');
  }

  const result = await pool.query(
    'UPDATE menu SET day = $1, meal_type = $2, items = $3 WHERE id = $4 RETURNING id, hostel_id, day, meal_type, items',
    [day, meal_type, items, id]
  );
  return result.rows[0];
};

/**
 * Delete a menu item
 */
export const deleteMenuItem = async (id: string, adminHostelId: string): Promise<void> => {
  // Verify menu item belongs to admin's hostel
  const menuItem = await pool.query('SELECT hostel_id FROM menu WHERE id = $1', [id]);
  if (menuItem.rows.length === 0) {
    throw new Error('Menu item not found');
  }
  if (menuItem.rows[0].hostel_id !== adminHostelId) {
    throw new Error('Unauthorized: Menu item does not belong to your hostel');
  }

  await pool.query('DELETE FROM menu WHERE id = $1', [id]);
};

/**
 * Create multiple menu items (bulk)
 */
export const createBulkMenuItems = async (
  hostel_id: string,
  menuItems: Array<{ day: string; meal_type: string; items: string }>
): Promise<MenuItem[]> => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const createdItems: MenuItem[] = [];

    for (const item of menuItems) {
      const result = await client.query(
        'INSERT INTO menu (hostel_id, day, meal_type, items) VALUES ($1, $2, $3, $4) RETURNING id, hostel_id, day, meal_type, items',
        [hostel_id, item.day, item.meal_type, item.items]
      );
      createdItems.push(result.rows[0]);
    }

    await client.query('COMMIT');
    return createdItems;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

