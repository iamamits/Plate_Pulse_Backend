import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { 
  createHostelAdmin, 
  getAllHostelAdmins, 
  getUserCountsByRole, 
  createSuperAdmin, 
  getAllSuperAdmins, 
  resetHostelAdminPassword,
  resetSuperAdminPassword,
  updateHostelAdmin,
  updateSuperAdmin,
  deleteHostelAdmin,
  deleteSuperAdmin
} from '../services/admin.service';
import { z } from 'zod';

// Validation schema
const createAdminSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  hostel_id: z.string().uuid('Invalid hostel ID'),
});

/**
 * POST /admin/hostel-admin
 * Create a new hostel admin (Super Admin only)
 */
export const createHostelAdminController = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createAdminSchema.parse(req.body);
    const admin = await createHostelAdmin(
      validatedData.name,
      validatedData.email,
      validatedData.password,
      validatedData.hostel_id
    );
    res.status(201).json({ message: 'Hostel admin created successfully', admin });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create hostel admin' });
  }
};

/**
 * GET /admin/hostel-admins
 * Get all hostel admins (Super Admin only)
 */
export const getAllHostelAdminsController = async (req: AuthRequest, res: Response) => {
  try {
    const admins = await getAllHostelAdmins();
    res.json({ admins });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch hostel admins' });
  }
};

/**
 * POST /admin/super-admin
 * Create a new super admin (Super Admin only)
 */
export const createSuperAdminController = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createAdminSchema.pick({ name: true, email: true, password: true }).parse(req.body);
    const admin = await createSuperAdmin(
      validatedData.name,
      validatedData.email,
      validatedData.password
    );
    res.status(201).json({ message: 'Super admin created successfully', admin });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create super admin' });
  }
};

/**
 * GET /admin/super-admins
 * Get all super admins (Super Admin only)
 */
export const getAllSuperAdminsController = async (req: AuthRequest, res: Response) => {
  try {
    const admins = await getAllSuperAdmins();
    res.json({ admins });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch super admins' });
  }
};

/**
 * GET /admin/stats
 * Get system statistics (Super Admin only)
 */
export const getSystemStatsController = async (req: AuthRequest, res: Response) => {
  try {
    const userCounts = await getUserCountsByRole();
    const stats = {
      superAdmins: 0,
      hostelAdmins: 0,
      students: 0,
    };

    userCounts.forEach((row: any) => {
      if (row.role === 0) stats.superAdmins = parseInt(row.count);
      else if (row.role === 1) stats.hostelAdmins = parseInt(row.count);
      else if (row.role === 2) stats.students = parseInt(row.count);
    });

    res.json({ stats });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch system stats' });
  }
};

/**
 * POST /admin/hostel-admin/:id/reset-password
 * Reset hostel admin password (Super Admin only)
 */
export const resetHostelAdminPasswordController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    await resetHostelAdminPassword(id, new_password);
    res.json({ message: 'Password reset successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to reset password' });
  }
};

/**
 * POST /admin/super-admin/:id/reset-password
 * Reset super admin password (Super Admin only)
 */
export const resetSuperAdminPasswordController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    await resetSuperAdminPassword(id, new_password);
    res.json({ message: 'Password reset successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to reset password' });
  }
};

/**
 * PUT /admin/hostel-admin/:id
 * Update hostel admin (Super Admin only)
 */
export const updateHostelAdminController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = createAdminSchema.pick({ name: true, email: true, hostel_id: true }).partial().parse(req.body);

    const admin = await updateHostelAdmin(
      id,
      validatedData.name || '',
      validatedData.email || '',
      validatedData.hostel_id
    );
    res.json({ message: 'Hostel admin updated successfully', admin });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to update hostel admin' });
  }
};

/**
 * PUT /admin/super-admin/:id
 * Update super admin (Super Admin only)
 */
export const updateSuperAdminController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const validatedData = createAdminSchema.pick({ name: true, email: true }).parse(req.body);

    const admin = await updateSuperAdmin(id, validatedData.name, validatedData.email);
    res.json({ message: 'Super admin updated successfully', admin });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to update super admin' });
  }
};

/**
 * DELETE /admin/hostel-admin/:id
 * Delete hostel admin (Super Admin only)
 */
export const deleteHostelAdminController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await deleteHostelAdmin(id);
    res.json({ message: 'Hostel admin deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete hostel admin' });
  }
};

/**
 * DELETE /admin/super-admin/:id
 * Delete super admin (Super Admin only)
 */
export const deleteSuperAdminController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await deleteSuperAdmin(id);
    res.json({ message: 'Super admin deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete super admin' });
  }
};

