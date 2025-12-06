import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { createStudent, deleteStudent, getStudentsByHostel, resetStudentPassword, updateStudentStatus, updateStudent, createBulkStudents } from '../services/student.service';
import { uploadToCloudflare } from '../services/cloudflare.service';
import pool from '../config/database';
import { z } from 'zod';
import * as XLSX from 'xlsx';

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
 * GET /students?hostel_id=&page=&limit=
 * Get all students for a hostel with pagination (Hostel Admin only)
 */
export const getStudentsController = async (req: AuthRequest, res: Response) => {
  try {
    const hostel_id = req.query.hostel_id as string || req.user?.hostel_id;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = (page - 1) * limit;

    if (!hostel_id) {
      return res.status(400).json({ error: 'Hostel ID is required' });
    }

    // Hostel admin can only view students from their own hostel
    if (req.user?.role === 1 && req.user.hostel_id !== hostel_id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const students = await getStudentsByHostel(hostel_id, limit, offset);
    const allStudents = await getStudentsByHostel(hostel_id); // Get total count
    
    res.json({ 
      students,
      pagination: {
        page,
        limit,
        total: allStudents.length,
        totalPages: Math.ceil(allStudents.length / limit),
      }
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch students' });
  }
};

/**
 * POST /students/:id/reset-password
 * Reset student password (Hostel Admin only)
 */
export const resetStudentPasswordController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can reset passwords' });
    }

    const { id } = req.params;
    const { new_password } = req.body;

    if (!new_password || new_password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    await resetStudentPassword(id, new_password, req.user.hostel_id || '');
    res.json({ message: 'Password reset successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to reset password' });
  }
};

/**
 * PUT /students/:id
 * Update student details (Hostel Admin only)
 */
export const updateStudentController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can update students' });
    }

    const { id } = req.params;
    const validatedData = createStudentSchema.pick({ name: true, email: true }).parse(req.body);

    const student = await updateStudent(id, validatedData.name, validatedData.email, req.user.hostel_id || '');
    res.json({ message: 'Student updated successfully', student });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to update student' });
  }
};

/**
 * POST /students/:id/photo
 * Upload student photo (Hostel Admin only)
 */
export const uploadStudentPhotoController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can upload photos' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Photo file is required' });
    }

    const { id } = req.params;

    // Verify student belongs to admin's hostel
    const student = await pool.query(
      'SELECT hostel_id FROM users WHERE id = $1 AND role = $2',
      [id, 2] // Role.STUDENT = 2
    );

    if (student.rows.length === 0) {
      return res.status(404).json({ error: 'Student not found' });
    }

    if (student.rows[0].hostel_id !== req.user.hostel_id) {
      return res.status(403).json({ error: 'Unauthorized: Student does not belong to your hostel' });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed' });
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (req.file.size > maxSize) {
      return res.status(400).json({ error: 'File size too large. Maximum size is 5MB' });
    }

    // Generate unique filename
    const fileExtension = req.file.originalname.split('.').pop() || 'jpg';
    const filename = `students/${id}-${Date.now()}.${fileExtension}`;

    // Upload to Cloudflare
    let photoUrl: string;
    try {
      photoUrl = await uploadToCloudflare(
        req.file.buffer,
        filename,
        req.file.mimetype
      );
    } catch (uploadError: any) {
      console.error('Cloudflare upload error:', uploadError);
      return res.status(500).json({ 
        error: `Failed to upload to Cloudflare: ${uploadError.message}`,
        details: uploadError.message 
      });
    }

    // Update student photo_url in database
    await pool.query(
      'UPDATE users SET photo_url = $1 WHERE id = $2',
      [photoUrl, id]
    );

    res.json({ message: 'Photo uploaded successfully', photo_url: photoUrl });
  } catch (error: any) {
    console.error('Photo upload error:', error);
    res.status(500).json({ error: error.message || 'Failed to upload photo' });
  }
};

/**
 * PATCH /students/:id/suspend
 * Suspend or activate a student (Hostel Admin only)
 */
export const suspendStudentController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can suspend students' });
    }

    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== 'boolean') {
      return res.status(400).json({ error: 'is_active must be a boolean' });
    }

    await updateStudentStatus(id, is_active, req.user.hostel_id || '');
    res.json({ message: `Student ${is_active ? 'activated' : 'suspended'} successfully` });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to update student status' });
  }
};

/**
 * POST /students/bulk
 * Create multiple students from array (Hostel Admin only)
 */
export const createBulkStudentsController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can create students' });
    }

    const bulkSchema = z.object({
      hostel_id: z.string().uuid('Invalid hostel ID'),
      students: z.array(z.object({
        name: z.string().min(1, 'Name is required'),
        email: z.string().email('Invalid email format'),
        password: z.string().min(6, 'Password must be at least 6 characters'),
      })),
    });

    const validatedData = bulkSchema.parse(req.body);

    if (req.user.hostel_id !== validatedData.hostel_id) {
      return res.status(403).json({ error: 'Unauthorized: Cannot create students for other hostel' });
    }

    const result = await createBulkStudents(validatedData.students, validatedData.hostel_id);
    res.status(201).json({
      message: `${result.created.length} students created successfully${result.failed.length > 0 ? `, ${result.failed.length} failed` : ''}`,
      created: result.created,
      failed: result.failed,
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors[0].message });
    }
    res.status(500).json({ error: error.message || 'Failed to create students' });
  }
};

/**
 * POST /students/import-excel
 * Import students from Excel file (Hostel Admin only)
 */
export const importExcelStudentsController = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.user || req.user.role !== 1) {
      return res.status(403).json({ error: 'Unauthorized: Only hostel admins can import students' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'Excel file is required' });
    }

    // Parse Excel file
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet);

    // Validate and transform data
    const students: Array<{ name: string; email: string; password: string }> = [];
    const errors: Array<{ row: number; error: string }> = [];

    data.forEach((row: any, index: number) => {
      const rowNum = index + 2; // +2 because index is 0-based and Excel has header row
      
      try {
        const name = String(row['Name'] || row['name'] || '').trim();
        const email = String(row['Email'] || row['email'] || '').trim();
        const password = String(row['Password'] || row['password'] || '').trim();

        if (!name) {
          errors.push({ row: rowNum, error: 'Name is required' });
          return;
        }
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          errors.push({ row: rowNum, error: 'Valid email is required' });
          return;
        }
        if (!password || password.length < 6) {
          errors.push({ row: rowNum, error: 'Password must be at least 6 characters' });
          return;
        }

        students.push({ name, email, password });
      } catch (error: any) {
        errors.push({ row: rowNum, error: error.message || 'Invalid row data' });
      }
    });

    if (students.length === 0) {
      return res.status(400).json({ error: 'No valid students found in Excel file', errors });
    }

    // Create students in bulk
    const result = await createBulkStudents(students, req.user.hostel_id || '');

    // Combine validation errors with creation errors
    const allFailed = [
      ...errors.map(e => ({ email: `Row ${e.row}`, error: e.error })),
      ...result.failed,
    ];

    res.status(201).json({
      message: `${result.created.length} students imported successfully${allFailed.length > 0 ? `, ${allFailed.length} failed` : ''}`,
      created: result.created,
      failed: allFailed,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to import students' });
  }
};

/**
 * GET /students/template
 * Download Excel template for student import
 */
export const downloadTemplateController = async (req: AuthRequest, res: Response) => {
  try {
    // Create sample data
    const sampleData = [
      { Name: 'John Doe', Email: 'john.doe@example.com', Password: 'password123' },
      { Name: 'Jane Smith', Email: 'jane.smith@example.com', Password: 'password123' },
      { Name: 'Bob Johnson', Email: 'bob.johnson@example.com', Password: 'password123' },
    ];

    // Create workbook
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(sampleData);
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');

    // Generate buffer
    const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

    // Set headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=students_template.xlsx');

    // Send file
    res.send(buffer);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to generate template' });
  }
};

