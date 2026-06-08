/* ============================================
   SmartKRS — Results Page Logic
   ============================================ */

// ----- Guard -----
if (!api.isLoggedIn()) {
  window.location.href = 'login.html';
}

// ----- Load user info -----
const userRaw = localStorage.getItem('smartkrs_user');
const user = userRaw ? JSON.parse(userRaw) : null;
if (user) {
  document.getElementById('sb-avatar').textContent = user.name.charAt(0).toUpperCase();
  document.getElementById('sb-user-name').textContent = user.name;
  document.getElementById('sb-user-email').textContent = user.email;
}

// ----- State -----
let variations = [];
let currentIndex = 0;

// ----- Warna matkul -----
const colorClasses = ['c-blue', 'c-green', 'c-purple', 'c-amber', 'c-coral'];
const courseColors = {};
let colorIdx = 0;

function getCourseColor(courseName) {
  if (!courseColors[courseName]) {
    courseColors[courseName] = colorClasses[colorIdx % colorClasses.length];
    colorIdx++;
  }
  return courseColors[courseName];
}

// ----- Load Results dari localStorage -----
function loadResults() {
  const raw = localStorage.getItem('smartkrs_results');
  if (!raw) {
    window.location.href = 'select-courses.html';
    return;
  }

  const data = JSON.parse(raw);
  variations = data.variations || data.schedules || [];

  if (variations.length === 0) {
    document.getElementById('no-results').style.display = 'block';
    document.getElementById('rs-eyebrow').textContent = '0 VARIASI DITEMUKAN';
    return;
  }

  document.getElementById('rs-eyebrow').textContent =
    `${variations.length} VARIASI BERHASIL DIBUAT`;
  document.getElementById('results-container').style.display = 'block';

  // Build tabs
  buildTabs();

  // Render variasi pertama
  renderVariation(0);
}

// ----- Build Tabs -----
function buildTabs() {
  const tabsContainer = document.getElementById('rs-tabs');
  tabsContainer.innerHTML = variations.map((_, i) => `
    <button class="rs-tab ${i === 0 ? 'active' : ''}" onclick="goToVariation(${i})">
      Variasi ${i + 1}
    </button>
  `).join('');
}

// ----- Render Variasi -----
function renderVariation(index) {
  currentIndex = index;
  const slots = variations[index];

  // Update tabs
  document.querySelectorAll('.rs-tab').forEach((tab, i) => {
    tab.classList.toggle('active', i === index);
  });

  // Update pagination
  document.getElementById('rs-pagination-text').textContent =
    `${index + 1} dari ${variations.length}`;

  // Card title
  document.getElementById('rs-card-title').textContent = `Variasi ${index + 1}`;

  // Ambil hari aktif
  const dayOrder = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const activeDays = dayOrder.filter(d => slots.some(s => s.day === d));

  // Days badge
  document.getElementById('rs-days-badge').textContent = `${activeDays.length} hari`;

  // Card meta
  const totalSks = slots.reduce((sum, s) => sum + (parseInt(s.credits) || 0), 0);
  document.getElementById('rs-card-meta').textContent =
    `${slots.length} kelas · ${totalSks} SKS`;

  // Stats
  document.getElementById('rs-sks').textContent = totalSks;
  document.getElementById('rs-days').textContent = `${activeDays.length} hari`;

  // Latest end time
  const endTimes = slots.map(s => s.end_time.slice(0, 5)).sort();
  document.getElementById('rs-end').textContent = endTimes[endTimes.length - 1] || '-';

  // Render grid
  renderGrid(slots, activeDays);
}

// ----- Render Grid -----
function renderGrid(slots, activeDays) {
  const container = document.getElementById('rs-grid');

  // Set columns
  container.style.gridTemplateColumns = `60px repeat(${activeDays.length}, 1fr)`;

  // Ambil jam unik
  const times = [...new Set(slots.map(s => s.start_time.slice(0, 5)))].sort();

  let html = `<div class="rs-grid-head"></div>`;
  activeDays.forEach(day => {
    html += `<div class="rs-grid-head">${day}</div>`;
  });

  times.forEach(time => {
    html += `<div class="rs-grid-time">${time}</div>`;
    activeDays.forEach(day => {
      const slot = slots.find(s =>
        s.day === day && s.start_time.slice(0, 5) === time
      );
      if (slot) {
        const color = getCourseColor(slot.course_name);
        html += `
          <div class="rs-class ${color}">
            <div class="rs-class-name">${slot.course_name}</div>
            <div class="rs-class-room">${slot.class_name || ''} · ${slot.room || ''}</div>
          </div>
        `;
      } else {
        html += `<div class="rs-grid-empty"></div>`;
      }
    });
  });

  container.innerHTML = html;
}

// ----- Navigation -----
function goToVariation(index) {
  renderVariation(index);
}

function prevVariation() {
  if (currentIndex > 0) renderVariation(currentIndex - 1);
}

function nextVariation() {
  if (currentIndex < variations.length - 1) renderVariation(currentIndex + 1);
}

// ----- Save Modal -----
function openSaveModal() {
  document.getElementById('modal-overlay').style.display = 'flex';
  document.getElementById('schedule-name-input').focus();
}

function closeModal() {
  document.getElementById('modal-overlay').style.display = 'none';
}

// ----- Save Schedule -----
async function saveSchedule() {
  const name = document.getElementById('schedule-name-input').value.trim();
  if (!name) {
    document.getElementById('schedule-name-input').focus();
    return;
  }

  const saveText = document.getElementById('save-text');
  saveText.textContent = 'Menyimpan...';

  try {
    const slots = variations[currentIndex];
    const slotIds = slots.map(s => s.id);

    await api.saveSchedule({
      name,
      slots: slotIds,
    });

    // Clear results dari localStorage
    localStorage.removeItem('smartkrs_results');

    // Redirect ke saved schedules
    window.location.href = 'saved-schedules.html';

  } catch (error) {
    alert('Gagal menyimpan: ' + error.message);
    saveText.textContent = 'Simpan';
  }
}

// ----- Close modal klik outside -----
document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === document.getElementById('modal-overlay')) closeModal();
});

// ----- Init -----
loadResults();