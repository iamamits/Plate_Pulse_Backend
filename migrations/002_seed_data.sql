-- Seed data for PlatePulse
-- Note: Passwords are hashed with bcrypt (salt rounds: 10)
-- Default password for all seeded users: "password123"

-- Insert hostels
INSERT INTO hostels (id, name, location) VALUES
  ('00000000-0000-0000-0000-000000000001', 'North Hostel', 'Campus North'),
  ('00000000-0000-0000-0000-000000000002', 'South Hostel', 'Campus South'),
  ('00000000-0000-0000-0000-000000000003', 'East Hostel', 'Campus East')
ON CONFLICT (id) DO NOTHING;

-- Insert Super Admin
-- Password: password123 (hashed with bcrypt, salt rounds: 10)
-- Hash: $2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy
INSERT INTO users (id, name, email, password, role, hostel_id) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Super Admin', 'superadmin@platepulse.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 0, NULL)
ON CONFLICT (email) DO NOTHING;

-- Insert Hostel Admins
-- Password: password123 (hashed with bcrypt, salt rounds: 10)
INSERT INTO users (id, name, email, password, role, hostel_id) VALUES
  ('20000000-0000-0000-0000-000000000001', 'North Hostel Admin', 'admin.north@platepulse.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 1, '00000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000002', 'South Hostel Admin', 'admin.south@platepulse.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 1, '00000000-0000-0000-0000-000000000002')
ON CONFLICT (email) DO NOTHING;

-- Insert Students
-- Password: password123 (hashed with bcrypt, salt rounds: 10)
INSERT INTO users (id, name, email, password, role, hostel_id) VALUES
  ('30000000-0000-0000-0000-000000000001', 'John Doe', 'john.doe@student.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 2, '00000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000002', 'Jane Smith', 'jane.smith@student.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 2, '00000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000003', 'Bob Johnson', 'bob.johnson@student.com', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 2, '00000000-0000-0000-0000-000000000002')
ON CONFLICT (email) DO NOTHING;

-- Insert sample menu items
INSERT INTO menu (hostel_id, day, meal_type, items) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Monday', 'breakfast', 'Poha, Tea, Bread'),
  ('00000000-0000-0000-0000-000000000001', 'Monday', 'lunch', 'Rice, Dal, Vegetable Curry, Roti'),
  ('00000000-0000-0000-0000-000000000001', 'Monday', 'dinner', 'Rice, Dal, Chicken Curry, Roti, Salad'),
  ('00000000-0000-0000-0000-000000000001', 'Tuesday', 'breakfast', 'Upma, Coffee, Toast'),
  ('00000000-0000-0000-0000-000000000001', 'Tuesday', 'lunch', 'Rice, Dal, Paneer Curry, Roti'),
  ('00000000-0000-0000-0000-000000000001', 'Tuesday', 'dinner', 'Rice, Dal, Fish Curry, Roti, Salad')
ON CONFLICT DO NOTHING;

-- Insert sample reviews
INSERT INTO reviews (student_id, hostel_id, meal_date, rating, text, sentiment) VALUES
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '2024-01-15', 4, 'The food was really good today! Especially loved the chicken curry.', 0.7),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', '2024-01-15', 3, 'Food was okay, but could be better. The dal was a bit bland.', 0.1),
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', '2024-01-16', 5, 'Excellent meal today! Everything was perfect and delicious.', 0.9),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', '2024-01-15', 2, 'Not satisfied with today''s meal. The food was cold and tasteless.', -0.6)
ON CONFLICT DO NOTHING;

