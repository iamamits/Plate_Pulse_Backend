import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { createMenuItem, getMenuByHostel, getMenuByDay, updateMenuItem, deleteMenuItem, createBulkMenuItems } from '../services/menu.service';
import { z } from 'zod';

// Validation schema
const createMenuSchema = z.object({
  hostel_id: z.string().uuid('Invalid hostel ID'),
  day: z.string().min(1, 'Day is required'),
  meal_type: z.string().min(1, 'Meal type is required'),
  items: z.string().min(1, 'Items are required'),
});

/**
 * POST /menu
 * Create a menu item (Hostel Admin only)
 */
export const createMenuController = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createMenuSchema.parse(req.body);

    // Hostel admin can only create menu for their own hostel
    if (req.user?.role === 1 && req.user.hostel_id !== validatedData.hostel_id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot create menu for other hostel' });
    }

    const menuItem = await createMenuItem(
      validatedData.hostel_id,
      validatedData.day,
      validatedData.meal_type,
      validatedData.items
    );

    res.status(201).json({ message: 'Menu item created successfully', menu: menuItem });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create menu item' });
  }
};

/**
 * GET /menu?hostel_id=
 * Get menu items for a hostel
 */
export const getMenuController = async (req: AuthRequest, res: Response) => {
  try {
    const hostel_id = (req.query.hostel_id as string) || req.user?.hostel_id;
    const day = req.query.day as string;

    if (!hostel_id) {
      return res.status(400).json({ error: 'Hostel ID is required' });
    }

    // If day is specified, get menu for that day only
    if (day) {
      const menu = await getMenuByDay(hostel_id, day);
      return res.json({ menu });
    }

    const menu = await getMenuByHostel(hostel_id);
    res.json({ menu });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch menu' });
  }
};

/**
 * PUT /menu/:id
 * Update a menu item (Hostel Admin only)
 */
export const updateMenuController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can update menu' });
    }

    const { id } = req.params;
    const validatedData = createMenuSchema.pick({ day: true, meal_type: true, items: true }).parse(req.body);

    const menuItem = await updateMenuItem(
      id,
      validatedData.day,
      validatedData.meal_type,
      validatedData.items,
      req.user.hostel_id || ''
    );

    res.json({ message: 'Menu item updated successfully', menu: menuItem });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to update menu item' });
  }
};

/**
 * DELETE /menu/:id
 * Delete a menu item (Hostel Admin only)
 */
export const deleteMenuController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can delete menu' });
    }

    const { id } = req.params;
    await deleteMenuItem(id, req.user.hostel_id || '');
    res.json({ message: 'Menu item deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete menu item' });
  }
};

/**
 * POST /menu/bulk
 * Create multiple menu items at once (Hostel Admin only)
 */
export const createBulkMenuController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can create menu' });
    }

    const bulkSchema = z.object({
      hostel_id: z.string().uuid('Invalid hostel ID'),
      menuItems: z.array(z.object({
        day: z.string().min(1, 'Day is required'),
        meal_type: z.string().min(1, 'Meal type is required'),
        items: z.string().min(1, 'Items are required'),
      })),
    });

    const validatedData = bulkSchema.parse(req.body);

    if (req.user.hostel_id !== validatedData.hostel_id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot create menu for other hostel' });
    }

    const menuItems = await createBulkMenuItems(validatedData.hostel_id, validatedData.menuItems);
    res.status(201).json({ message: `${menuItems.length} menu items created successfully`, menu: menuItems });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create menu items' });
  }
};

