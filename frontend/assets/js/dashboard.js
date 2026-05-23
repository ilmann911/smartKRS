/* ============================================
   SmartKRS — Dashboard Logic
   ============================================ */

// ----- Guard: harus login -----
if (!api.isLoggedIn()) {
  window.location.href = 'login.html';
}

// ----- Load user info dari localStorage -----
const userRaw = localStorage.getItem('smartkrs_user');
const user = userRaw ? JSON.parse(userRaw) : null;

if (user) {
  document.getElementById('greeting-name').textContent = user.name;
  document.getElementById('sb-user-name').textContent = user.name;
  document.getElementById('sb-user-email').textContent = user.email;
  document.getElementById('sb-avatar').textContent = user.name.charAt(0).toUpperCase();
}

// ----- Warna per matkul (assign otomatis) -----
const colorClasses = ['c-blue', 'c-green', 'c-purple', 'c-amber', 'c-coral'];
const courseColors = {};
let colorIndex = 0;

function getCourseColor(courseName) {
  if (!courseColors[courseName]) {
    courseColors[courseName] = colorClasses[colorIndex % colorClasses.length];
    colorIndex++;
  }
  return courseColors[courseName];
}

// ----- Load Data dari Backend -----
async function loadDashboard() {
  try {
    // Fetch semua jadwal + preferensi sekaligus
    const [schedulesData, prefsData] = await Promise.all([
      api.getMySchedules(),
      api.getPreferences(),
    ]);

    const schedules = schedulesData.schedules || [];
    const prefs = prefsData.preferences || prefsData;

    // Update stats
    updateStats(schedules, prefs);

    // Update active schedule
    updateActiveSchedule(schedules);

  } catch (error) {
    console.error('Dashboard load error:', error);
    document.getElementById('schedule-loading').style.display = 'none';
    document.getElementById('schedule-empty').style.display = 'block';
  }
}

// ----- Update Stats Cards -----
function updateStats(schedules, prefs) {
  // Stat 1: Jadwal tersimpan
  document.getElementById('stat-schedules').textContent = schedules.length;
  document.getElementById('stat-schedules-meta').textContent =
    schedules.length === 0 ? 'Belum ada jadwal' : `${schedules.length} draft tersimpan`;

  // Stat 2: Hari kuliah dari preferensi
  const days = prefs.allowed_days || [];
  document.getElementById('stat-days').textContent = days.length;
  document.getElementById('stat-days-meta').textContent =
    days.length > 0 ? days.join(', ') : 'Belum diset';

  // Stat 3: Jam kuliah dari preferensi
  const start = prefs.earliest_start_time?.slice(0, 5) || '06:30';
  const end = prefs.latest_end_time?.slice(0, 5) || '21:30';
  document.getElementById('stat-hours').textContent = '';
  document.getElementById('stat-hours').style.fontSize = '20px';
  document.getElementById('stat-hours').textContent = `${start}–${end}`;
  document.getElementById('stat-hours-meta').textContent = 'Preferensi aktif';
  document.getElementById('stat-hours-meta').style.color = 'var(--text-tertiary)';
}

// ----- Update Active Schedule -----
function updateActiveSchedule(schedules) {
  document.getElementById('schedule-loading').style.display = 'none';

  if (schedules.length === 0) {
    document.getElementById('schedule-empty').style.display = 'block';
    return;
  }

  // Ambil jadwal paling baru
  const latest = schedules[0];
  const slots = latest.slots || [];

  document.getElementById('schedule-card').style.display = 'block';
  document.getElementById('schedule-name').textContent = latest.name;

  // Hitung total SKS
  const totalSks = slots.reduce((sum, s) => sum + (parseInt(s.credits) || 0), 0);
  const createdAt = new Date(latest.created_at);
  const daysAgo = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24));
  const daysAgoText = daysAgo === 0 ? 'hari ini' : `${daysAgo} hari lalu`;

  document.getElementById('schedule-meta').textContent =
    `${slots.length} kelas · ${totalSks} SKS · Disimpan ${daysAgoText}`;

  // Render mini grid
  renderMiniGrid(slots);
}

// ----- Render Mini Grid -----
function renderMiniGrid(slots) {
  const container = document.getElementById('mini-grid');

  // Ambil hari yang muncul di jadwal (urut Senin–Sabtu)
  const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const activeDays = dayOrder.filter(d => slots.some(s => s.day === d));

  if (activeDays.length === 0) {
    container.innerHTML = '<div style="color: var(--text-tertiary); font-size: 12px;">Tidak ada slot</div>';
    return;
  }

  // Ambil jam unik (sort)
  const times = [...new Set(slots.map(s => s.start_time.slice(0, 5)))].sort();

  // Set grid columns
  container.style.gridTemplateColumns = `60px repeat(${activeDays.length}, 1fr)`;

  // Header row
  let html = `<div class="mini-grid-h"></div>`;
  activeDays.forEach(day => {
    html += `<div class="mini-grid-h">${day.slice(0, 3)}</div>`;
  });

  // Time rows
  times.forEach(time => {
    html += `<div class="mini-grid-t">${time}</div>`;
    activeDays.forEach(day => {
      const slot = slots.find(s => s.day === day && s.start_time.slice(0, 5) === time);
      if (slot) {
        const color = getCourseColor(slot.course_name);
        html += `<div class="mini-grid-c ${color}">${slot.course_name}</div>`;
      } else {
        html += `<div class="mini-grid-e"></div>`;
      }
    });
  });

  container.innerHTML = html;
}

// ----- Init -----
loadDashboard();