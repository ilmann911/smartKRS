/* ============================================
   SmartKRS — Preferences Logic
   ============================================ */

if (!api.isLoggedIn()) window.location.href = 'login.html';

const userRaw = localStorage.getItem('smartkrs_user');
const user = userRaw ? JSON.parse(userRaw) : null;
if (user) {
  document.getElementById('sb-avatar').textContent = user.name.charAt(0).toUpperCase();
  document.getElementById('sb-user-name').textContent = user.name;
  document.getElementById('sb-user-email').textContent = user.email;
}

// ----- State -----
let selectedDays = [];
let selectedStartTime = '06:30';
let selectedEndTime = '18:30';
let selectedGap = 120;

const startTimeSlots = ['06:30','07:30','08:30','09:30','10:30','11:30','12:30'];
const endTimeSlots = ['13:30','14:30','15:30','16:30','17:30','18:30','19:30','20:30','21:30'];

// ----- Load Preferences dari BE -----
async function loadPreferences() {
  try {
    const data = await api.getPreferences();
    const prefs = data.preferences || data;

    // Set days
    selectedDays = prefs.allowed_days || [];
    document.querySelectorAll('.pr-day').forEach(pill => {
      if (selectedDays.includes(pill.dataset.day)) {
        pill.classList.add('selected');
      }
    });

    // Set start time
    const startTime = prefs.earliest_start_time?.slice(0, 5) || '06:30';
    selectedStartTime = startTime;
    document.getElementById('pr-start-display').textContent = startTime;
    const startIdx = startTimeSlots.indexOf(startTime);
    if (startIdx >= 0) document.getElementById('pr-start-slider').value = startIdx;

    // Set end time
    const endTime = prefs.latest_end_time?.slice(0, 5) || '18:30';
    selectedEndTime = endTime;
    document.getElementById('pr-end-display').textContent = endTime;
    const endIdx = endTimeSlots.indexOf(endTime);
    if (endIdx >= 0) document.getElementById('pr-end-slider').value = endIdx;

    // Set gap
    selectedGap = prefs.max_gap_minutes || 120;
    document.querySelectorAll('.pr-gap-pill').forEach(pill => {
      pill.classList.toggle('selected', parseInt(pill.dataset.gap) === selectedGap);
    });

  } catch (error) {
    showAlert('Gagal memuat preferensi: ' + error.message);
  }
}

// ----- Day Picker -----
document.querySelectorAll('.pr-day').forEach(pill => {
  pill.addEventListener('click', () => {
    const day = pill.dataset.day;
    pill.classList.toggle('selected');
    if (pill.classList.contains('selected')) {
      if (!selectedDays.includes(day)) selectedDays.push(day);
    } else {
      selectedDays = selectedDays.filter(d => d !== day);
    }
  });
});

// ----- Start Slider -----
document.getElementById('pr-start-slider').addEventListener('input', (e) => {
  const val = parseInt(e.target.value);
  selectedStartTime = startTimeSlots[val];
  document.getElementById('pr-start-display').textContent = selectedStartTime;
});

// ----- End Slider -----
document.getElementById('pr-end-slider').addEventListener('input', (e) => {
  const val = parseInt(e.target.value);
  selectedEndTime = endTimeSlots[val];
  document.getElementById('pr-end-display').textContent = selectedEndTime;
});

// ----- Gap Picker -----
document.querySelectorAll('.pr-gap-pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.pr-gap-pill').forEach(p => p.classList.remove('selected'));
    pill.classList.add('selected');
    selectedGap = parseInt(pill.dataset.gap);
  });
});

// ----- Alert -----
function showAlert(msg, type = 'error') {
  const el = document.getElementById('pr-alert');
  el.textContent = msg;
  el.className = `alert alert-${type} show`;
  setTimeout(() => { el.className = 'alert'; }, 3000);
}

// ----- Save -----
async function savePreferences() {
  if (selectedDays.length === 0) {
    showAlert('Pilih minimal 1 hari kuliah');
    return;
  }

  const saveText = document.getElementById('pr-save-text');
  saveText.textContent = 'Menyimpan...';

  try {
    await api.updatePreferences({
      allowed_days: selectedDays,
      earliest_start_time: selectedStartTime + ':00',
      latest_end_time: selectedEndTime + ':00',
      max_gap_minutes: selectedGap,
    });
    showAlert('Preferensi berhasil disimpan!', 'success');
  } catch (error) {
    showAlert('Gagal menyimpan: ' + error.message);
  } finally {
    saveText.textContent = 'Simpan preferensi';
  }
}

// ----- Reset -----
async function resetPreferences() { 
  const yakin = await customConfirm('Reset Preferensi', 'Apakah Anda yakin ingin meriset preferensi kembali ke pengaturan awal?');
  if (!yakin) return;
  selectedDays = ['Senin', 'Selasa', 'Rabu', 'Kamis'];
  selectedStartTime = '06:30';
  selectedEndTime = '18:30';
  selectedGap = 120;

  document.querySelectorAll('.pr-day').forEach(p => {
    p.classList.toggle('selected', selectedDays.includes(p.dataset.day));
  });
  document.getElementById('pr-start-slider').value = 0;
  document.getElementById('pr-start-display').textContent = '06:30';
  document.getElementById('pr-end-slider').value = 5;
  document.getElementById('pr-end-display').textContent = '18:30';
  document.querySelectorAll('.pr-gap-pill').forEach(p => {
    p.classList.toggle('selected', parseInt(p.dataset.gap) === 120);
  });
}

loadPreferences();