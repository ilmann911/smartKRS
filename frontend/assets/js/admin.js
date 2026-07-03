/* ============================================
   SmartKRS — Admin Logic
   ============================================ */

// ----- Guard: harus login & admin -----
if (!api.isLoggedIn()) window.location.href = 'login.html';

const userRaw = localStorage.getItem('smartkrs_user');
const user = userRaw ? JSON.parse(userRaw) : null;
if (!user || user.role !== 'admin') {
  window.location.href = 'dashboard.html';
}

// ----- State -----
let allCourses = [];
let allSlots = [];

// Time options (selalu :30)
const timeOptions = [
  '06:30','07:30','08:30','09:30','10:30','11:30','12:30',
  '13:30','14:30','15:30','16:30','17:30','18:30','19:30','20:30','21:30'
];

// Populate time selects
function populateTimeSelects() {
  ['slot-start', 'slot-end'].forEach(id => {
    const select = document.getElementById(id);
    select.innerHTML = timeOptions.map(t => `<option value="${t}">${t}</option>`).join('');
  });
}

populateTimeSelects();

// ----- Tabs -----
function showTab(tab) {
  document.getElementById('panel-courses').style.display = tab === 'courses' ? 'block' : 'none';
  document.getElementById('panel-slots').style.display = tab === 'slots' ? 'block' : 'none';
  document.getElementById('tab-courses').classList.toggle('active', tab === 'courses');
  document.getElementById('tab-slots').classList.toggle('active', tab === 'slots');
}

// ----- Load Data -----
async function loadData() {
  try {
    const data = await api.getCourses();
    allCourses = data.courses || data;

    updateStats();
    renderCoursesTable();
    populateCourseSelects();

  } catch (error) {
    document.getElementById('courses-loading').innerHTML = `
      <div class="dh-empty-text">Gagal memuat: ${error.message}</div>
    `;
  }
}

function updateStats() {
  document.getElementById('ad-stat-courses').textContent = allCourses.length;
  document.getElementById('ad-stat-wajib').textContent = allCourses.filter(c => c.type === 'wajib').length;
  document.getElementById('ad-stat-pilihan').textContent = allCourses.filter(c => c.type === 'pilihan').length;
}

// ----- Render Courses Table -----
function renderCoursesTable() {
  document.getElementById('courses-loading').style.display = 'none';
  document.getElementById('courses-table').style.display = 'table';

  const tbody = document.getElementById('courses-tbody');
  tbody.innerHTML = allCourses.map(course => `
    <tr>
      <td class="code">${course.code}</td>
      <td>${course.name}</td>
      <td>${course.credits}</td>
      <td><span class="ad-pill ad-pill-${course.type}">${course.type}</span></td>
      <td>${course.semester_level}</td>
      <td>
        <button class="ad-row-btn" onclick="loadSlots('${course.id}')">
          Lihat slot
        </button>
      </td>
      <td>
        <button class="ad-row-btn danger" onclick="deleteCourse('${course.id}')">
          <i class="ti ti-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

// ----- Populate Course Selects -----
function populateCourseSelects() {
  const opts = allCourses.map(c =>
    `<option value="${c.id}">${c.name} (${c.code})</option>`
  ).join('');
  document.getElementById('slot-course-id').innerHTML = opts;
  document.getElementById('slot-course-filter').innerHTML =
    `<option value="">Semua matkul</option>` + opts;
}

// ----- Load Slots -----
async function loadSlots(courseId) {
  showTab('slots');
  document.getElementById('slot-course-filter').value = courseId;

  try {
    const data = await api.getSlots(courseId);
    allSlots = data.slots || data;

    updateStats();
    document.getElementById('ad-stat-slots').textContent = allSlots.length;

    if (allSlots.length === 0) {
      document.getElementById('slots-table').style.display = 'none';
      document.getElementById('slots-loading').style.display = 'block';
      document.getElementById('slots-loading').innerHTML =
        '<div class="dh-empty-text">Belum ada slot untuk matkul ini</div>';
      return;
    }

    renderSlotsTable();

  } catch (error) {
    alert('Gagal load slot: ' + error.message);
  }
}

// ----- Render Slots Table -----
function renderSlotsTable() {
  document.getElementById('slots-loading').style.display = 'none';
  document.getElementById('slots-table').style.display = 'table';

  const tbody = document.getElementById('slots-tbody');
  tbody.innerHTML = allSlots.map(slot => `
    <tr>
      <td>${slot.class_name}</td>
      <td>${slot.day}</td>
      <td>${slot.start_time?.slice(0,5)}</td>
      <td>${slot.end_time?.slice(0,5)}</td>
      <td>${slot.room}</td>
      <td>${slot.lecturer}</td>
      <td>
        <button class="ad-row-btn danger" onclick="deleteSlot('${slot.id}')">
          <i class="ti ti-trash"></i>
        </button>
      </td>
    </tr>
  `).join('');
}

// ----- Modal Helpers -----
function openAddCourse() {
  document.getElementById('modal-course').style.display = 'flex';
}

function openAddSlot() {
  document.getElementById('modal-slot').style.display = 'flex';
}

function closeModal(id) {
  document.getElementById(id).style.display = 'none';
}

// ----- Add Course -----
async function addCourse() {
  const code = document.getElementById('course-code').value.trim();
  const name = document.getElementById('course-name').value.trim();
  const credits = parseInt(document.getElementById('course-credits').value);
  const semester_level = parseInt(document.getElementById('course-semester').value);
  const type = document.getElementById('course-type').value;

  if (!code || !name || !credits || !semester_level) {
    alert('Semua field harus diisi');
    return;
  }

  const saveText = document.getElementById('course-save-text');
  saveText.textContent = 'Menyimpan...';

  try {
    await api.addCourse({ code, name, credits, type, semester_level });
    closeModal('modal-course');
    await loadData();

    // Clear form
    ['course-code','course-name','course-credits','course-semester'].forEach(id => {
      document.getElementById(id).value = '';
    });

  } catch (error) {
    alert('Gagal tambah matkul: ' + error.message);
  } finally {
    saveText.textContent = 'Simpan';
  }
}

// ----- Add Slot -----
async function addSlot() {
  const course_id = document.getElementById('slot-course-id').value;
  const class_name = document.getElementById('slot-class-name').value.trim();
  const room = document.getElementById('slot-room').value.trim();
  const day = document.getElementById('slot-day').value;
  const start_time = document.getElementById('slot-start').value;
  const end_time = document.getElementById('slot-end').value;
  const lecturer = document.getElementById('slot-lecturer').value.trim();

  if (!class_name || !room || !lecturer) {
    alert('Semua field harus diisi');
    return;
  }

  if (start_time >= end_time) {
    alert('Jam selesai harus lebih dari jam mulai');
    return;
  }

  const saveText = document.getElementById('slot-save-text');
  saveText.textContent = 'Menyimpan...';

  try {
    await api.addSlot({ course_id, class_name, room, day, start_time, end_time, lecturer });
    closeModal('modal-slot');
    await loadSlots(course_id);

  } catch (error) {
    alert('Gagal tambah slot: ' + error.message);
  } finally {
    saveText.textContent = 'Simpan';
  }
}

// ----- Delete Course -----
async function deleteCourse(courseId) {
  const yakin = await customConfirm('Hapus Mata Kuliah', 'Apakah Anda yakin ingin menghapus mata kuliah ini? Semua slot kelas di dalamnya akan ikut terhapus.', true);
  if (!yakin) return;
  try {
    await api.deleteCourse(courseId);
    await loadData();
  } catch (error) {
    alert('Gagal hapus: ' + error.message);
  }
}

// ----- Delete Slot -----
async function deleteSlot(slotId) {
  const yakin = await customConfirm('Hapus Slot Kelas', 'Apakah Anda yakin ingin menghapus slot kelas ini?', true);
  if (!yakin) return;
  try {
    await api.deleteSlot(slotId);
    const courseId = document.getElementById('slot-course-filter').value;
    if (courseId) await loadSlots(courseId);
  } catch (error) {
    alert('Gagal hapus slot: ' + error.message);
  }
}

// ----- Filter slots by course -----
document.getElementById('slot-course-filter').addEventListener('change', (e) => {
  if (e.target.value) loadSlots(e.target.value);
});

// ----- Logout -----
function adminLogout() {
  localStorage.clear();
  window.location.href = 'login.html';
}

loadData();