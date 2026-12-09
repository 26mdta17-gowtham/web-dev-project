-- ============================================================
-- SoleStyle: Database Initialization & Sample Data
-- Suitable for pasting into Beekeeper Studio or running via CLI
-- ============================================================

-- 1. Create and select the database
CREATE DATABASE IF NOT EXISTS solestyle
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE solestyle;

-- 2. Create Users table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  shipping_address TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id INT NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user_sessions_expiry (expires_at),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Create Products table
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id VARCHAR(50) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL,
  colorway VARCHAR(100) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  featured BOOLEAN DEFAULT FALSE,
  frames INT DEFAULT 1,
  dir VARCHAR(50) DEFAULT NULL,
  image VARCHAR(100) DEFAULT NULL,
  tagline VARCHAR(255) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  specs JSON DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Create Orders table
CREATE TABLE orders (
  id VARCHAR(100) PRIMARY KEY,
  customer_name VARCHAR(150) NOT NULL,
  customer_email VARCHAR(150) NOT NULL,
  shipping_address TEXT DEFAULT NULL,
  city VARCHAR(100) DEFAULT NULL,
  zip VARCHAR(20) DEFAULT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  payment_status ENUM('pending', 'paid', 'failed') DEFAULT 'paid',
  razorpay_payment_id VARCHAR(100) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Create Order Items table
CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id VARCHAR(100) NOT NULL,
  product_id VARCHAR(50) NOT NULL,
  size VARCHAR(10) NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  price DECIMAL(10, 2) NOT NULL,
  customization JSON DEFAULT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- ============================================================
-- Sample Data: Insert Products
-- ============================================================
INSERT INTO products (id, name, category, colorway, price, featured, frames, dir, image, tagline, description, specs) VALUES
(
  'aether',
  'Aether Runner',
  'Performance Running',
  'Bone / Charcoal',
  189.00,
  TRUE,
  8,
  'aether',
  NULL,
  'Weightless propulsion for the long haul.',
  'A featherlight engineered knit upper wraps the foot while a sculpted energy-return midsole turns every stride into forward momentum. Built for runners who never stop.',
  JSON_ARRAY(
    JSON_ARRAY('Weight', '248 g'),
    JSON_ARRAY('Drop', '8 mm'),
    JSON_ARRAY('Upper', 'Engineered knit'),
    JSON_ARRAY('Midsole', 'PEBA energy foam')
  )
),
(
  'onyx',
  'Onyx Court',
  'Court / Lifestyle',
  'Triple Black',
  215.00,
  TRUE,
  8,
  'onyx',
  NULL,
  'Minimalism, cut in premium leather.',
  'Full-grain matte leather, tonal stitching and a whisper-quiet cup sole. A blank-canvas silhouette that reads as sharp on the court as it does under a suit.',
  JSON_ARRAY(
    JSON_ARRAY('Weight', '372 g'),
    JSON_ARRAY('Upper', 'Full-grain leather'),
    JSON_ARRAY('Lining', 'Vegetable-tanned'),
    JSON_ARRAY('Sole', 'Vulcanised rubber')
  )
),
(
  'sierra',
  'Sierra Trail',
  'Trail',
  'Sand / Gum',
  205.00,
  TRUE,
  8,
  'sierra',
  NULL,
  'Grip the wild, look refined doing it.',
  'Water-resistant suede and ripstop meet an aggressive gum-rubber lug pattern. Rugged traction with a heritage finish that belongs on the trail and in the city.',
  JSON_ARRAY(
    JSON_ARRAY('Weight', '318 g'),
    JSON_ARRAY('Drop', '10 mm'),
    JSON_ARRAY('Upper', 'Suede / ripstop'),
    JSON_ARRAY('Outsole', '4 mm gum lugs')
  )
),
(
  'cloud',
  'Cloud Lite',
  'Everyday',
  'Heather Grey',
  145.00,
  FALSE,
  1,
  NULL,
  'cloud.png',
  'Your softest daily driver.',
  'A plush heather-knit upper over a pillowy foam base. Slip it on for the commute, keep it on all day.',
  JSON_ARRAY(
    JSON_ARRAY('Weight', '262 g'),
    JSON_ARRAY('Upper', 'Recycled knit'),
    JSON_ARRAY('Midsole', 'Soft EVA')
  )
),
(
  'meridian',
  'Meridian Low',
  'Lifestyle',
  'Off White',
  165.00,
  FALSE,
  1,
  NULL,
  'meridian.png',
  'The clean white sneaker, perfected.',
  'Smooth off-white leather on a slim, low-profile sole. Understated, versatile and endlessly wearable.',
  JSON_ARRAY(
    JSON_ARRAY('Weight', '298 g'),
    JSON_ARRAY('Upper', 'Premium leather'),
    JSON_ARRAY('Sole', 'Slim rubber')
  )
),
(
  'vega',
  'Vega Mid',
  'Lifestyle',
  'Cream / Charcoal',
  175.00,
  FALSE,
  1,
  NULL,
  'vega.png',
  'Heritage mid-top, modern comfort.',
  'Cream canvas and nubuck with a vintage gum sole. A timeless mid-cut that pairs with everything.',
  JSON_ARRAY(
    JSON_ARRAY('Weight', '340 g'),
    JSON_ARRAY('Upper', 'Canvas / nubuck'),
    JSON_ARRAY('Sole', 'Gum rubber')
  )
);

-- ============================================================
-- Sample Data: Insert Demo Order
-- ============================================================
INSERT INTO orders (id, customer_name, customer_email, shipping_address, city, zip, total_amount, payment_status, razorpay_payment_id)
VALUES (
  'ord_demo_1001',
  'Alex Morgan',
  'alex@example.com',
  '123 Market St',
  'Portland',
  '97201',
  404.00,
  'paid',
  'pay_fake_rzp_893274'
);

INSERT INTO order_items (order_id, product_id, size, quantity, price) VALUES
('ord_demo_1001', 'aether', '10', 1, 189.00),
('ord_demo_1001', 'onyx', '10.5', 1, 215.00);

-- ============================================================
-- Verification Queries (Run these to inspect data in Beekeeper)
-- ============================================================

-- View all shoes:
SELECT id, name, category, colorway, price, featured FROM products;

-- View orders with items breakdown:
SELECT 
  o.id AS order_id,
  o.customer_name,
  o.customer_email,
  o.total_amount,
  o.payment_status,
  o.razorpay_payment_id,
  p.name AS shoe_name,
  oi.size,
  oi.quantity,
  oi.price
FROM orders o
JOIN order_items oi ON o.id = oi.order_id
JOIN products p ON oi.product_id = p.id;
