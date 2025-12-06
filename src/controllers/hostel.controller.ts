import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { createHostel, getAllHostels, updateHostelStatus, updateHostel, deleteHostel } from '../services/hostel.service';
import { z } from 'zod';

// Validation schema
const createHostelSchema = z.object({
  name: z.string().min(1, 'Hostel name is required'),
  location: z.string().min(1, 'Location is required'),
});

/**
 * POST /hostels
 * Create a new hostel (Super Admin only)
 */
export const createHostelController = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createHostelSchema.parse(req.body);
    const hostel = await createHostel(validatedData.name, validatedData.location);
    res.status(201).json({ message: 'Hostel created successfully', hostel });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create hostel' });
  }
};

/**
 * GET /hostels
 * Get all hostels (Super Admin only)
 */
export const getAllHostelsController = async (req: AuthRequest, res: Response) => {
  try {
    const hostels = await getAllHostels();
    res.json({ hostels });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch hostels' });
  }
};

/**
 * PATCH /hostels/:id/status
 * Activate or deactivate a hostel (Super Admin only)
 */
export const updateHostelStatusController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ error: 'is_active must be a boolean' });
    }

    const hostel = await updateHostelStatus(id, is_active);
    res.json({ message: `Hostel ${is_active ? 'activated' : 'deactivated'} successfully`, hostel });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update hostel status' });
  }
};

/**
 * PUT /hostels/:id
 * Update hostel details (Super Admin only)
 */
export const updateHostelController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = createHostelSchema.parse(req.body);
    const hostel = await updateHostel(id, validatedData.name, validatedData.location);
    res.json({ message: 'Hostel updated successfully', hostel });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to update hostel' });
  }
};

/**
 * DELETE /hostels/:id
 * Delete a hostel (Super Admin only)
 */
export const deleteHostelController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await deleteHostel(id);
    res.json({ message: 'Hostel deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete hostel' });
  }
};

