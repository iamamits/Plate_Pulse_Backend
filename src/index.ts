import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth';
import hostelRoutes from './routes/hostels';
import studentRoutes from './routes/students';
import menuRoutes from './routes/menu';
import reviewRoutes from './routes/reviews';
import aiRoutes from './routes/ai';
import adminRoutes from './routes/admin';

dotenv.config();

const app = express();
import pool from "./config/database";

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// DB Test Route (must be here)
app.get("/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");
    res.json({ status: "connected", time: result.rows[0].now });
  } catch (err: any) {
    res.status(500).json({ status: "error", error: err.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'PlatePulse API is running' });
});

// Routes
app.use('/auth', authRoutes);
app.use('/hostels', hostelRoutes);
app.use('/students', studentRoutes);
app.use('/menu', menuRoutes);
app.use('/reviews', reviewRoutes);
app.use('/ai', aiRoutes);
app.use('/admin', adminRoutes);

// Error handling middleware
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

app.listen(PORT, () => {
  console.log(`🚀 PlatePulse API running on port ${PORT}`);
});
