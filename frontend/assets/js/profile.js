/* ============================================
   SmartKRS — Profile Logic
   ============================================ */

if (!api.isLoggedIn()) window.location.href = 'login.html';

const userRaw = localStorage.getItem('smartkrs_user');
const user = userRaw ? JSON.parse(userRaw) : null;

if (user) {
  // Sidebar
  document.getElementById('sb-avatar').textContent = user.name.charAt(0).toUpperCase();
  document.getElementById('sb-user-name').textContent = user.name;
  document.getElementById('sb-user-email').textContent = user.email;

  // Profile header
  document.getElementById('prf-avatar').textContent = user.name.charAt(0).toUpperCase();
  document.getElementById('prf-name').textContent = user.name;
  document.getElementById('prf-nim').textContent = `${user.nim} · S1 Informatika · Angkatan '24`;
  document.getElementById('prf-stat-nim').textContent = user.nim;
  document.getElementById('prf-email').textContent = user.email;
}

// ----- Load Stats -----
async function loadStats() {
  try {
    const [schedulesData, prefsData] = await Promise.all([
      api.getMySchedules(),
      api.getPreferences(),
    ]);

    const schedules = schedulesData.schedules || schedulesData;
    document.getElementById('prf-stat-schedules').textContent = schedules.length;

    const prefs = prefsData.preferences || prefsData;
    const days = prefs.allowed_days || [];
    const start = prefs.earliest_start_time?.slice(0, 5) || '06:30';
    const end = prefs.latest_end_time?.slice(0, 5) || '21:30';
    document.getElementById('prf-prefs').textContent =
      `${days.join(', ')} · ${start}–${end}`;

  } catch (error) {
    console.error('Profile load error:', error);
  }
}

// ----- Logout -----
async function logout() {
  const yakin = await customConfirm('Konfirmasi Keluar', 'Apakah Anda yakin ingin logout dari akun SmartKRS?', true);
  if (!yakin) return;
  localStorage.clear();
  window.location.href = 'login.html';
}

loadStats();