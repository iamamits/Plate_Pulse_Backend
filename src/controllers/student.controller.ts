import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { createStudent, deleteStudent, getStudentsByHostel } from '../services/student.service';
import { z } from 'zod';

// Validation schema
const createStudentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email format'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  hostel_id: z.string().uuid('Invalid hostel ID'),
});

/**
 * POST /students
 * Create a new student (Hostel Admin only)
 */
export const createStudentController = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createStudentSchema.parse(req.body);

    // Hostel admin can only create students for their own hostel
    if (req.user?.role === 1 && req.user.hostel_id !== validatedData.hostel_id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot create student for other hostel' });
    }

    const student = await createStudent(
      validatedData.name,
      validatedData.email,
      validatedData.password,
      validatedData.hostel_id
    );

    res.status(201).json({ message: 'Student created successfully', student });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create student' });
  }
};

/**
 * DELETE /students/:id
 * Delete a student (Hostel Admin only)
 */
export const deleteStudentController = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await deleteStudent(id, req.user?.hostel_id);
    res.json({ message: 'Student deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to delete student' });
  }
};

/**
 * GET /students?hostel_id=
 * Get all students for a hostel (Hostel Admin only)
 */
export const getStudentsController = async (req: AuthRequest, res: Response) => {
  try {
    const hostel_id = req.query.hostel_id as string || req.user?.hostel_id;

    if (!hostel_id) {
      return res.status(400).json({ error: 'Hostel ID is required' });
    }

    // Hostel admin can only view students from their own hostel
    if (req.user?.role === 1 && req.user.hostel_id !== hostel_id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const students = await getStudentsByHostel(hostel_id);
    res.json({ students });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch students' });
  }
};

