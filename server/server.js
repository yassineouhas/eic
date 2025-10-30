// server/server.js
require('dotenv').config();
const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json()); // To parse JSON request bodies

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  decimalNumbers: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Test connection
app.get('/api', (req, res) => {
  res.json({ message: 'Hello from the EIC backend!' });
});

// TODO: Add API endpoints for projects, tasks, etc.

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});







// --- PROJECTS API ---

// GET all projects
app.get('/api/projects', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT * FROM projects');
      res.json(rows);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Database query failed' });
    }
  });
  
  // POST a new project
  app.post('/api/projects', async (req, res) => {
      try {
          const { id, clientName, projectName, startDate, endDate, description, niveau } = req.body;
          let result;
          if (id) {
            [result] = await pool.query(
              'INSERT INTO projects (id, clientName, projectName, startDate, endDate, description, niveau) VALUES (?, ?, ?, ?, ?, ?, ?)',
              [id, clientName, projectName, startDate, endDate, description, niveau]
            );
          } else {
            [result] = await pool.query(
              'INSERT INTO projects (clientName, projectName, startDate, endDate, description, niveau) VALUES (?, ?, ?, ?, ?, ?)',
              [clientName, projectName, startDate, endDate, description, niveau]
            );
          }
          const newProjectId = id || result.insertId;
          const [newProject] = await pool.query('SELECT * FROM projects WHERE id = ?', [newProjectId]);
          res.status(201).json(newProject[0]);
      } catch (error) {
          console.error(error);
          res.status(500).json({ error: 'Failed to create project' });
      }
  });
  // PUT update project
  app.put('/api/projects/:id', async (req, res) => {
    try {
      const id = req.params.id;
      const { clientName, projectName, startDate, endDate, description, niveau } = req.body;
      await pool.query(
        'UPDATE projects SET clientName=?, projectName=?, startDate=?, endDate=?, description=?, niveau=? WHERE id=?',
        [clientName, projectName, startDate, endDate, description, niveau, id]
      );
      const [rows] = await pool.query('SELECT * FROM projects WHERE id=?', [id]);
      if (!rows[0]) return res.status(404).json({ error: 'Not found' });
      res.json(rows[0]);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to update project' });
    }
  });
  // DELETE project
  app.delete('/api/projects/:id', async (req, res) => {
    try {
      const id = req.params.id;
      await pool.query('DELETE FROM projects WHERE id=?', [id]);
      res.status(204).end();
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: 'Failed to delete project' });
    }
  });
  
  // You would continue this pattern for PUT (update) and DELETE,
  // and for all other resources (sub-projects, tasks, hours, etc.)

// --- USERS & AUTH API ---
// GET all users (without password hash)
app.get('/api/users', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, role, email, status FROM users');
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Database query failed' });
  }
});

// Create user (signup). Default status: pending
app.post('/api/users', async (req, res) => {
  try {
    const { id, name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'name, email, and password are required' });
    }
    const password_hash = await bcrypt.hash(password, 10);
    const userId = id || `user${Date.now()}`;
    await pool.query(
      'INSERT INTO users (id, name, role, email, password_hash, status) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, name, role || 'user', email, password_hash, 'pending']
    );
    const [rows] = await pool.query('SELECT id, name, role, email, status FROM users WHERE id=?', [userId]);
    res.status(201).json(rows[0]);
  } catch (error) {
    console.error(error);
    if (error && error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
});

// Update user (admin): name, role, status, password
app.put('/api/users/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, role, status, password } = req.body;
    let passwordClause = '';
    const params = [name, role, status];
    if (password) {
      const hash = await bcrypt.hash(password, 10);
      passwordClause = ', password_hash=?';
      params.push(hash);
    }
    params.push(id);
    await pool.query(`UPDATE users SET name=?, role=?, status=?${passwordClause} WHERE id=?`, params);
    const [rows] = await pool.query('SELECT id, name, role, email, status FROM users WHERE id=?', [id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

// Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'email and password are required' });
    const [rows] = await pool.query('SELECT id, name, role, email, status, password_hash FROM users WHERE email=?', [email]);
    let user = rows[0];
    if (!user) return res.status(401).json({ error: 'Invalid credentials' });
    // Bootstrap: if user has no password yet, set it now
    if (!user.password_hash) {
      const newHash = await bcrypt.hash(password, 10);
      await pool.query('UPDATE users SET password_hash=? WHERE id=?', [newHash, user.id]);
      user.password_hash = newHash;
      // Optionally auto-activate admin on first login
      if (user.role === 'admin' && user.status !== 'active') {
        await pool.query('UPDATE users SET status="active" WHERE id=?', [user.id]);
        user.status = 'active';
      }
    }
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
    if (user.status !== 'active') return res.status(403).json({ error: 'Account not active' });
    const { password_hash, ...safe } = user;
    res.json(safe);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Change password
app.post('/api/users/:id/change-password', async (req, res) => {
  try {
    const { id } = req.params;
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'currentPassword and newPassword are required' });
    }
    const [rows] = await pool.query('SELECT id, password_hash FROM users WHERE id=?', [id]);
    const user = rows[0];
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user.password_hash) {
      const ok = await bcrypt.compare(currentPassword, user.password_hash);
      if (!ok) return res.status(401).json({ error: 'Current password incorrect' });
    }
    const newHash = await bcrypt.hash(newPassword, 10);
    await pool.query('UPDATE users SET password_hash=? WHERE id=?', [newHash, id]);
    return res.json({ success: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// --- SUB-PROJECTS API ---
app.get('/api/sub-projects', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM sub_projects');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database query failed' });
  }
});
app.post('/api/sub-projects', async (req, res) => {
  try {
    const { id, name, projectId, description } = req.body;
    let result;
    if (id) {
      [result] = await pool.query(
        'INSERT INTO sub_projects (id, name, projectId, description) VALUES (?, ?, ?, ?)',
        [id, name, projectId, description]
      );
    } else {
      [result] = await pool.query(
        'INSERT INTO sub_projects (name, projectId, description) VALUES (?, ?, ?)',
        [name, projectId, description]
      );
    }
    const newId = id || result.insertId;
    const [rows] = await pool.query('SELECT * FROM sub_projects WHERE id=?', [newId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to create sub-project' });
  }
});
app.put('/api/sub-projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, projectId, description } = req.body;
    await pool.query('UPDATE sub_projects SET name=?, projectId=?, description=? WHERE id=?', [name, projectId, description, id]);
    const [rows] = await pool.query('SELECT * FROM sub_projects WHERE id=?', [id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to update sub-project' });
  }
});
app.delete('/api/sub-projects/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM sub_projects WHERE id=?', [id]);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete sub-project' });
  }
});

// --- TASKS API ---
app.get('/api/tasks', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM tasks');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database query failed' });
  }
});
app.post('/api/tasks', async (req, res) => {
  try {
    const { id, name, identifier, codification, projectId, subProjectId, status, description } = req.body;
    let result;
    if (id) {
      [result] = await pool.query(
        'INSERT INTO tasks (id, name, identifier, codification, projectId, subProjectId, status, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, name, identifier, codification, projectId, subProjectId, status, description]
      );
    } else {
      [result] = await pool.query(
        'INSERT INTO tasks (name, identifier, codification, projectId, subProjectId, status, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [name, identifier, codification, projectId, subProjectId, status, description]
      );
    }
    const newId = id || result.insertId;
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id=?', [newId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to create task' });
  }
});
app.put('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, identifier, codification, projectId, subProjectId, status, description } = req.body;
    await pool.query('UPDATE tasks SET name=?, identifier=?, codification=?, projectId=?, subProjectId=?, status=?, description=? WHERE id=?',
      [name, identifier, codification, projectId, subProjectId, status, description, id]);
    const [rows] = await pool.query('SELECT * FROM tasks WHERE id=?', [id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to update task' });
  }
});
app.delete('/api/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM tasks WHERE id=?', [id]);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// --- HOURS ENTRIES API ---
app.get('/api/hours-entries', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM hours_entries');
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database query failed' });
  }
});
app.post('/api/hours-entries', async (req, res) => {
  try {
    const { id, projectId, subProjectId, taskId, userId, indice, hoursSpent, description, date, numero, workItem, prevu, planchesA0, dateDiffusion, tempsPrevu, tempsControle } = req.body;
    let result;
    if (id) {
      [result] = await pool.query(
        'INSERT INTO hours_entries (id, projectId, subProjectId, taskId, userId, indice, hoursSpent, description, date, numero, workItem, prevu, planchesA0, dateDiffusion, tempsPrevu, tempsControle) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, projectId, subProjectId, taskId, userId, indice, hoursSpent, description, date, numero, workItem, prevu, planchesA0, dateDiffusion, tempsPrevu, tempsControle]
      );
    } else {
      [result] = await pool.query(
        'INSERT INTO hours_entries (projectId, subProjectId, taskId, userId, indice, hoursSpent, description, date, numero, workItem, prevu, planchesA0, dateDiffusion, tempsPrevu, tempsControle) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [projectId, subProjectId, taskId, userId, indice, hoursSpent, description, date, numero, workItem, prevu, planchesA0, dateDiffusion, tempsPrevu, tempsControle]
      );
    }
    const newId = id || result.insertId;
    const [rows] = await pool.query('SELECT * FROM hours_entries WHERE id=?', [newId]);
    res.status(201).json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to create hours entry' });
  }
});
app.put('/api/hours-entries/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { projectId, subProjectId, taskId, userId, indice, hoursSpent, description, date, numero, workItem, prevu, planchesA0, dateDiffusion, tempsPrevu, tempsControle } = req.body;
    await pool.query('UPDATE hours_entries SET projectId=?, subProjectId=?, taskId=?, userId=?, indice=?, hoursSpent=?, description=?, date=?, numero=?, workItem=?, prevu=?, planchesA0=?, dateDiffusion=?, tempsPrevu=?, tempsControle=? WHERE id=?',
      [projectId, subProjectId, taskId, userId, indice, hoursSpent, description, date, numero, workItem, prevu, planchesA0, dateDiffusion, tempsPrevu, tempsControle, id]);
    const [rows] = await pool.query('SELECT * FROM hours_entries WHERE id=?', [id]);
    if (!rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(rows[0]);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to update hours entry' });
  }
});
app.delete('/api/hours-entries/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM hours_entries WHERE id=?', [id]);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete hours entry' });
  }
});

// --- LEAVES API ---
app.get('/api/leaves', async (req, res) => {
  try {
    const [requests] = await pool.query('SELECT * FROM leave_requests');
    const [days] = await pool.query('SELECT * FROM leave_days');
    const byReq = new Map();
    requests.forEach((r) => byReq.set(r.id, { ...r, days: [] }));
    days.forEach((d) => {
      const req = byReq.get(d.leaveRequestId);
      if (req) req.days.push({ date: d.date, type: d.type, period: d.period });
    });
    res.json(Array.from(byReq.values()));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Database query failed' });
  }
});
app.post('/api/leaves', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { id, userId, userName, days, startDate, endDate, numberOfDays, reason, status, requestDate, reviewedBy, reviewedAt, adminComment } = req.body;
    await conn.beginTransaction();
    let result;
    if (id) {
      [result] = await conn.query(
        'INSERT INTO leave_requests (id, userId, userName, startDate, endDate, numberOfDays, reason, status, requestDate, reviewedBy, reviewedAt, adminComment) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [id, userId, userName, startDate, endDate, numberOfDays, reason, status, requestDate, reviewedBy, reviewedAt, adminComment]
      );
    } else {
      [result] = await conn.query(
        'INSERT INTO leave_requests (userId, userName, startDate, endDate, numberOfDays, reason, status, requestDate, reviewedBy, reviewedAt, adminComment) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, userName, startDate, endDate, numberOfDays, reason, status, requestDate, reviewedBy, reviewedAt, adminComment]
      );
    }
    const leaveRequestId = id || result.insertId;
    if (Array.isArray(days)) {
      for (const d of days) {
        await conn.query('INSERT INTO leave_days (leaveRequestId, date, type, period) VALUES (?, ?, ?, ?)', [leaveRequestId, d.date, d.type, d.period || null]);
      }
    }
    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM leave_requests WHERE id=?', [leaveRequestId]);
    res.status(201).json({ ...rows[0], days });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    res.status(500).json({ error: 'Failed to create leave request' });
  } finally {
    conn.release();
  }
});
app.put('/api/leaves/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { userId, userName, days, startDate, endDate, numberOfDays, reason, status, requestDate, reviewedBy, reviewedAt, adminComment } = req.body;
    await conn.beginTransaction();
    await conn.query('UPDATE leave_requests SET userId=?, userName=?, startDate=?, endDate=?, numberOfDays=?, reason=?, status=?, requestDate=?, reviewedBy=?, reviewedAt=?, adminComment=? WHERE id=?',
      [userId, userName, startDate, endDate, numberOfDays, reason, status, requestDate, reviewedBy, reviewedAt, adminComment, id]);
    await conn.query('DELETE FROM leave_days WHERE leaveRequestId=?', [id]);
    if (Array.isArray(days)) {
      for (const d of days) {
        await conn.query('INSERT INTO leave_days (leaveRequestId, date, type, period) VALUES (?, ?, ?, ?)', [id, d.date, d.type, d.period || null]);
      }
    }
    await conn.commit();
    const [rows] = await pool.query('SELECT * FROM leave_requests WHERE id=?', [id]);
    res.json({ ...rows[0], days });
  } catch (e) {
    await conn.rollback();
    console.error(e);
    res.status(500).json({ error: 'Failed to update leave request' });
  } finally {
    conn.release();
  }
});
app.delete('/api/leaves/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query('DELETE FROM leave_requests WHERE id=?', [id]);
    res.status(204).end();
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: 'Failed to delete leave request' });
  }
});
