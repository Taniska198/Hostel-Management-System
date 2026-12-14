const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const bcrypt = require('bcryptjs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../frontend')));

const dbPath = process.env.VERCEL
  ? path.join('/tmp', 'hostel.db')
  : path.join(__dirname, 'hostel.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('SQLite connection error:', err.message);
  else console.log(`Connected to SQLite3 database at: ${dbPath}`);
});

db.serialize(() => {
  // 1. Users (Auth)
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    email_or_id TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin', 'student')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // 2. Students
  db.run(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    roll_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    dept TEXT NOT NULL,
    room TEXT NOT NULL,
    phone TEXT,
    fee_status TEXT DEFAULT 'Pending',
    attendance TEXT DEFAULT 'Present'
  )`);

  // 3. Rooms
  db.run(`CREATE TABLE IF NOT EXISTS rooms (
    number TEXT PRIMARY KEY,
    block TEXT NOT NULL,
    category TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    occupied INTEGER NOT NULL
  )`);

  // 4. Fees
  db.run(`CREATE TABLE IF NOT EXISTS fees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    receipt TEXT UNIQUE NOT NULL,
    student_name TEXT NOT NULL,
    room TEXT NOT NULL,
    amount INTEGER NOT NULL,
    due_date TEXT NOT NULL,
    status TEXT DEFAULT 'Pending',
    paid_date TEXT DEFAULT '—'
  )`);

  // 5. Complaints
  db.run(`CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_id TEXT UNIQUE NOT NULL,
    student_name TEXT NOT NULL,
    room TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT DEFAULT 'Open',
    created_date TEXT NOT NULL
  )`);

  // 6. Visitors
  db.run(`CREATE TABLE IF NOT EXISTS visitors (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    visitor_name TEXT NOT NULL,
    relation TEXT NOT NULL,
    visiting_student TEXT NOT NULL,
    in_time TEXT NOT NULL,
    out_time TEXT DEFAULT '—',
    status TEXT DEFAULT 'Inside Campus'
  )`);

  // 7. Notices
  db.run(`CREATE TABLE IF NOT EXISTS notices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    tag TEXT NOT NULL,
    body TEXT NOT NULL,
    posted_date TEXT NOT NULL
  )`);

  // 8. Staff
  db.run(`CREATE TABLE IF NOT EXISTS staff (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    shift TEXT NOT NULL,
    phone TEXT NOT NULL
  )`);

  // 9. Activities Log
  db.run(`CREATE TABLE IF NOT EXISTS activities (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    message TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Seed Default Users
  db.get(`SELECT COUNT(*) AS count FROM users`, (err, row) => {
    if (row && row.count === 0) {
      const adminHash = bcrypt.hashSync('admin123', 10);
      const studentHash = bcrypt.hashSync('student123', 10);
      db.run(`INSERT INTO users (full_name, email_or_id, password_hash, role) VALUES (?, ?, ?, ?)`,
        ['Chief Warden', 'warden@college.edu', adminHash, 'admin']);
      db.run(`INSERT INTO users (full_name, email_or_id, password_hash, role) VALUES (?, ?, ?, ?)`,
        ['Rohan Chatterjee', 'CSE-2026-041', studentHash, 'student']);
    }
  });

  // Seed Students
  db.get(`SELECT COUNT(*) AS count FROM students`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO students (roll_id, name, dept, room, phone, fee_status, attendance) VALUES (?, ?, ?, ?, ?, ?, ?)`);
      stmt.run('CSE-2026-041', 'Rohan Chatterjee', 'CSE (3rd Yr)', 'B-104', '98301 44210', 'Paid', 'Present');
      stmt.run('ECE-2026-019', 'Sneha Mukherjee', 'ECE (2nd Yr)', 'G-201', '98742 11904', 'Pending', 'Present');
      stmt.run('IT-2026-088', 'Arjun Verma', 'IT (3rd Yr)', 'B-108', '91234 88712', 'Paid', 'Absent');
      stmt.run('CSD-2026-012', 'Priyanka Das', 'CSD (3rd Yr)', 'G-205', '90071 55390', 'Pending', 'Present');
      stmt.run('ME-2025-054', 'Kabir Sharma', 'ME (4th Yr)', 'B-210', '98311 77621', 'Paid', 'Present');
      stmt.finalize();
    }
  });

  // Seed Rooms
  db.get(`SELECT COUNT(*) AS count FROM rooms`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO rooms (number, block, category, capacity, occupied) VALUES (?, ?, ?, ?, ?)`);
      stmt.run('B-104', 'Boys Block A', 'Double Sharing', 2, 2);
      stmt.run('B-108', 'Boys Block A', 'Single AC', 1, 1);
      stmt.run('B-210', 'Boys Block B', 'Triple Sharing', 3, 2);
      stmt.run('G-201', 'Girls Block A', 'Double Sharing', 2, 1);
      stmt.run('G-205', 'Girls Block A', 'Single Non-AC', 1, 0);
      stmt.finalize();
    }
  });

  // Seed Fees
  db.get(`SELECT COUNT(*) AS count FROM fees`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO fees (receipt, student_name, room, amount, due_date, status, paid_date) VALUES (?, ?, ?, ?, ?, ?, ?)`);
      stmt.run('REC-8841', 'Rohan Chatterjee', 'B-104', 18500, '2026-12-01', 'Paid', '2026-11-28');
      stmt.run('REC-8842', 'Sneha Mukherjee', 'G-201', 18500, '2026-12-10', 'Pending', '—');
      stmt.run('REC-8843', 'Arjun Verma', 'B-108', 24000, '2026-12-01', 'Paid', '2026-11-30');
      stmt.run('REC-8844', 'Priyanka Das', 'G-205', 15000, '2026-12-12', 'Pending', '—');
      stmt.finalize();
    }
  });

  // Seed Complaints
  db.get(`SELECT COUNT(*) AS count FROM complaints`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO complaints (ticket_id, student_name, room, category, description, status, created_date) VALUES (?, ?, ?, ?, ?, ?, ?)`);
      stmt.run('CMP-101', 'Rohan Chatterjee', 'B-104', 'Wi-Fi / Network', 'Router on 1st floor corridor dropping packets after 10 PM.', 'In Progress', '2026-12-09');
      stmt.run('CMP-102', 'Sneha Mukherjee', 'G-201', 'Plumbing', 'Washbasin tap leaking continuously.', 'Open', '2026-12-10');
      stmt.run('CMP-103', 'Kabir Sharma', 'B-210', 'Electrical', 'Tube light flickering near study desk.', 'Resolved', '2026-12-07');
      stmt.finalize();
    }
  });

  // Seed Visitors
  db.get(`SELECT COUNT(*) AS count FROM visitors`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO visitors (visitor_name, relation, visiting_student, in_time, out_time, status) VALUES (?, ?, ?, ?, ?, ?)`);
      stmt.run('Subhash Chatterjee', 'Father', 'Rohan Chatterjee (B-104)', '10:15 AM', '12:30 PM', 'Checked Out');
      stmt.run('Meera Mukherjee', 'Mother', 'Sneha Mukherjee (G-201)', '04:10 PM', '—', 'Inside Campus');
      stmt.finalize();
    }
  });

  // Seed Notices
  db.get(`SELECT COUNT(*) AS count FROM notices`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO notices (title, tag, body, posted_date) VALUES (?, ?, ?, ?)`);
      stmt.run('Winter Vacation Hostel Gate Timings', 'Important', 'Main hostel gates will close at 9:30 PM starting December 15. Night out passes must be approved 24 hours prior.', '2026-12-10');
      stmt.run('Mess Menu Revision for January', 'Mess', 'Student mess committee representatives are requested to submit menu feedback by Friday evening.', '2026-12-08');
      stmt.finalize();
    }
  });

  // Seed Staff
  db.get(`SELECT COUNT(*) AS count FROM staff`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO staff (name, role, shift, phone) VALUES (?, ?, ?, ?)`);
      stmt.run('Dr. A. K. Banerjee', 'Chief Warden', 'Day (9 AM – 6 PM)', '98300 11223');
      stmt.run('Sunita Devi', 'Girls Hostel Matron', 'Full-time Resident', '98300 44556');
      stmt.run('Ramesh Yadav', 'Security Supervisor', 'Night (8 PM – 8 AM)', '98300 77889');
      stmt.finalize();
    }
  });

  // Seed Activities
  db.get(`SELECT COUNT(*) AS count FROM activities`, (err, row) => {
    if (row && row.count === 0) {
      const stmt = db.prepare(`INSERT INTO activities (message) VALUES (?)`);
      stmt.run('Sneha Mukherjee raised plumbing ticket #CMP-102');
      stmt.run('Visitor Meera Mukherjee checked in at Girls Block gate');
      stmt.run('Fee receipt #REC-8843 verified for Arjun Verma');
      stmt.run('Room G-205 inspected and marked available for allocation');
      stmt.finalize();
    }
  });
});

function logActivity(message) {
  db.run(`INSERT INTO activities (message) VALUES (?)`, [message]);
}

/* ==================== HEALTH CHECK ==================== */

app.get('/api/health', (req, res) => {
  db.get(`SELECT sqlite_version() AS version`, (err, row) => {
    if (err) return res.status(500).json({ status: 'error' });
    res.json({ status: 'connected', engine: `SQLite v${row.version}`, database: 'hostel.db' });
  });
});

/* ==================== AUTH ROUTES ==================== */

app.post('/api/register', (req, res) => {
  const { full_name, email_or_id, password, role } = req.body;
  if (!full_name || !email_or_id || !password || !role) {
    return res.status(400).json({ error: 'All fields are required.' });
  }
  const hash = bcrypt.hashSync(password, 10);
  db.run(
    `INSERT INTO users (full_name, email_or_id, password_hash, role) VALUES (?, ?, ?, ?)`,
    [full_name, email_or_id, hash, role],
    function (err) {
      if (err) {
        if (err.message.includes('UNIQUE')) {
          return res.status(409).json({ error: 'Email or Roll ID is already registered.' });
        }
        return res.status(500).json({ error: 'Registration failed.' });
      }

      if (role === 'student') {
        db.run(
          `INSERT OR IGNORE INTO students (roll_id, name, dept, room, phone, fee_status, attendance) VALUES (?, ?, ?, ?, ?, 'Pending', 'Present')`,
          [email_or_id, full_name, 'B.Tech (New)', 'Unassigned', '—']
        );
      }

      logActivity(`New ${role} account registered in SQLite: ${full_name} (${email_or_id})`);
      res.status(201).json({
        user: { id: this.lastID, full_name, email_or_id, role }
      });
    }
  );
});

app.post('/api/login', (req, res) => {
  const { email_or_id, password, role } = req.body;
  db.get(`SELECT * FROM users WHERE email_or_id = ? AND role = ?`, [email_or_id, role], (err, user) => {
    if (err) return res.status(500).json({ error: 'Server error.' });
    if (!user) return res.status(401).json({ error: 'No account found with this ID and role.' });
    if (!bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid password.' });
    }
    res.json({
      user: { id: user.id, full_name: user.full_name, email_or_id: user.email_or_id, role: user.role }
    });
  });
});
// Reset Password Route
app.post('/api/reset-password', (req, res) => {
  const { email_or_id, role, new_password } = req.body;
  if (!email_or_id || !role || !new_password) {
    return res.status(400).json({ error: 'All fields are required to reset password.' });
  }
  if (new_password.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  db.get(`SELECT * FROM users WHERE email_or_id = ? AND role = ?`, [email_or_id, role], (err, user) => {
    if (err) return res.status(500).json({ error: 'Database error.' });
    if (!user) return res.status(404).json({ error: 'No account found with this ID and role.' });

    const newHash = bcrypt.hashSync(new_password, 10);
    db.run(
      `UPDATE users SET password_hash = ? WHERE id = ?`,
      [newHash, user.id],
      function (updateErr) {
        if (updateErr) return res.status(500).json({ error: 'Failed to update password.' });
        logActivity(`Password reset completed for ${user.full_name} (${email_or_id})`);
        res.json({ message: 'Password updated successfully. You can now sign in.' });
      }
    );
  });
});
/*  DASHBOARD SUMMARY  */

app.get('/api/dashboard', (req, res) => {
  db.all(`SELECT * FROM students`, [], (err, students) => {
    db.all(`SELECT * FROM rooms`, [], (err, rooms) => {
      db.all(`SELECT * FROM fees`, [], (err, fees) => {
        db.all(`SELECT * FROM activities ORDER BY id DESC LIMIT 6`, [], (err, activities) => {
          res.json({ students: students || [], rooms: rooms || [], fees: fees || [], activities: activities || [] });
        });
      });
    });
  });
});

/* ==================== STUDENTS CRUD ==================== */

app.get('/api/students', (req, res) => {
  db.all(`SELECT * FROM students ORDER BY id DESC`, [], (err, rows) => {
    res.json(rows || []);
  });
});

app.post('/api/students', (req, res) => {
  const { name, dept, room, phone } = req.body;
  const roll_id = 'STU-' + Math.floor(106 + Math.random() * 890);
  db.run(
    `INSERT INTO students (roll_id, name, dept, room, phone) VALUES (?, ?, ?, ?, ?)`,
    [roll_id, name, dept || 'B.Tech', room, phone || '—'],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`New student ${name} (${roll_id}) added to Room ${room}`);
      res.status(201).json({ id: this.lastID, roll_id, name, dept, room, phone });
    }
  );
});

app.put('/api/students/:id', (req, res) => {
  const { name, dept, room, phone, fee_status } = req.body;
  db.run(
    `UPDATE students SET name = ?, dept = ?, room = ?, phone = ?, fee_status = ? WHERE id = ?`,
    [name, dept, room, phone, fee_status, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`Updated student record for ${name}`);
      res.json({ updated: this.changes });
    }
  );
});

app.delete('/api/students/:id', (req, res) => {
  db.run(`DELETE FROM students WHERE id = ?`, [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    logActivity(`Removed student record #${req.params.id}`);
    res.json({ deleted: this.changes });
  });
});

/* ==================== ROOMS & ALLOCATION ==================== */

app.get('/api/rooms', (req, res) => {
  db.all(`SELECT * FROM rooms ORDER BY number ASC`, [], (err, rows) => {
    res.json(rows || []);
  });
});

app.post('/api/rooms', (req, res) => {
  const { number, block, category, capacity } = req.body;
  db.run(
    `INSERT INTO rooms (number, block, category, capacity, occupied) VALUES (?, ?, ?, ?, 0)`,
    [number, block, category, Number(capacity)],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`Added new room ${number} (${category}) in ${block}`);
      res.status(201).json({ number });
    }
  );
});

app.post('/api/rooms/allocate', (req, res) => {
  const { student_id, room_number } = req.body;
  db.get(`SELECT * FROM rooms WHERE number = ?`, [room_number], (err, room) => {
    if (!room || room.occupied >= room.capacity) {
      return res.status(400).json({ error: 'Room is unavailable or full.' });
    }
    db.get(`SELECT * FROM students WHERE id = ?`, [student_id], (err, student) => {
      if (!student) return res.status(404).json({ error: 'Student not found.' });
      db.run(`UPDATE students SET room = ? WHERE id = ?`, [room_number, student_id]);
      db.run(`UPDATE rooms SET occupied = occupied + 1 WHERE number = ?`, [room_number]);
      logActivity(`Allocated ${student.name} to Room ${room_number}`);
      res.json({ message: 'Room allocated' });
    });
  });
});

/* ==================== FEES ==================== */

app.get('/api/fees', (req, res) => {
  db.all(`SELECT * FROM fees ORDER BY id DESC`, [], (err, rows) => {
    res.json(rows || []);
  });
});

app.post('/api/fees', (req, res) => {
  const { student_name, room, amount, due_date } = req.body;
  const receipt = 'REC-' + Math.floor(8850 + Math.random() * 1100);
  db.run(
    `INSERT INTO fees (receipt, student_name, room, amount, due_date, status, paid_date) VALUES (?, ?, ?, ?, ?, 'Pending', '—')`,
    [receipt, student_name, room, Number(amount), due_date],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`Generated fee invoice ${receipt} (₹${amount}) for ${student_name}`);
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.put('/api/fees/:id/pay', (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  db.run(`UPDATE fees SET status = 'Paid', paid_date = ? WHERE id = ?`, [today, req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    logActivity(`Fee invoice #${req.params.id} marked as Paid`);
    res.json({ updated: this.changes });
  });
});

/* ==================== COMPLAINTS ==================== */

app.get('/api/complaints', (req, res) => {
  db.all(`SELECT * FROM complaints ORDER BY id DESC`, [], (err, rows) => {
    res.json(rows || []);
  });
});

app.post('/api/complaints', (req, res) => {
  const { student_name, room, category, description } = req.body;
  const ticket_id = 'CMP-' + Math.floor(105 + Math.random() * 890);
  const created_date = new Date().toISOString().split('T')[0];
  db.run(
    `INSERT INTO complaints (ticket_id, student_name, room, category, description, status, created_date) VALUES (?, ?, ?, ?, ?, 'Open', ?)`,
    [ticket_id, student_name, room, category, description, created_date],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`Complaint ${ticket_id} submitted by ${student_name} (${room})`);
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.put('/api/complaints/:id/resolve', (req, res) => {
  db.run(`UPDATE complaints SET status = 'Resolved' WHERE id = ?`, [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    logActivity(`Resolved maintenance ticket #${req.params.id}`);
    res.json({ updated: this.changes });
  });
});

/* ==================== ATTENDANCE ==================== */

app.put('/api/attendance/:id/toggle', (req, res) => {
  db.get(`SELECT attendance FROM students WHERE id = ?`, [req.params.id], (err, row) => {
    if (!row) return res.status(404).json({ error: 'Student not found' });
    const nextStatus = row.attendance === 'Present' ? 'Absent' : 'Present';
    db.run(`UPDATE students SET attendance = ? WHERE id = ?`, [nextStatus, req.params.id], () => {
      res.json({ attendance: nextStatus });
    });
  });
});

/* ==================== VISITORS ==================== */

app.get('/api/visitors', (req, res) => {
  db.all(`SELECT * FROM visitors ORDER BY id DESC`, [], (err, rows) => {
    res.json(rows || []);
  });
});

app.post('/api/visitors', (req, res) => {
  const { visitor_name, relation, visiting_student } = req.body;
  const in_time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  db.run(
    `INSERT INTO visitors (visitor_name, relation, visiting_student, in_time, out_time, status) VALUES (?, ?, ?, ?, '—', 'Inside Campus')`,
    [visitor_name, relation, visiting_student, in_time],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`Visitor ${visitor_name} checked in to meet ${visiting_student}`);
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.put('/api/visitors/:id/checkout', (req, res) => {
  const out_time = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  db.run(
    `UPDATE visitors SET out_time = ?, status = 'Checked Out' WHERE id = ?`,
    [out_time, req.params.id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

/* ==================== NOTICES & STAFF ==================== */

app.get('/api/notices', (req, res) => {
  db.all(`SELECT * FROM notices ORDER BY id DESC`, [], (err, rows) => {
    res.json(rows || []);
  });
});

app.post('/api/notices', (req, res) => {
  const { title, tag, body } = req.body;
  const posted_date = new Date().toISOString().split('T')[0];
  db.run(
    `INSERT INTO notices (title, tag, body, posted_date) VALUES (?, ?, ?, ?)`,
    [title, tag || 'General', body, posted_date],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`Posted new notice: "${title}"`);
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.get('/api/staff', (req, res) => {
  db.all(`SELECT * FROM staff ORDER BY id ASC`, [], (err, rows) => {
    res.json(rows || []);
  });
});

app.post('/api/staff', (req, res) => {
  const { name, role, shift, phone } = req.body;
  db.run(
    `INSERT INTO staff (name, role, shift, phone) VALUES (?, ?, ?, ?)`,
    [name, role, shift, phone],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      logActivity(`Added staff member: ${name} (${role})`);
      res.status(201).json({ id: this.lastID });
    }
  );
});

app.listen(PORT, () => {
  console.log(`DormDesk Full-Stack Server running at http://localhost:${PORT}`);
});