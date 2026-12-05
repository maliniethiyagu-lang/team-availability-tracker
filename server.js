const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const dbPath = path.join(__dirname, 'availability.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      department TEXT NOT NULL DEFAULT 'Engineering',
      status_note TEXT NOT NULL DEFAULT 'Ready to collaborate',
      is_available INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.get('SELECT COUNT(*) AS count FROM users', (err, row) => {
    if (!err && row.count === 0) {
      const seed = db.prepare(
        'INSERT INTO users (name, role, department, status_note, is_available) VALUES (?, ?, ?, ?, ?)'
      );
      seed.run('Aarav Nair', 'Frontend Lead', 'Engineering', 'Working on UI sprint', 1);
      seed.run('Diya Krishnan', 'Backend Architect', 'Engineering', 'API & DB optimization', 1);
      seed.run('Rohan Verma', 'Product Designer', 'Design', 'In design critique until 4 PM', 0);
      seed.run('Meera Sundaram', 'QA Automation Engineer', 'Quality', 'Running release regression', 1);
      seed.run('Karthik Raj', 'DevOps Engineer', 'Infrastructure', 'Out for lunch break', 0);
      seed.run('Ananya Sharma', 'Product Manager', 'Product', 'Available for quick syncs', 1);
      seed.finalize();
    }
  });
});

const formatUser = (row) => ({
  ...row,
  is_available: Boolean(row.is_available),
});

app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users ORDER BY id ASC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows.map(formatUser));
  });
});

app.post('/api/users', (req, res) => {
  const { name, role, department = 'Engineering', status_note = 'Available now', is_available = true } = req.body;
  if (!name || !role) {
    return res.status(400).json({ error: 'Name and role are required' });
  }

  const dbVal = is_available ? 1 : 0;
  db.run(
    'INSERT INTO users (name, role, department, status_note, is_available, updated_at) VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
    [name.trim(), role.trim(), department.trim(), status_note.trim(), dbVal],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.get('SELECT * FROM users WHERE id = ?', [this.lastID], (getErr, row) => {
        if (getErr) return res.status(500).json({ error: getErr.message });
        res.status(201).json(formatUser(row));
      });
    }
  );
});

app.patch('/api/users/:id/availability', (req, res) => {
  const { id } = req.params;
  const { is_available, status_note } = req.body;

  if (typeof is_available !== 'boolean') {
    return res.status(400).json({ error: 'is_available must be a boolean' });
  }

  const dbVal = is_available ? 1 : 0;
  const noteToSet =
    typeof status_note === 'string' && status_note.trim().length > 0
      ? status_note.trim()
      : is_available
      ? 'Available for tasks'
      : 'Currently away';

  db.run(
    'UPDATE users SET is_available = ?, status_note = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [dbVal, noteToSet, id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'User not found' });

      db.get('SELECT * FROM users WHERE id = ?', [id], (getErr, row) => {
        if (getErr) return res.status(500).json({ error: getErr.message });
        res.json(formatUser(row));
      });
    }
  );
});

app.patch('/api/users/bulk-status', (req, res) => {
  const { is_available } = req.body;
  if (typeof is_available !== 'boolean') {
    return res.status(400).json({ error: 'is_available must be a boolean' });
  }

  const dbVal = is_available ? 1 : 0;
  const defaultNote = is_available ? 'Available for tasks' : 'Team offline / away';

  db.run(
    'UPDATE users SET is_available = ?, status_note = ?, updated_at = CURRENT_TIMESTAMP',
    [dbVal, defaultNote],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      db.all('SELECT * FROM users ORDER BY id ASC', [], (getErr, rows) => {
        if (getErr) return res.status(500).json({ error: getErr.message });
        res.json(rows.map(formatUser));
      });
    }
  );
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Team Availability API running on http://localhost:${PORT}`);
});
