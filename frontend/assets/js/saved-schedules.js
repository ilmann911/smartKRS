/* ============================================
   SmartKRS — Saved Schedules Logic
   ============================================ */

if (!api.isLoggedIn()) window.location.href = 'login.html';

const userRaw = localStorage.getItem('smartkrs_user');
const user = userRaw ? JSON.parse(userRaw) : null;
if (user) {
  document.getElementById('sb-avatar').textContent = user.name.charAt(0).toUpperCase();
  document.getElementById('sb-user-name').textContent = user.name;
  document.getElementById('sb-user-email').textContent = user.email;
}

const colorClasses = ['c-blue', 'c-green', 'c-purple', 'c-amber', 'c-coral'];
const courseColors = {};
let colorIdx = 0;
let allSchedules = [];
let activeScheduleId = null;

function getCourseColor(name) {
  if (!courseColors[name]) {
    courseColors[name] = colorClasses[colorIdx % colorClasses.length];
    colorIdx++;
  }
  return courseColors[name];
}

// ----- Load Schedules -----
async function loadSchedules() {
  try {
    const data = await api.getMySchedules();
    allSchedules = data.schedules || data;

    document.getElementById('ss-loading').style.display = 'none';

    if (allSchedules.length === 0) {
      document.getElementById('ss-empty').style.display = 'block';
      document.getElementById('ss-sub').textContent = 'Belum ada jadwal tersimpan';
      return;
    }

    document.getElementById('ss-sub').textContent =
      `${allSchedules.length} jadwal tersimpan`;
    document.getElementById('ss-grid').style.display = 'grid';
    renderGrid();

  } catch (error) {
    document.getElementById('ss-loading').innerHTML = `
      <div class="dh-empty-icon"><i class="ti ti-alert-circle"></i></div>
      <div class="dh-empty-text">Gagal memuat: ${error.message}</div>
    `;
  }
}

// ----- Render Grid -----
function renderGrid() {
  const grid = document.getElementById('ss-grid');
  const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  let html = allSchedules.map(schedule => {
    const slots = schedule.slots || [];
    const totalSks = slots.reduce((sum, s) => sum + (parseInt(s.credits) || 0), 0);
    const createdAt = new Date(schedule.created_at);
    const daysAgo = Math.floor((Date.now() - createdAt) / (1000 * 60 * 60 * 24));
    const daysAgoText = daysAgo === 0 ? 'hari ini' : `${daysAgo} hari lalu`;
    const activeDays = dayOrder.filter(d => slots.some(s => s.day === d));

    // Mini preview per hari
    const previewDays = activeDays.slice(0, 4);
    const previewHtml = previewDays.map(day => {
      const daySlots = slots.filter(s => s.day === day);
      const tagsHtml = daySlots.map(s => {
        const color = getCourseColor(s.course_name);
        return `<span class="ss-mini-tag ${color}">${s.course_name}</span>`;
      }).join('');
      return `
        <div class="ss-mini-day">
          <div class="ss-mini-day-name">${day.slice(0, 3)}</div>
          ${tagsHtml}
        </div>
      `;
    }).join('');

    return `
      <div class="ss-card" onclick="openDetail('${schedule.id}')">
        <div class="ss-card-top">
          <div>
            <div class="ss-card-name">${schedule.name}</div>
            <div class="ss-card-meta">Disimpan ${daysAgoText}</div>
          </div>
          <span class="ss-card-menu"><i class="ti ti-dots"></i></span>
        </div>
        <div class="ss-preview">${previewHtml}</div>
        <div class="ss-card-stats">
          <div><strong>${slots.length} kelas</strong> · ${totalSks} SKS</div>
          <div>${activeDays.length} hari kuliah</div>
        </div>
      </div>
    `;
  }).join('');

  // Add card
  html += `
    <a href="select-courses.html" class="ss-add-card">
      <div class="ss-add-icon"><i class="ti ti-plus"></i></div>
      <div class="ss-add-text">Generate jadwal baru</div>
    </a>
  `;

  grid.innerHTML = html;
}

// ----- Open Detail Modal -----
function openDetail(scheduleId) {
  const schedule = allSchedules.find(s => s.id === scheduleId);
  if (!schedule) return;

  activeScheduleId = scheduleId;
  const slots = schedule.slots || [];
  const totalSks = slots.reduce((sum, s) => sum + (parseInt(s.credits) || 0), 0);

  document.getElementById('detail-title').textContent = schedule.name;
  document.getElementById('detail-meta').textContent =
    `${slots.length} kelas · ${totalSks} SKS`;

  renderDetailGrid(slots);
  document.getElementById('detail-modal').style.display = 'flex';
}

function closeDetail() {
  document.getElementById('detail-modal').style.display = 'none';
  activeScheduleId = null;
}

// ----- Render Detail Grid -----
function renderDetailGrid(slots) {
  const container = document.getElementById('detail-grid');
  const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const activeDays = dayOrder.filter(d => slots.some(s => s.day === d));
  const times = [...new Set(slots.map(s => s.start_time.slice(0, 5)))].sort();

  container.style.gridTemplateColumns = `70px repeat(${activeDays.length}, 1fr)`;

  let html = `<div class="detail-grid-head"></div>`;
  activeDays.forEach(day => {
    html += `<div class="detail-grid-head">${day}</div>`;
  });

  times.forEach(time => {
    html += `<div class="detail-grid-time">${time}</div>`;
    activeDays.forEach(day => {
      const slot = slots.find(s => s.day === day && s.start_time.slice(0, 5) === time);
      if (slot) {
        const color = getCourseColor(slot.course_name);
        html += `
          <div class="detail-class ${color}">
            <div class="detail-class-name">${slot.course_name}</div>
            <div class="detail-class-meta">${slot.class_name} · ${slot.room}</div>
            <div class="detail-class-meta">${slot.lecturer}</div>
          </div>
        `;
      } else {
        html += `<div class="detail-grid-empty"></div>`;
      }
    });
  });

  container.innerHTML = html;
}

// ----- Delete Schedule -----
async function deleteSchedule() {
  if (!activeScheduleId) return;
  const yakin = await customConfirm('Hapus Jadwal', 'Apakah Anda yakin ingin menghapus draf jadwal kuliah ini?', true);
  if (!yakin) return;

  try {
    await api.deleteSchedule(activeScheduleId);
    closeDetail();
    allSchedules = allSchedules.filter(s => s.id !== activeScheduleId);

    if (allSchedules.length === 0) {
      document.getElementById('ss-grid').style.display = 'none';
      document.getElementById('ss-empty').style.display = 'block';
      document.getElementById('ss-sub').textContent = 'Belum ada jadwal tersimpan';
    } else {
      document.getElementById('ss-sub').textContent =
        `${allSchedules.length} jadwal tersimpan`;
      renderGrid();
    }
  } catch (error) {
    alert('Gagal hapus: ' + error.message);
  }
}

// Close modal klik outside
document.getElementById('detail-modal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('detail-modal')) closeDetail();
});

loadSchedules();