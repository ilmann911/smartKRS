/* ============================================
   SmartKRS — API Helper
   Wrapper untuk fetch ke backend
   ============================================ */

// Base URL backend 
const API_BASE_URL = 
  window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
    ? 'http://localhost:3000/api'
    : 'https://smartkrs-production.up.railway.app/api';
// ----- Token Management -----
function getToken() {
  return localStorage.getItem('smartkrs_token');
}

function setToken(token) {
  localStorage.setItem('smartkrs_token', token);
}

function removeToken() {
  localStorage.removeItem('smartkrs_token');
}

// ----- Main Fetch Helper -----
async function apiRequest(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;

  // Default headers
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  // Auto-attach Bearer token 
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Parse JSON response
    const data = await response.json();

    // Kalo response gak OK (4xx/5xx), throw error
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        removeToken();
        localStorage.removeItem('smartkrs_user');
        window.location.href = 'login.html';
        return;
      }
        throw new Error(data.message || `HTTP ${response.status}`);
    }

    return data;
  } catch (error) {
    // Network error (BE mati, dll)
    if (error.message === 'Failed to fetch') {
      throw new Error('Gak bisa connect ke server. Pastikan backend nyala di port 3000.');
    }
    throw error;
  }
}

// ----- Auth Methods -----
const api = {
  // Register mahasiswa baru
  register: (data) => apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Login
  login: (data) => apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify(data),
  }),

  // Profile
  getProfile: () => apiRequest('/profile'),

  // Token helpers
  setToken,
  getToken,
  removeToken,
  isLoggedIn: () => !!getToken(),
  
  // Preferences
  getPreferences: () => apiRequest('/preferences'),
  updatePreferences: (data) => apiRequest('/preferences', {
    method: 'PUT',
    body: JSON.stringify(data),
  }),

  // Courses
  getCourses: () => apiRequest('/courses'),

  // Schedules
  generateSchedule: (data) => apiRequest('/schedules/generate', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  saveSchedule: (data) => apiRequest('/schedules/save', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  getMySchedules: () => apiRequest('/schedules/my'),
  deleteSchedule: (id) => apiRequest(`/schedules/${id}`, {
    method: 'DELETE',
  }),
  // Admin — Courses
  addCourse: (data) => apiRequest('/courses', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  deleteCourse: (id) => apiRequest(`/courses/${id}`, {
    method: 'DELETE',
  }),

  // Admin — Slots
  getSlots: (courseId) => apiRequest(`/slots/course/${courseId}`),
  addSlot: (data) => apiRequest('/slots', {
    method: 'POST',
    body: JSON.stringify(data),
  }),
  deleteSlot: (id) => apiRequest(`/slots/${id}`, {
    method: 'DELETE',
  }),

  getUsers: () => apiRequest('/auth/users'),
};

// ============================================
// Custom Confirm Dialog (Global Utility)
// ============================================
window.customConfirm = function (title, message, isDanger = false) {
  return new Promise((resolve) => {
    // 1. Membuat overlay latar belakang (blur)
    const overlay = document.createElement('div');
    overlay.style.position = 'fixed';
    overlay.style.top = '0';
    overlay.style.left = '0';
    overlay.style.width = '100vw';
    overlay.style.height = '100vh';
    overlay.style.backgroundColor = 'rgba(0, 0, 0, 0.4)';
    overlay.style.backdropFilter = 'blur(4px)';
    overlay.style.display = 'flex';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.zIndex = '9999';
    overlay.style.opacity = '0';
    overlay.style.transition = 'opacity 0.2s ease';

    // 2. Membuat kotak modal dialog
    const modal = document.createElement('div');
    modal.style.background = '#FFFFFF';
    modal.style.borderRadius = '16px';
    modal.style.padding = '24px';
    modal.style.width = '90%';
    modal.style.maxWidth = '400px';
    modal.style.boxShadow = '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)';
    modal.style.transform = 'scale(0.9)';
    modal.style.transition = 'transform 0.2s ease';
    modal.style.fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

    // 3. Judul Modal
    const titleEl = document.createElement('h3');
    titleEl.textContent = title;
    titleEl.style.margin = '0 0 8px 0';
    titleEl.style.fontSize = '18px';
    titleEl.style.fontWeight = '600';
    titleEl.style.color = '#1A1A1A';

    // 4. Deskripsi/Pesan
    const msgEl = document.createElement('p');
    msgEl.textContent = message;
    msgEl.style.margin = '0 0 24px 0';
    msgEl.style.fontSize = '14px';
    msgEl.style.color = '#5F5E5A';
    msgEl.style.lineHeight = '1.5';

    // 5. Container Tombol
    const btnContainer = document.createElement('div');
    btnContainer.style.display = 'flex';
    btnContainer.style.justifyContent = 'flex-end';
    btnContainer.style.gap = '12px';

    // 6. Tombol Batal
    const cancelBtn = document.createElement('button');
    cancelBtn.textContent = 'Batal';
    cancelBtn.style.padding = '10px 18px';
    cancelBtn.style.borderRadius = '8px';
    cancelBtn.style.border = '1px solid rgba(0, 0, 0, 0.12)';
    cancelBtn.style.background = '#FFFFFF';
    cancelBtn.style.color = '#5F5E5A';
    cancelBtn.style.fontSize = '14px';
    cancelBtn.style.fontWeight = '500';
    cancelBtn.style.cursor = 'pointer';
    cancelBtn.style.transition = 'background 0.15s';
    cancelBtn.onmouseenter = () => cancelBtn.style.background = '#FAF8F2';
    cancelBtn.onmouseleave = () => cancelBtn.style.background = '#FFFFFF';

    // 7. Tombol Ya / Konfirmasi
    const confirmBtn = document.createElement('button');
    confirmBtn.textContent = 'Ya';
    confirmBtn.style.padding = '10px 18px';
    confirmBtn.style.borderRadius = '8px';
    confirmBtn.style.border = 'none';
    
    // Warna tombol menyesuaikan bahaya tindakan (merah jika isDanger, biru jika normal)
    if (isDanger) {
      confirmBtn.style.background = '#A32D2D'; // Danger red
      confirmBtn.style.color = '#FFFFFF';
    } else {
      confirmBtn.style.background = '#185FA5'; // Accent blue
      confirmBtn.style.color = '#FFFFFF';
    }
    
    confirmBtn.style.fontSize = '14px';
    confirmBtn.style.fontWeight = '500';
    confirmBtn.style.cursor = 'pointer';
    confirmBtn.style.transition = 'opacity 0.15s';
    confirmBtn.onmouseenter = () => confirmBtn.style.opacity = '0.9';
    confirmBtn.onmouseleave = () => confirmBtn.style.opacity = '1';

    // Menyusun elemen modal ke dalam DOM
    btnContainer.appendChild(cancelBtn);
    btnContainer.appendChild(confirmBtn);
    modal.appendChild(titleEl);
    modal.appendChild(msgEl);
    modal.appendChild(btnContainer);
    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Animasi Fade-In & Zoom-In saat muncul
    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
      modal.style.transform = 'scale(1)';
    });

    // Fungsi penutup modal dengan animasi Fade-Out
    const close = (result) => {
      overlay.style.opacity = '0';
      modal.style.transform = 'scale(0.9)';
      setTimeout(() => {
        document.body.removeChild(overlay);
        resolve(result);
      }, 200);
    };

    // Event Handler
    cancelBtn.onclick = () => close(false);
    confirmBtn.onclick = () => close(true);
    overlay.onclick = (e) => {
      if (e.target === overlay) close(false);
    };
  });
};