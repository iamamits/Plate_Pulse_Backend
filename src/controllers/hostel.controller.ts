import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { createHostel, getAllHostels } from '../services/hostel.service';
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

