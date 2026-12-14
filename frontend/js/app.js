const API_BASE = 'https://hostel-management-system-yn36.onrender.com/api';
const currentUser = JSON.parse(localStorage.getItem('hms_user'));

if (!currentUser) {
  window.location.href = 'index.html';
}

let activeRole = currentUser.role || 'admin';
let currentView = activeRole === 'admin' ? 'dashboard' : 'student-home';
let cachedStudents = [];

const ADMIN_NAV = [
  { group: 'Overview', items: [
    { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard' },
    { id: 'reports', label: 'Reports & Analytics', icon: 'bar-chart-2' }
  ]},
  { group: 'Operations', items: [
    { id: 'students', label: 'Student Management', icon: 'users' },
    { id: 'rooms', label: 'Room Management', icon: 'bed-double' },
    { id: 'fees', label: 'Fee Management', icon: 'indian-rupee' },
    { id: 'attendance', label: 'Attendance', icon: 'calendar-check' }
  ]},
  { group: 'Campus & Desk', items: [
    { id: 'complaints', label: 'Complaints', icon: 'message-square-warning' },
    { id: 'visitors', label: 'Visitor Management', icon: 'user-check' },
    { id: 'notices', label: 'Notice Board', icon: 'megaphone' },
    { id: 'staff', label: 'Hostel Staff', icon: 'shield' }
  ]},
  { group: 'Account', items: [
    { id: 'settings', label: 'Profile & Settings', icon: 'settings' },
    { id: 'help', label: 'Contact & Help', icon: 'help-circle' }
  ]}
];

const STUDENT_NAV = [
  { group: 'Resident Portal', items: [
    { id: 'student-home', label: 'Student Dashboard', icon: 'home' },
    { id: 'fees', label: 'Fee Details & Status', icon: 'indian-rupee' },
    { id: 'complaints', label: 'Submit Complaint', icon: 'message-square-warning' },
    { id: 'notices', label: 'Notice Board', icon: 'megaphone' },
    { id: 'settings', label: 'Profile & Settings', icon: 'settings' },
    { id: 'help', label: 'Contact & Help', icon: 'help-circle' }
  ]}
];

document.addEventListener('DOMContentLoaded', async () => {
  document.getElementById('currentDate').textContent = new Date().toLocaleDateString('en-IN', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
  });
  document.getElementById('loggedUserBadge').textContent = `${currentUser.full_name} (${currentUser.email_or_id})`;

  try {
    const health = await axios.get(`${API_BASE}/health`);
    document.getElementById('dbStatusBadge').textContent = `● ${health.data.engine} (${health.data.database})`;
  } catch (e) {
    const badge = document.getElementById('dbStatusBadge');
    badge.className = 'badge badge-danger';
    badge.textContent = '● SQLite Offline';
  }

  renderSidebar();
  renderView(currentView);
});

function logoutUser() {
  localStorage.removeItem('hms_user');
  window.location.href = 'index.html';
}

function switchPortalRole() {
  activeRole = activeRole === 'admin' ? 'student' : 'admin';
  currentView = activeRole === 'admin' ? 'dashboard' : 'student-home';
  renderSidebar();
  renderView(currentView);
}

function renderSidebar() {
  document.getElementById('roleSubtitle').textContent = activeRole === 'admin' ? 'Warden Console' : 'Student Portal';
  const navGroups = activeRole === 'admin' ? ADMIN_NAV : STUDENT_NAV;
  document.getElementById('sidebarNav').innerHTML = navGroups.map(g => `
    <div class="nav-group-label">${g.group}</div>
    ${g.items.map(item => `
      <button class="nav-item ${currentView === item.id ? 'active' : ''}" onclick="renderView('${item.id}')">
        <i data-lucide="${item.icon}" width="16"></i>
        <span>${item.label}</span>
      </button>
    `).join('')}
  `).join('');
  lucide.createIcons();
}

async function renderView(viewId) {
  currentView = viewId;
  document.getElementById('sidebar').classList.remove('open');
  renderSidebar();
  const container = document.getElementById('viewContainer');
  const titleEl = document.getElementById('pageTitle');

  try {
    if (viewId === 'dashboard') {
      titleEl.textContent = 'Dashboard Overview';
      const { data } = await axios.get(`${API_BASE}/dashboard`);
      const availableRooms = data.rooms.filter(r => r.occupied < r.capacity).length;
      const pendingFees = data.fees.filter(f => f.status === 'Pending').reduce((s, f) => s + f.amount, 0);

      container.innerHTML = `
        <div class="kpi-grid">
          <div class="card"><div class="kpi-label">Total Students</div><div class="kpi-value">${data.students.length}</div><div class="kpi-meta">Fetched from SQLite</div></div>
          <div class="card"><div class="kpi-label">Total Rooms</div><div class="kpi-value">${data.rooms.length}</div><div class="kpi-meta">Boys & Girls Blocks</div></div>
          <div class="card"><div class="kpi-label">Available Rooms</div><div class="kpi-value">${availableRooms}</div><div class="kpi-meta">Open bed vacancies</div></div>
          <div class="card"><div class="kpi-label">Pending Fees</div><div class="kpi-value">₹${pendingFees.toLocaleString('en-IN')}</div><div class="kpi-meta">${data.fees.filter(f => f.status === 'Pending').length} pending invoices</div></div>
        </div>

        <div class="split-grid">
          <div class="card">
            <h3 style="font-size:14.5px; margin-bottom:14px;">Room Capacity vs Occupancy</h3>
            <canvas id="dashChart" height="145"></canvas>
          </div>
          <div class="card">
            <h3 style="font-size:14.5px; margin-bottom:14px;">Recent Activities</h3>
            <ul style="list-style:none; display:flex; flex-direction:column; gap:11px;">
              ${data.activities.map(a => `<li style="font-size:13px; padding-bottom:9px; border-bottom:1px solid var(--border-color); color:var(--text-secondary);">• ${a.message}</li>`).join('')}
            </ul>
          </div>
        </div>
      `;

      new Chart(document.getElementById('dashChart'), {
        type: 'bar',
        data: {
          labels: data.rooms.map(r => r.number),
          datasets: [
            { label: 'Occupied', data: data.rooms.map(r => r.occupied), backgroundColor: '#0f766e' },
            { label: 'Capacity', data: data.rooms.map(r => r.capacity), backgroundColor: '#e2e8f0' }
          ]
        },
        options: { responsive: true, scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } } }
      });
    }

    else if (viewId === 'student-home') {
      titleEl.textContent = 'Student Dashboard';
      const { data } = await axios.get(`${API_BASE}/dashboard`);
      const profile = data.students.find(s =>
        s.roll_id.toLowerCase() === currentUser.email_or_id.toLowerCase() ||
        s.name.toLowerCase() === currentUser.full_name.toLowerCase()
      ) || data.students[0];

      container.innerHTML = `
        <div class="kpi-grid">
          <div class="card"><div class="kpi-label">Allocated Room</div><div class="kpi-value">${profile ? profile.room : 'Unassigned'}</div><div class="kpi-meta">Residential Wing</div></div>
          <div class="card"><div class="kpi-label">Fee Status</div><div class="kpi-value">${profile ? profile.fee_status : 'Pending'}</div><div class="kpi-meta">Current Semester</div></div>
          <div class="card"><div class="kpi-label">Today's Roll-Call</div><div class="kpi-value">${profile ? profile.attendance : 'Present'}</div><div class="kpi-meta">Hostel Attendance</div></div>
        </div>
        <div class="card">
          <h3 style="font-size:15px; margin-bottom:8px;">Welcome, ${currentUser.full_name}</h3>
          <p style="color:var(--text-secondary); margin-bottom:16px;">Account ID: ${currentUser.email_or_id} • Department: ${profile ? profile.dept : 'B.Tech'}</p>
          <div style="display:flex; gap:10px; flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="renderView('complaints')">Submit Maintenance Complaint</button>
            <button class="btn btn-outline" onclick="renderView('fees')">Check Fee History</button>
            <button class="btn btn-outline" onclick="renderView('notices')">View Notice Board</button>
          </div>
        </div>
      `;
    }

    else if (viewId === 'students') {
      titleEl.textContent = 'Student Management';
      const { data } = await axios.get(`${API_BASE}/students`);
      cachedStudents = data;

      container.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:16px; gap:12px; flex-wrap:wrap;">
          <input type="text" class="input" style="max-width:300px;" placeholder="Filter by name, ID, or room..." onkeyup="filterStudentTable(this.value)" />
          <button class="btn btn-primary" onclick="openAddStudentModal()">+ Add Student</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Roll ID</th><th>Name</th><th>Department</th><th>Room</th><th>Fee Status</th><th>Actions</th></tr></thead>
            <tbody id="studentTableBody">${buildStudentRows(cachedStudents)}</tbody>
          </table>
        </div>
      `;
    }

    else if (viewId === 'rooms') {
      titleEl.textContent = 'Room Management';
      const [roomsRes, studentsRes] = await Promise.all([
        axios.get(`${API_BASE}/rooms`),
        axios.get(`${API_BASE}/students`)
      ]);
      cachedStudents = studentsRes.data;

      container.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:16px; gap:10px; flex-wrap:wrap;">
          <p style="color:var(--text-secondary);">Manage room categories, capacity, and live bed allocations.</p>
          <div style="display:flex; gap:8px;">
            <button class="btn btn-outline" onclick="openAddRoomModal()">+ Add Room</button>
            <button class="btn btn-primary" onclick="openAllocateRoomModal(${JSON.stringify(roomsRes.data).replace(/"/g, '&quot;')})">Allocate Room</button>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Room No.</th><th>Block</th><th>Category</th><th>Occupancy</th><th>Availability</th></tr></thead>
            <tbody>
              ${roomsRes.data.map(r => {
                const full = r.occupied >= r.capacity;
                return `<tr>
                  <td><strong>${r.number}</strong></td>
                  <td>${r.block}</td>
                  <td>${r.category}</td>
                  <td>${r.occupied} / ${r.capacity} Beds</td>
                  <td><span class="badge ${full ? 'badge-danger' : 'badge-success'}">${full ? 'Full' : 'Available'}</span></td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    else if (viewId === 'fees') {
      titleEl.textContent = 'Fee Management';
      const { data } = await axios.get(`${API_BASE}/fees`);
      container.innerHTML = `
        ${activeRole === 'admin' ? `<div style="margin-bottom:16px; text-align:right;"><button class="btn btn-primary" onclick="openAddFeeModal()">+ Generate Fee Invoice</button></div>` : ''}
        <div class="table-wrap">
          <table>
            <thead><tr><th>Receipt</th><th>Student</th><th>Room</th><th>Amount</th><th>Due Date</th><th>Status</th><th>Payment History / Action</th></tr></thead>
            <tbody>
              ${data.map(f => `<tr>
                <td><strong>${f.receipt}</strong></td>
                <td>${f.student_name}</td>
                <td>${f.room}</td>
                <td>₹${f.amount.toLocaleString('en-IN')}</td>
                <td>${f.due_date}</td>
                <td><span class="badge ${f.status === 'Paid' ? 'badge-success' : 'badge-warn'}">${f.status}</span></td>
                <td>
                  ${f.status === 'Pending' && activeRole === 'admin'
                    ? `<button class="btn btn-outline" onclick="markFeePaid(${f.id})">Mark Paid</button>`
                    : `<span style="color:var(--text-secondary); font-size:12.5px;">${f.status === 'Paid' ? 'Paid on ' + f.paid_date : 'Awaiting payment'}</span>`}
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    else if (viewId === 'complaints') {
      titleEl.textContent = 'Complaint Management';
      const { data } = await axios.get(`${API_BASE}/complaints`);
      container.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:16px;">
          <p style="color:var(--text-secondary);">Submit and track hostel room & infrastructure tickets.</p>
          <button class="btn btn-primary" onclick="openComplaintModal()">+ Submit Complaint</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Ticket ID</th><th>Student / Room</th><th>Category</th><th>Description</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${data.map(c => `<tr>
                <td><strong>${c.ticket_id}</strong></td>
                <td>${c.student_name} (${c.room})</td>
                <td>${c.category}</td>
                <td>${c.description}</td>
                <td><span class="badge ${c.status === 'Resolved' ? 'badge-success' : 'badge-warn'}">${c.status}</span></td>
                <td>
                  ${c.status !== 'Resolved' && activeRole === 'admin'
                    ? `<button class="btn btn-outline" onclick="resolveComplaint(${c.id})">Resolve</button>`
                    : `<span>${c.status}</span>`}
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    else if (viewId === 'attendance') {
      titleEl.textContent = 'Attendance Management';
      const { data } = await axios.get(`${API_BASE}/students`);
      container.innerHTML = `
        <div class="table-wrap">
          <table>
            <thead><tr><th>Roll ID</th><th>Student Name</th><th>Room</th><th>Today's Status</th><th>Action</th></tr></thead>
            <tbody>
              ${data.map(s => `<tr>
                <td>${s.roll_id}</td>
                <td><strong>${s.name}</strong></td>
                <td>${s.room}</td>
                <td><span class="badge ${s.attendance === 'Present' ? 'badge-success' : 'badge-danger'}">${s.attendance}</span></td>
                <td><button class="btn btn-outline" onclick="toggleAttendance(${s.id})">Toggle Status</button></td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    else if (viewId === 'visitors') {
      titleEl.textContent = 'Visitor Management';
      const { data } = await axios.get(`${API_BASE}/visitors`);
      container.innerHTML = `
        <div style="display:flex; justify-content:space-between; margin-bottom:16px;">
          <p style="color:var(--text-secondary);">Gate entry and exit log for parents and guests.</p>
          <button class="btn btn-primary" onclick="openVisitorModal()">+ Log Visitor Entry</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Visitor Name</th><th>Relation</th><th>Visiting</th><th>In Time</th><th>Out Time</th><th>Status / Action</th></tr></thead>
            <tbody>
              ${data.map(v => `<tr>
                <td><strong>${v.visitor_name}</strong></td>
                <td>${v.relation}</td>
                <td>${v.visiting_student}</td>
                <td>${v.in_time}</td>
                <td>${v.out_time}</td>
                <td>
                  ${v.status === 'Inside Campus'
                    ? `<button class="btn btn-outline" onclick="checkoutVisitor(${v.id})">Check Out</button>`
                    : `<span class="badge badge-success">Checked Out</span>`}
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    else if (viewId === 'notices') {
      titleEl.textContent = 'Notice Board';
      const { data } = await axios.get(`${API_BASE}/notices`);
      container.innerHTML = `
        ${activeRole === 'admin' ? `<div style="margin-bottom:16px; text-align:right;"><button class="btn btn-primary" onclick="openNoticeModal()">+ Post Notice</button></div>` : ''}
        <div style="display:grid; gap:14px;">
          ${data.map(n => `
            <div class="card">
              <div style="display:flex; justify-content:space-between; margin-bottom:6px;">
                <h3 style="font-size:15px;">${n.title}</h3>
                <span class="badge badge-warn">${n.tag} • ${n.posted_date}</span>
              </div>
              <p style="color:var(--text-secondary);">${n.body}</p>
            </div>
          `).join('')}
        </div>
      `;
    }

    else if (viewId === 'staff') {
      titleEl.textContent = 'Hostel Staff Management';
      const { data } = await axios.get(`${API_BASE}/staff`);
      container.innerHTML = `
        <div style="margin-bottom:16px; text-align:right;">
          <button class="btn btn-primary" onclick="openStaffModal()">+ Add Staff Member</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Designation</th><th>Shift Timing</th><th>Contact Number</th></tr></thead>
            <tbody>
              ${data.map(st => `<tr><td><strong>${st.name}</strong></td><td>${st.role}</td><td>${st.shift}</td><td>${st.phone}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    else if (viewId === 'reports') {
      titleEl.textContent = 'Reports & Analytics';
      const { data } = await axios.get(`${API_BASE}/dashboard`);
      const paidTotal = data.fees.filter(f => f.status === 'Paid').reduce((s, f) => s + f.amount, 0);
      const pendingTotal = data.fees.filter(f => f.status === 'Pending').reduce((s, f) => s + f.amount, 0);

      container.innerHTML = `
        <div class="split-grid">
          <div class="card">
            <h3 style="font-size:15px; margin-bottom:14px;">Monthly Revenue Trend (₹)</h3>
            <canvas id="revChart" height="150"></canvas>
          </div>
          <div class="card">
            <h3 style="font-size:15px; margin-bottom:14px;">Current Semester Fee Split</h3>
            <canvas id="feePieChart" height="150"></canvas>
          </div>
        </div>
      `;

      new Chart(document.getElementById('revChart'), {
        type: 'bar',
        data: {
          labels: ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          datasets: [{ label: 'Collected (₹)', data: [145000, 162000, 158000, 174000, paidTotal], backgroundColor: '#0f766e' }]
        }
      });

      new Chart(document.getElementById('feePieChart'), {
        type: 'doughnut',
        data: {
          labels: ['Collected (₹)', 'Pending (₹)'],
          datasets: [{ data: [paidTotal, pendingTotal], backgroundColor: ['#0f766e', '#f59e0b'] }]
        }
      });
    }

    else if (viewId === 'settings') {
      titleEl.textContent = 'Profile & Settings';
      container.innerHTML = `
        <div class="card" style="max-width:520px;">
          <div class="form-group"><label>Account Name</label><input class="input" value="${currentUser.full_name}" readonly /></div>
          <div class="form-group"><label>Institutional ID / Email</label><input class="input" value="${currentUser.email_or_id}" readonly /></div>
          <div class="form-group"><label>Role</label><input class="input" value="${currentUser.role.toUpperCase()}" readonly /></div>
          <p style="font-size:12.5px; color:var(--text-secondary);">Authenticated directly against SQLite3 database (hostel.db).</p>
        </div>
      `;
    }

    else if (viewId === 'help') {
      titleEl.textContent = 'Contact & Help';
      container.innerHTML = `
        <div class="card" style="max-width:560px;">
          <h3 style="font-size:15px; margin-bottom:8px;">24×7 Hostel Help & Emergency Desk</h3>
          <p style="color:var(--text-secondary); margin-bottom:14px;">Reach out to the Warden Office or Campus Security for gate passes, medical support, or urgent room maintenance.</p>
          <p style="margin-bottom:6px;"><strong>Chief Warden Office:</strong> +91 343 250 1353 (Ext. 402)</p>
          <p style="margin-bottom:6px;"><strong>24×7 Security Control Room:</strong> +91 98300 77889</p>
          <p><strong>Support Email:</strong> hostel.support@college.edu</p>
        </div>
      `;
    }
  } catch (err) {
    container.innerHTML = `<div class="card" style="color:var(--status-danger-text);">Error loading data from SQLite3 API. Ensure <code>npm start</code> is running in <code>backend/</code> and open <code>http://localhost:5000</code>.</div>`;
  }
}

/* ==================== STUDENT HELPERS ==================== */

function buildStudentRows(list) {
  return list.map(s => `
    <tr>
      <td>${s.roll_id}</td>
      <td><strong>${s.name}</strong></td>
      <td>${s.dept}</td>
      <td>${s.room}</td>
      <td><span class="badge ${s.fee_status === 'Paid' ? 'badge-success' : 'badge-warn'}">${s.fee_status}</span></td>
      <td>
        <button class="btn btn-outline" onclick="viewStudentProfile(${s.id})">Profile</button>
        <button class="btn btn-outline" onclick="openEditStudentModal(${s.id})">Edit</button>
        <button class="btn btn-danger" onclick="deleteStudent(${s.id})">Delete</button>
      </td>
    </tr>
  `).join('');
}

function filterStudentTable(query) {
  const q = query.toLowerCase();
  const filtered = cachedStudents.filter(s =>
    s.name.toLowerCase().includes(q) || s.roll_id.toLowerCase().includes(q) || s.room.toLowerCase().includes(q)
  );
  document.getElementById('studentTableBody').innerHTML = buildStudentRows(filtered);
}

function viewStudentProfile(id) {
  const s = cachedStudents.find(item => item.id === id);
  if (!s) return;
  openModal(`${s.name} (${s.roll_id})`, `
    <p style="margin-bottom:8px;"><strong>Department:</strong> ${s.dept}</p>
    <p style="margin-bottom:8px;"><strong>Allocated Room:</strong> ${s.room}</p>
    <p style="margin-bottom:8px;"><strong>Phone:</strong> ${s.phone || '—'}</p>
    <p style="margin-bottom:8px;"><strong>Fee Status:</strong> ${s.fee_status}</p>
    <p style="margin-bottom:16px;"><strong>Attendance Today:</strong> ${s.attendance}</p>
    <button class="btn btn-outline" onclick="closeModal()">Close</button>
  `);
}

function openAddStudentModal() {
  openModal('Add New Student', `
    <div class="form-group"><label>Full Name</label><input id="stName" class="input" placeholder="e.g., Ananya Roy" /></div>
    <div class="form-group"><label>Department & Year</label><input id="stDept" class="input" placeholder="e.g., CSE (3rd Yr)" /></div>
    <div class="form-group"><label>Room Number</label><input id="stRoom" class="input" placeholder="e.g., G-205" /></div>
    <div class="form-group"><label>Phone Number</label><input id="stPhone" class="input" placeholder="e.g., 98300 12345" /></div>
    <button class="btn btn-primary" onclick="submitNewStudent()">Save Student</button>
  `);
}

async function submitNewStudent() {
  const name = document.getElementById('stName').value.trim();
  const dept = document.getElementById('stDept').value.trim();
  const room = document.getElementById('stRoom').value.trim();
  const phone = document.getElementById('stPhone').value.trim();
  if (!name || !room) return alert('Name and Room are required.');

  await axios.post(`${API_BASE}/students`, { name, dept, room, phone });
  closeModal();
  renderView('students');
}

function openEditStudentModal(id) {
  const s = cachedStudents.find(item => item.id === id);
  if (!s) return;
  openModal(`Edit ${s.name}`, `
    <div class="form-group"><label>Full Name</label><input id="edName" class="input" value="${s.name}" /></div>
    <div class="form-group"><label>Department</label><input id="edDept" class="input" value="${s.dept}" /></div>
    <div class="form-group"><label>Room</label><input id="edRoom" class="input" value="${s.room}" /></div>
    <div class="form-group"><label>Phone</label><input id="edPhone" class="input" value="${s.phone || ''}" /></div>
    <div class="form-group"><label>Fee Status</label>
      <select id="edFee" class="select">
        <option value="Paid" ${s.fee_status === 'Paid' ? 'selected' : ''}>Paid</option>
        <option value="Pending" ${s.fee_status === 'Pending' ? 'selected' : ''}>Pending</option>
      </select>
    </div>
    <button class="btn btn-primary" onclick="submitEditStudent(${s.id})">Update Record</button>
  `);
}

async function submitEditStudent(id) {
  await axios.put(`${API_BASE}/students/${id}`, {
    name: document.getElementById('edName').value.trim(),
    dept: document.getElementById('edDept').value.trim(),
    room: document.getElementById('edRoom').value.trim(),
    phone: document.getElementById('edPhone').value.trim(),
    fee_status: document.getElementById('edFee').value
  });
  closeModal();
  renderView('students');
}

async function deleteStudent(id) {
  if (!confirm('Delete this student record from SQLite?')) return;
  await axios.delete(`${API_BASE}/students/${id}`);
  renderView('students');
}

/* ==================== ROOM, FEE, COMPLAINT, VISITOR, NOTICE MODALS ==================== */

function openAddRoomModal() {
  openModal('Add New Room', `
    <div class="form-group"><label>Room Number</label><input id="rmNum" class="input" placeholder="e.g., B-302" /></div>
    <div class="form-group"><label>Block</label><input id="rmBlock" class="input" placeholder="e.g., Boys Block B" /></div>
    <div class="form-group"><label>Category</label>
      <select id="rmCat" class="select"><option>Single AC</option><option>Single Non-AC</option><option>Double Sharing</option><option>Triple Sharing</option></select>
    </div>
    <div class="form-group"><label>Bed Capacity</label><input id="rmCap" type="number" class="input" value="2" /></div>
    <button class="btn btn-primary" onclick="submitNewRoom()">Save Room</button>
  `);
}

async function submitNewRoom() {
  await axios.post(`${API_BASE}/rooms`, {
    number: document.getElementById('rmNum').value.trim(),
    block: document.getElementById('rmBlock').value.trim(),
    category: document.getElementById('rmCat').value,
    capacity: document.getElementById('rmCap').value
  });
  closeModal();
  renderView('rooms');
}

function openAllocateRoomModal(rooms) {
  const openRooms = rooms.filter(r => r.occupied < r.capacity);
  if (!openRooms.length) return alert('No vacant rooms available.');
  openModal('Allocate Room', `
    <div class="form-group"><label>Select Student</label>
      <select id="allocSt" class="select">${cachedStudents.map(s => `<option value="${s.id}">${s.name} (${s.room})</option>`).join('')}</select>
    </div>
    <div class="form-group"><label>Available Room</label>
      <select id="allocRm" class="select">${openRooms.map(r => `<option value="${r.number}">${r.number} — ${r.category}</option>`).join('')}</select>
    </div>
    <button class="btn btn-primary" onclick="submitRoomAllocation()">Confirm Allocation</button>
  `);
}

async function submitRoomAllocation() {
  await axios.post(`${API_BASE}/rooms/allocate`, {
    student_id: document.getElementById('allocSt').value,
    room_number: document.getElementById('allocRm').value
  });
  closeModal();
  renderView('rooms');
}

function openAddFeeModal() {
  openModal('Generate Fee Invoice', `
    <div class="form-group"><label>Student Name</label><input id="feeSt" class="input" placeholder="e.g., Sneha Mukherjee" /></div>
    <div class="form-group"><label>Room</label><input id="feeRm" class="input" placeholder="e.g., G-201" /></div>
    <div class="form-group"><label>Amount (₹)</label><input id="feeAmt" type="number" class="input" value="18500" /></div>
    <div class="form-group"><label>Due Date</label><input id="feeDue" type="date" class="input" value="2026-12-20" /></div>
    <button class="btn btn-primary" onclick="submitNewFee()">Create Invoice</button>
  `);
}

async function submitNewFee() {
  await axios.post(`${API_BASE}/fees`, {
    student_name: document.getElementById('feeSt').value.trim(),
    room: document.getElementById('feeRm').value.trim(),
    amount: document.getElementById('feeAmt').value,
    due_date: document.getElementById('feeDue').value
  });
  closeModal();
  renderView('fees');
}

async function markFeePaid(id) {
  await axios.put(`${API_BASE}/fees/${id}/pay`);
  renderView('fees');
}

function openComplaintModal() {
  openModal('Submit Maintenance Complaint', `
    <div class="form-group"><label>Your Name</label><input id="cmpName" class="input" value="${currentUser.full_name}" /></div>
    <div class="form-group"><label>Room Number</label><input id="cmpRoom" class="input" placeholder="e.g., B-104" /></div>
    <div class="form-group"><label>Category</label>
      <select id="cmpCat" class="select"><option>Electrical</option><option>Plumbing</option><option>Wi-Fi / Network</option><option>Furniture</option></select>
    </div>
    <div class="form-group"><label>Issue Description</label><textarea id="cmpDesc" class="textarea" rows="3" placeholder="Describe the problem..."></textarea></div>
    <button class="btn btn-primary" onclick="submitComplaint()">Submit Ticket</button>
  `);
}

async function submitComplaint() {
  await axios.post(`${API_BASE}/complaints`, {
    student_name: document.getElementById('cmpName').value.trim(),
    room: document.getElementById('cmpRoom').value.trim(),
    category: document.getElementById('cmpCat').value,
    description: document.getElementById('cmpDesc').value.trim()
  });
  closeModal();
  renderView('complaints');
}

async function resolveComplaint(id) {
  await axios.put(`${API_BASE}/complaints/${id}/resolve`);
  renderView('complaints');
}

async function toggleAttendance(id) {
  await axios.put(`${API_BASE}/attendance/${id}/toggle`);
  renderView('attendance');
}

function openVisitorModal() {
  openModal('Log New Visitor', `
    <div class="form-group"><label>Visitor Full Name</label><input id="visName" class="input" placeholder="e.g., Rajesh Verma" /></div>
    <div class="form-group"><label>Relation</label><input id="visRel" class="input" placeholder="e.g., Father" /></div>
    <div class="form-group"><label>Visiting Student & Room</label><input id="visSt" class="input" placeholder="e.g., Arjun Verma (B-108)" /></div>
    <button class="btn btn-primary" onclick="submitVisitor()">Check In Visitor</button>
  `);
}

async function submitVisitor() {
  await axios.post(`${API_BASE}/visitors`, {
    visitor_name: document.getElementById('visName').value.trim(),
    relation: document.getElementById('visRel').value.trim(),
    visiting_student: document.getElementById('visSt').value.trim()
  });
  closeModal();
  renderView('visitors');
}

async function checkoutVisitor(id) {
  await axios.put(`${API_BASE}/visitors/${id}/checkout`);
  renderView('visitors');
}

function openNoticeModal() {
  openModal('Publish Hostel Notice', `
    <div class="form-group"><label>Notice Title</label><input id="notTitle" class="input" placeholder="e.g., Semester Exam Quiet Hours" /></div>
    <div class="form-group"><label>Tag</label><input id="notTag" class="input" value="Important" /></div>
    <div class="form-group"><label>Details</label><textarea id="notBody" class="textarea" rows="3"></textarea></div>
    <button class="btn btn-primary" onclick="submitNotice()">Publish</button>
  `);
}

async function submitNotice() {
  await axios.post(`${API_BASE}/notices`, {
    title: document.getElementById('notTitle').value.trim(),
    tag: document.getElementById('notTag').value.trim(),
    body: document.getElementById('notBody').value.trim()
  });
  closeModal();
  renderView('notices');
}

function openStaffModal() {
  openModal('Add Hostel Staff', `
    <div class="form-group"><label>Full Name</label><input id="stfName" class="input" /></div>
    <div class="form-group"><label>Role / Designation</label><input id="stfRole" class="input" placeholder="e.g., Assistant Warden" /></div>
    <div class="form-group"><label>Shift</label><input id="stfShift" class="input" placeholder="e.g., Morning (7 AM – 3 PM)" /></div>
    <div class="form-group"><label>Phone</label><input id="stfPhone" class="input" /></div>
    <button class="btn btn-primary" onclick="submitStaff()">Save Staff</button>
  `);
}

async function submitStaff() {
  await axios.post(`${API_BASE}/staff`, {
    name: document.getElementById('stfName').value.trim(),
    role: document.getElementById('stfRole').value.trim(),
    shift: document.getElementById('stfShift').value.trim(),
    phone: document.getElementById('stfPhone').value.trim()
  });
  closeModal();
  renderView('staff');
}

function openModal(title, html) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('appModal').classList.add('open');
}

function closeModal() {
  document.getElementById('appModal').classList.remove('open');
}