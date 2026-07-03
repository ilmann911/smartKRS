/* ============================================
   SmartKRS — Select Courses Logic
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
let allCourses = [];
let selectedCourseIds = new Set();
let currentFilter = 'all';
let searchQuery = '';

// ----- Load Courses dari BE -----
async function loadCourses() {
  try {
    const data = await api.getCourses();
    allCourses = data.courses || data;
    renderCourses();
    document.getElementById('courses-loading').style.display = 'none';
    document.getElementById('courses-container').style.display = 'block';
  } catch (error) {
    document.getElementById('courses-loading').innerHTML = `
      <div class="dh-empty-icon"><i class="ti ti-alert-circle"></i></div>
      <div class="dh-empty-text">Gagal memuat matkul: ${error.message}</div>
    `;
  }
}

// ----- Render Courses -----
function renderCourses() {
  const wajibList = document.getElementById('list-wajib');
  const pilihanList = document.getElementById('list-pilihan');
  const labelWajib = document.getElementById('label-wajib');
  const labelPilihan = document.getElementById('label-pilihan');

  // Filter by type & search
  const filtered = allCourses.filter(course => {
    const matchType = currentFilter === 'all' || course.type === currentFilter;
    const matchSearch = course.name.toLowerCase().includes(searchQuery) ||
                        course.code.toLowerCase().includes(searchQuery);
    return matchType && matchSearch;
  });

  const wajib = filtered.filter(c => c.type === 'wajib');
  const pilihan = filtered.filter(c => c.type === 'pilihan');

  // Render wajib
  wajibList.innerHTML = wajib.map(course => renderCourseItem(course)).join('');
  labelWajib.style.display = wajib.length === 0 ? 'none' : 'block';

  // Render pilihan
  pilihanList.innerHTML = pilihan.map(course => renderCourseItem(course)).join('');
  labelPilihan.style.display = pilihan.length === 0 ? 'none' : 'block';

  // Re-attach click events
  document.querySelectorAll('.course-item').forEach(item => {
    item.addEventListener('click', () => toggleCourse(item.dataset.id));
  });
}

function renderCourseItem(course) {
  const isSelected = selectedCourseIds.has(course.id);
  return `
    <div class="course-item ${isSelected ? 'selected' : ''}" data-id="${course.id}" data-credits="${course.credits}">
      <div class="course-check">${isSelected ? '<i class="ti ti-check"></i>' : ''}</div>
      <div class="course-info">
        <div class="course-name">${course.name}</div>
        <div class="course-code">${course.code}${course.semester_level ? ` · Semester ${course.semester_level}` : ''}</div>
      </div>
      <div class="course-meta">
        <span class="pill ${course.type === 'pilihan' ? 'pill-pilihan' : ''}">${course.type}</span>
        <span class="sks-num">${course.credits} SKS</span>
      </div>
    </div>
  `;
}

// ----- Toggle Course Selection -----
function toggleCourse(courseId) {
  if (selectedCourseIds.has(courseId)) {
    selectedCourseIds.delete(courseId);
  } else {
    selectedCourseIds.add(courseId);
  }
  updateSKSCounter();
  renderCourses();
}

// ----- Update SKS Counter -----
function updateSKSCounter() {
  let totalSks = 0;
  selectedCourseIds.forEach(id => {
    const course = allCourses.find(c => c.id === id);
    if (course) totalSks += parseInt(course.credits);
  });

  document.getElementById('sks-count').textContent = totalSks;

  // Progress bar
  const pct = Math.min((totalSks / 24) * 100, 100);
  const bar = document.getElementById('sks-bar');
  bar.style.width = `${pct}%`;
  bar.className = 'sc-progress-fill';
  if (totalSks > 24) bar.classList.add('danger');
  else if (totalSks >= 20) bar.classList.add('warning');

  // Generate button
  const btn = document.getElementById('generate-btn');
  const btnText = document.getElementById('generate-text');
  if (selectedCourseIds.size === 0) {
    btn.disabled = true;
    btnText.textContent = 'Pilih matkul dulu';
  } else {
    btn.disabled = false;
    btnText.textContent = `Generate ${selectedCourseIds.size} matkul`;
  }
}

// ----- Filter -----
function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('.chip').forEach(chip => {
    chip.classList.toggle('active', chip.dataset.filter === filter);
  });
  renderCourses();
}

// ----- Search -----
document.getElementById('search-input').addEventListener('input', (e) => {
  searchQuery = e.target.value.toLowerCase().trim();
  renderCourses();
});

// ----- Generate Schedule -----
async function generateSchedule() {
  if (selectedCourseIds.size === 0) return;

  const btn = document.getElementById('generate-btn');
  const btnText = document.getElementById('generate-text');
  btn.disabled = true;
  btnText.textContent = 'Generating...';

  try {
    const result = await api.generateSchedule({
      course_ids: [...selectedCourseIds],
    });

    // Simpen hasil generate ke localStorage buat dibaca di results page
    localStorage.setItem('smartkrs_results', JSON.stringify(result));

    // Redirect ke results
    window.location.href = 'results.html';

  } catch (error) {
    alert('Gagal generate jadwal: ' + error.message);
    btn.disabled = false;
    btnText.textContent = `Generate ${selectedCourseIds.size} matkul`;
  }
}

// ----- Init -----
loadCourses();