/* ============================================
   SmartKRS — Admin Users Logic
   ============================================ */

if (!api.isLoggedIn()) window.location.href = 'login.html';

const userRaw = localStorage.getItem('smartkrs_user');
const user = userRaw ? JSON.parse(userRaw) : null;
if (!user || user.role !== 'admin') {
  window.location.href = 'dashboard.html';
}

let allUsers = [];

// ----- Load Users -----
async function loadUsers() {
  try {
    const data = await api.getUsers();
    allUsers = data.users || [];

    document.getElementById('users-loading').style.display = 'none';
    document.getElementById('users-table').style.display = 'table';

    // Stats
    const mahasiswa = allUsers.filter(u => u.role === 'mahasiswa');
    document.getElementById('stat-total').textContent = allUsers.length;
    document.getElementById('stat-mahasiswa').textContent = mahasiswa.length;

    renderTable(allUsers);

  } catch (error) {
    document.getElementById('users-loading').innerHTML = `
      <div class="dh-empty-text">Gagal memuat: ${error.message}</div>
    `;
  }
}

// ----- Render Table -----
function renderTable(users) {
  const tbody = document.getElementById('users-tbody');
  tbody.innerHTML = users.map(u => {
    const date = new Date(u.created_at);
    const formatted = date.toLocaleDateString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
    return `
      <tr>
        <td class="code">${u.nim}</td>
        <td>${u.name}</td>
        <td>${u.email}</td>
        <td><span class="ad-pill ${u.role === 'admin' ? 'ad-pill-pilihan' : 'ad-pill-wajib'}">${u.role}</span></td>
        <td style="color: var(--text-tertiary); font-size: 12px;">${formatted}</td>
      </tr>
    `;
  }).join('');
}

// ----- Search -----
document.getElementById('search-input').addEventListener('input', (e) => {
  const q = e.target.value.toLowerCase().trim();
  const filtered = allUsers.filter(u =>
    u.name.toLowerCase().includes(q) ||
    u.nim.toLowerCase().includes(q) ||
    u.email.toLowerCase().includes(q)
  );
  renderTable(filtered);
});

// ----- Logout -----
function adminLogout() {
  localStorage.clear();
  window.location.href = 'login.html';
}

loadUsers();