require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { promisify } = require('util');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
const scrypt = promisify(crypto.scrypt);
const SESSION_COOKIE = 'solestyle_session';
const SESSION_MAX_AGE = 7 * 24 * 60 * 60;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, '.')));

function readSessionToken(req) {
  const cookie = (req.headers.cookie || '').split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return cookie ? decodeURIComponent(cookie.slice(SESSION_COOKIE.length + 1)) : null;
}

function setSessionCookie(req, res, token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${SESSION_MAX_AGE}${secure}`);
}

async function createSession(pool, userId, req, res) {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  await pool.query(
    'INSERT INTO user_sessions (token_hash, user_id, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? SECOND))',
    [tokenHash, userId, SESSION_MAX_AGE]
  );
  setSessionCookie(req, res, token);
}

async function requireAuth(req, res, next) {
  const pool = db.getPool();
  const token = readSessionToken(req);
  if (!pool) return res.status(503).json({ error: 'Database is unavailable.' });
  if (!token) return res.status(401).json({ error: 'Please log in to continue.' });

  try {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const [rows] = await pool.query(
      'SELECT user_id FROM user_sessions WHERE token_hash = ? AND expires_at > NOW() LIMIT 1',
      [tokenHash]
    );
    if (!rows.length) return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
    req.userId = rows[0].user_id;
    next();
  } catch (err) {
    console.error('Failed to verify user session:', err.message);
    res.status(500).json({ error: 'Could not verify your session.' });
  }
}

app.post('/api/auth/signup', async (req, res) => {
  const pool = db.getPool();
  if (!pool) return res.status(503).json({ error: 'Database is unavailable.' });

  const firstName = String(req.body.firstName || '').trim();
  const lastName = String(req.body.lastName || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const shippingAddress = String(req.body.shippingAddress || '').trim();

  if (!firstName || !lastName || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || !shippingAddress) {
    return res.status(400).json({ error: 'Please provide valid account details.' });
  }

  try {
    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = `${salt}:${(await scrypt(password, salt, 64)).toString('hex')}`;
    const [result] = await pool.query(
      'INSERT INTO users (first_name, last_name, email, password_hash, shipping_address) VALUES (?, ?, ?, ?, ?)',
      [firstName, lastName, email, passwordHash, shippingAddress]
    );
    await createSession(pool, result.insertId, req, res);
    res.status(201).json({ user: { id: result.insertId, firstName, lastName, email } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'An account with that email already exists.' });
    console.error('Failed to create user:', err.message);
    res.status(500).json({ error: 'Could not create account.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const pool = db.getPool();
  if (!pool) return res.status(503).json({ error: 'Database is unavailable.' });

  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

  try {
    const [rows] = await pool.query(
      'SELECT id, first_name, last_name, email, password_hash FROM users WHERE email = ? LIMIT 1',
      [email]
    );
    if (!rows.length) return res.status(401).json({ error: 'Email or password is incorrect.' });

    const user = rows[0];
    const [salt, storedHash] = user.password_hash.split(':');
    const passwordHash = await scrypt(password, salt, 64);
    const expectedHash = Buffer.from(storedHash, 'hex');
    if (passwordHash.length !== expectedHash.length || !crypto.timingSafeEqual(passwordHash, expectedHash)) {
      return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    await createSession(pool, user.id, req, res);
    res.json({ user: { id: user.id, firstName: user.first_name, lastName: user.last_name, email: user.email } });
  } catch (err) {
    console.error('Failed to log in user:', err.message);
    res.status(500).json({ error: 'Could not log in.' });
  }
});

app.get('/api/auth/session', requireAuth, async (req, res) => {
  try {
    const [rows] = await db.getPool().query(
      'SELECT id, first_name, last_name, email FROM users WHERE id = ? LIMIT 1',
      [req.userId]
    );
    if (!rows.length) return res.status(401).json({ error: 'Please log in to continue.' });
    const user = rows[0];
    res.json({ user: { id: user.id, firstName: user.first_name, lastName: user.last_name, email: user.email } });
  } catch (err) {
    console.error('Failed to load user session:', err.message);
    res.status(500).json({ error: 'Could not load your session.' });
  }
});

app.post('/api/auth/logout', async (req, res) => {
  const pool = db.getPool();
  const token = readSessionToken(req);
  if (pool && token) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await pool.query('DELETE FROM user_sessions WHERE token_hash = ?', [tokenHash]);
  }
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0`);
  res.json({ success: true });
});

// Optional API Routes
app.post('/api/checkout', requireAuth, (req, res) => {
  // Mock Razorpay Order Creation
  const { amount } = req.body;
  if (!amount) {
    return res.status(400).json({ error: 'Amount is required' });
  }

  // Simulate Razorpay order creation response
  res.json({
    id: `order_${Math.random().toString(36).substr(2, 9)}`,
    amount: amount,
    currency: 'USD'
  });
});

app.post('/api/orders', requireAuth, async (req, res) => {
  const pool = db.getPool();
  const { id, customer_name, customer_email, shipping_address, city, zip, total_amount, payment_id, items } = req.body;

  if (!pool) {
    return res.json({ success: true, note: 'Database not connected (optional mode)' });
  }

  try {
    await pool.query(
      'INSERT INTO orders (id, customer_name, customer_email, shipping_address, city, zip, total_amount, payment_status, razorpay_payment_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, customer_name, customer_email, shipping_address, city, zip, total_amount, 'paid', payment_id]
    );

    if (Array.isArray(items)) {
      for (const item of items) {
        await pool.query(
          'INSERT INTO order_items (order_id, product_id, size, quantity, price, customization) VALUES (?, ?, ?, ?, ?, ?)',
          [id, item.id, String(item.size), item.qty, item.price, item.customization ? JSON.stringify(item.customization) : null]
        );
      }
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Failed to save order to MySQL:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Fallback to index.html for SPA-like behavior if needed
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
