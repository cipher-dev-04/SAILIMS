import axios from 'axios';

const API_URL = 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Request Interceptor: Attach access token ──────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor: Handle 401 → auto refresh ──────────────────────────
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.data && error.response.data.detail) {
      const detail = error.response.data.detail;
      if (Array.isArray(detail)) {
        error.response.data.detail = detail
          .map((err) => {
            const loc = err.loc ? err.loc.join('.') : '';
            return `${loc ? loc + ': ' : ''}${err.msg}`;
          })
          .join(', ');
      } else if (typeof detail === 'object' && detail !== null) {
        error.response.data.detail = JSON.stringify(detail);
      }
    }

    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        try {
          const response = await axios.post(
            `${API_URL}/auth/refresh?refresh_token_str=${refreshToken}`
          );
          const { access_token, refresh_token } = response.data;
          localStorage.setItem('access_token', access_token);
          localStorage.setItem('refresh_token', refresh_token);
          originalRequest.headers['Authorization'] = `Bearer ${access_token}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// ════════════════════════════════════════════════════════════════════════════
// AUTH
// ════════════════════════════════════════════════════════════════════════════
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  logout: () => { localStorage.removeItem('access_token'); localStorage.removeItem('refresh_token'); localStorage.removeItem('user'); },
  me: () => api.get('/auth/me'),
  registerStudent: (data) => api.post('/auth/register/student', data),
  registerCollege: (data) => api.post('/auth/register/college', data),
  registerGuide: (data) => api.post('/auth/register/guide', data),
  registerCommittee: (data) => api.post('/auth/register/committee', data),
  registerHRD: (data) => api.post('/auth/register/hrd', data),
  createUser: (data) => api.post('/auth/create-user', data),
  listUsers: (params) => api.get('/auth/users', { params }),
  toggleUserActive: (userId) => api.patch(`/auth/users/${userId}/toggle-active`),
  resetPassword: (userId, password) => api.post(`/auth/admin/users/${userId}/reset-password`, { password }),
};

// ════════════════════════════════════════════════════════════════════════════
// COLLEGES
// ════════════════════════════════════════════════════════════════════════════
export const collegesAPI = {
  list: (params) => api.get('/colleges', { params }),
  get: (id) => api.get(`/colleges/${id}`),
  getMyCollege: () => api.get('/colleges/me'),
  verify: (id) => api.put(`/colleges/${id}/verify`),
  reject: (id) => api.post(`/colleges/${id}/reject`),
};

// ════════════════════════════════════════════════════════════════════════════
// STUDENTS
// ════════════════════════════════════════════════════════════════════════════
export const studentsAPI = {
  getMyProfile: () => api.get('/students/me'),
  updateProfile: (data) => api.put('/students/me', data),
  uploadBankDetails: (formData) =>
    api.post('/students/bank-details', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  getMyBankDetails: () => api.get('/students/bank-details'),
  list: (params) => api.get('/students', { params }),
  get: (id) => api.get(`/students/${id}`),
  me: () => api.get('/students/me'),
};

// ════════════════════════════════════════════════════════════════════════════
// APPLICATIONS
// ════════════════════════════════════════════════════════════════════════════
export const applicationsAPI = {
  create: (data) => api.post('/applications', data),
  list: (params) => api.get('/applications', { params }),
  get: (id) => api.get(`/applications/${id}`),
  submit: (id, formData) =>
    api.post(`/applications/${id}/submit`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  updateStatus: (id, status, remarks) =>
    api.post(`/applications/${id}/status`, { status, remarks }),
  generateOffer: (id, formData) =>
    api.post(`/applications/${id}/offer/generate`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  offerAction: (id, action) => api.post(`/applications/${id}/offer/action`, { action }),
  delete: (id) => api.delete(`/applications/${id}`),
};

// ════════════════════════════════════════════════════════════════════════════
// INTERVIEWS
// ════════════════════════════════════════════════════════════════════════════
export const interviewsAPI = {
  schedule: (data) => api.post('/interviews', data),
  list: (params) => api.get('/interviews', { params }),
  get: (id) => api.get(`/interviews/${id}`),
  submitScore: (id, data) => api.post(`/interviews/${id}/score`, data),
  cancel: (id) => api.post(`/interviews/${id}/cancel`),
};

// ════════════════════════════════════════════════════════════════════════════
// PROJECTS
// ════════════════════════════════════════════════════════════════════════════
export const projectsAPI = {
  create: (data) => api.post('/projects', data),
  list: (params) => api.get('/projects', { params }),
  get: (id) => api.get(`/projects/${id}`),
  update: (id, data) => api.put(`/projects/${id}`, data),
  // Admin shortcut approve (skips 3-tier — admin override)
  approve: (id, data) => api.put(`/projects/${id}/approve`, { status: 'Approved', ...data }),
  reject: (id, data) => api.put(`/projects/${id}/approve`, { status: 'Rejected', ...data }),
  // Tier 1: Plant HRD → moves to Pending PEC Review
  hrdReview: (id, data) => api.put(`/projects/${id}/hrd-review`, data),
  // Tier 2: PEC → moves to Pending Director Approval
  pecReview: (id, data) => api.put(`/projects/${id}/pec-review`, data),
  // Tier 3: Director → final Approved
  directorApprove: (id, data) => api.put(`/projects/${id}/director-approval`, data),
};

// ════════════════════════════════════════════════════════════════════════════
// ASSIGNMENTS
// ════════════════════════════════════════════════════════════════════════════
export const assignmentsAPI = {
  create: (data) => api.post('/assignments', data),
  list: (params) => api.get('/assignments', { params }),
  get: (id) => api.get(`/assignments/${id}`),
  getMyAssignment: () => api.get('/assignments/me'),
  update: (id, data) => api.put(`/assignments/${id}`, data),
  complete: (id) => api.post(`/assignments/${id}/complete`),
  terminate: (id, reason) => api.post(`/assignments/${id}/terminate`, { reason }),
};

// ════════════════════════════════════════════════════════════════════════════
// ATTENDANCE
// ════════════════════════════════════════════════════════════════════════════
export const attendanceAPI = {
  mark: (data) => api.post('/attendance/mark', data),
  list: (params) => api.get('/attendance/records', { params }),
  summary: (assignmentId) => api.get(`/attendance/summary/${assignmentId}`),
};

// ════════════════════════════════════════════════════════════════════════════
// REPORTS (Monthly Progress)
// ════════════════════════════════════════════════════════════════════════════
export const reportsAPI = {
  submit: (formData) =>
    api.post('/reports/submit', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: (params) => api.get('/reports/list', { params }),
  get: (id) => api.get(`/reports/${id}`),
  review: (id, data) => api.post(`/reports/${id}/review`, data),
  addGuideRemarks: (id, data) => api.post(`/reports/${id}/review`, data),
};

// ════════════════════════════════════════════════════════════════════════════
// PAYMENTS (Stipend)
// ════════════════════════════════════════════════════════════════════════════
export const paymentsAPI = {
  list: (params) => api.get('/payments', { params }),
  get: (id) => api.get(`/payments/${id}`),
  forwardToAdmin: (reportId) => api.post(`/reports/${reportId}/forward`),
  approve: (id) => api.post(`/payments/${id}/approve`),
  markDisbursed: (id, data) => api.post(`/payments/${id}/disburse`, data),
};

// ════════════════════════════════════════════════════════════════════════════
// CERTIFICATES
// ════════════════════════════════════════════════════════════════════════════
export const certificatesAPI = {
  generate: (data) => api.post('/certificates/generate', data),
  issue: (id) => api.post(`/certificates/${id}/issue`),
  list: (params) => api.get('/certificates', { params }),
  get: (id) => api.get(`/certificates/${id}`),
  download: (id) => api.get(`/certificates/${id}/download`, { responseType: 'blob' }),
};

// ════════════════════════════════════════════════════════════════════════════
// PLANTS / UNITS (for dropdowns)
// ════════════════════════════════════════════════════════════════════════════
export const plantsAPI = {
  list: () => api.get('/projects/plants'),
  units: (plantId) => api.get(`/projects/plants/${plantId}/units`),
};

export default api;
