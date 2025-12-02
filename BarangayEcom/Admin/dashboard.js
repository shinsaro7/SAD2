// Auth guard
const sessionUser = JSON.parse(localStorage.getItem('user'));
if (!sessionUser || sessionUser.role !== 'admin') {
  window.location.href = '../index.html';
}

// State
let complaints = JSON.parse(localStorage.getItem('complaints')) || [];
let currentView = 'overview';

function saveComplaints() {
  localStorage.setItem('complaints', JSON.stringify(complaints));
}
function fmt(dateStr) {
  return new Date(dateStr).toLocaleString();
}
function showToast(message, type='success') {
  const t = document.createElement('div');
  t.className = `toast ${type==='success'?'bg-green-500':'bg-red-500'} text-white`;
  t.textContent = message;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(),3000);
}

// Actions
function updateStatus(id, status) {
  const c = complaints.find(x => x.complaint_id === id);
  if (!c) return;
  c.status = status;
  c.last_update = new Date().toISOString();
  // optional admin message/response
  const msg = arguments.length > 2 ? arguments[2] : undefined;
  if (msg && (''+msg).trim()) {
    if (!Array.isArray(c.responses)) c.responses = [];
    c.responses.push({ admin: sessionUser.username, message: (''+msg).trim(), at: new Date().toISOString() });
  }
  saveComplaints();
  showToast(`Status set to ${status}`);
  renderApp();
}
function deleteComplaint(id) {
  complaints = complaints.filter(x => x.complaint_id !== id);
  saveComplaints();
  showToast('Complaint deleted');
  renderApp();
}
function logout() {
  localStorage.removeItem('user');
  window.location.href = '../index.html';
}

// Views
function header() {
  return `
    <header class="gradient-bg shadow-md">
      <div class="max-w-7xl mx-auto px-4 py-6 flex items-center gap-4 justify-between">
        <div class="flex items-center gap-4 text-white">
          <div style="font-size: 40px;">🛠️</div>
          <div>
            <h1 class="text-white font-bold text-2xl">Admin • Taguig Barangay Complaints</h1>
            <p class="text-white opacity-80">Manage and update community reports</p>
          </div>
        </div>
        <div class="text-white flex items-center gap-3">
          <span class="font-semibold">👤 ${sessionUser.username}</span>
          <span class="px-3 py-1 rounded bg-white/20 text-sm">Admin Mode</span>
          <button class="ml-2 bg-white/20 px-3 py-1 rounded" onclick="logout()">Logout</button>
          <button class="ml-2 bg-white/20 px-3 py-1 rounded" onclick="clearAllData()">Reset All Data</button>
        </div>
      </div>
    </header>
  `;
}

// Danger: clear all users, complaints, and verification requests
function clearAllData() {
  const proceed = confirm('This will permanently remove ALL user accounts, complaints, and verification requests from localStorage. Proceed?');
  if (!proceed) return;

  // keys to remove
  const keys = ['users','complaints','verifyRequests','user','userName','userEmail','userPhone','userBarangay','userAnonymous'];
  keys.forEach(k => localStorage.removeItem(k));

  // Notify and redirect to login page (main index)
  showToast('All data cleared from localStorage', 'success');
  // reload to reflect changes; redirect to index so user can seed new admin on next login
  setTimeout(() => { window.location.href = '../index.html'; }, 800);
}
function nav() {
  const items = [
    { id:'overview', label:'Overview', icon:'📊' },
    { id:'all', label:'All Complaints', icon:'📚' },
    { id:'pending', label:'Pending', icon:'⏳' },
    { id:'progress', label:'In Progress', icon:'🔧' },
    { id:'resolved', label:'Resolved', icon:'✅' }
  ];
  return `
    <nav class="bg-white shadow-sm border-b">
      <div class="max-w-7xl mx-auto px-4 flex overflow-x-auto">
        ${items.map(i=>`
          <button onclick="currentView='${i.id}'; renderApp();"
                  class="px-6 py-4 font-semibold ${currentView===i.id ? 'text-red-600 border-b-2 border-red-600':'text-gray-700'}">
            <span class="mr-2">${i.icon}</span>${i.label}
          </button>
        `).join('')}
      </div>
    </nav>
  `;
}

function viewOverview() {
  const users = JSON.parse(localStorage.getItem('users') || '[]');
  const complaints = JSON.parse(localStorage.getItem('complaints') || '[]');
  const verify = JSON.parse(localStorage.getItem('verifyRequests') || '[]');
  const counts = {
    totalUsers: users.length,
    totalComplaints: complaints.length,
    pending: complaints.filter(c=>c.status==='Pending').length,
    inProgress: complaints.filter(c=>c.status==='In Progress').length,
    resolved: complaints.filter(c=>c.status==='Resolved').length,
    verifyRequests: verify.length
  };
  return `
    <div class="p-6">
      <div class="max-w-7xl mx-auto grid gap-6">
        <div class="bg-white p-6 rounded-lg shadow flex items-center justify-between">
          <div>
            <h2 class="text-2xl font-bold">Welcome, ${sessionUser.username}</h2>
            <p class="muted mt-1">Admin dashboard overview — quick stats and shortcuts</p>
          </div>
          <div class="flex gap-3">
            <button class="btn-primary" onclick="window.location.href='admindashboard.html'">Open Admin Panel</button>
            <button class="btn-secondary" onclick="exportAll()">Export Data</button>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="p-4 bg-white rounded-lg shadow">
            <div class="text-sm text-gray-500">Total Users</div>
            <div class="text-2xl font-bold">${counts.totalUsers}</div>
          </div>
          <div class="p-4 bg-white rounded-lg shadow">
            <div class="text-sm text-gray-500">Total Complaints</div>
            <div class="text-2xl font-bold">${counts.totalComplaints}</div>
          </div>
          <div class="p-4 bg-white rounded-lg shadow">
            <div class="text-sm text-gray-500">Verification Requests</div>
            <div class="text-2xl font-bold">${counts.verifyRequests}</div>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="p-4 bg-white rounded-lg shadow">
            <div class="text-sm text-gray-500">Pending</div>
            <div class="text-2xl font-bold">${counts.pending}</div>
          </div>
          <div class="p-4 bg-white rounded-lg shadow">
            <div class="text-sm text-gray-500">In Progress</div>
            <div class="text-2xl font-bold">${counts.inProgress}</div>
          </div>
          <div class="p-4 bg-white rounded-lg shadow">
            <div class="text-sm text-gray-500">Resolved</div>
            <div class="text-2xl font-bold">${counts.resolved}</div>
          </div>
        </div>
      </div>
    </div>
  `;
}
function list(filterFn) {
  const data = complaints.slice().sort((a,b)=> new Date(b.submitted_date)-new Date(a.submitted_date))
                         .filter(filterFn || (()=>true));
  if (data.length===0) {
    return `
      <div class="p-6">
        <div class="max-w-7xl mx-auto bg-white rounded-lg shadow p-10 text-center">
          <div class="text-6xl mb-4">📭</div>
          <p class="text-xl font-semibold">No complaints found</p>
        </div>
      </div>
    `;
  }
  return `
    <div class="p-6">
      <div class="max-w-7xl mx-auto grid gap-6 md:grid-cols-2">
        ${data.map(c=>`
          <div class="bg-white p-5 rounded-xl shadow">
            <div class="flex justify-between items-start mb-2">
              <h3 class="font-bold text-lg">${c.title}</h3>
              <span class="text-xs font-semibold px-3 py-1 rounded-full ${
                c.status==='Resolved' ? 'bg-green-100 text-green-700'
                : c.status==='In Progress' ? 'bg-blue-100 text-blue-700'
                : 'bg-yellow-100 text-yellow-700'
              }">${c.status}</span>
            </div>
            <p class="text-sm text-gray-700">${c.description}</p>
            <div class="text-xs text-gray-500 mt-2 flex gap-3 flex-wrap">
              <span>📂 ${c.category}</span><span>•</span><span>📍 ${c.location}</span><span>•</span>
              <span>👤 ${c.submitter_name}</span>
            </div>
            <div class="border-t mt-3 pt-2 text-xs text-gray-500">
              <div>ID: ${c.complaint_id}</div>
              <div>Submitted: ${fmt(c.submitted_date)}</div>
              <div>Last Update: ${fmt(c.last_update)}</div>
            </div>
            <div class="mt-4">
              <form onsubmit="event.preventDefault(); updateStatus('${c.complaint_id}', this.querySelector('select').value, this.querySelector('textarea').value)">
                <div class="flex gap-2 items-start">
                  <div>
                    <label class="text-sm font-semibold">Update Status:</label>
                    <select class="p-2 border rounded ml-2">
                      <option value="Pending" ${c.status==='Pending'?'selected':''}>Pending</option>
                      <option value="In Progress" ${c.status==='In Progress'?'selected':''}>In Progress</option>
                      <option value="Resolved" ${c.status==='Resolved'?'selected':''}>Resolved</option>
                    </select>
                  </div>
                  <div class="flex-1">
                    <label class="text-sm font-semibold">Message (optional)</label>
                    <textarea class="w-full p-2 border rounded mt-1" rows="2" placeholder="Write a message to the resident (optional)"></textarea>
                  </div>
                  <div style="min-width:120px; align-self:flex-end;">
                    <button class="px-4 py-2 bg-red-600 text-white rounded">Update Status</button>
                    <button type="button" class="ml-2 px-3 py-2 bg-gray-200 rounded" onclick="deleteComplaint('${c.complaint_id}')">Delete</button>
                  </div>
                </div>
              </form>

              ${c.responses && c.responses.length ? `
                <div class="mt-4">
                  <div class="text-sm font-semibold mb-2">Responses</div>
                  <div class="space-y-2 text-sm">
                    ${c.responses.map(r=>`<div class="p-2 bg-gray-50 rounded"><div class="text-xs text-gray-500">${r.admin} • ${fmt(r.at)}</div><div class="mt-1">${r.message}</div></div>`).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// App
function content() {
  switch (currentView) {
    case 'overview': return viewOverview();
    case 'all': return list();
    case 'pending': return list(c => c.status === 'Pending');
    case 'progress': return list(c => c.status === 'In Progress');
    case 'resolved': return list(c => c.status === 'Resolved');
    default: return viewOverview();
  }
}
function renderApp() {
  const app = document.getElementById('app');
  app.innerHTML = `${header()}${nav()}${content()}`;
}
renderApp();
