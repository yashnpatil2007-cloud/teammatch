import axios from 'axios';

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 60000, // 60s timeout to comfortably accommodate free-tier cold starts
});

API.interceptors.request.use((config) => {
  const token = localStorage.getItem('teammatch_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

API.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('teammatch_token');
      localStorage.removeItem('teammatch_user');
      window.dispatchEvent(new Event('teammatch:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const errMsg = (e) => {
  if (e?.code === 'ECONNABORTED' || (typeof e?.message === 'string' && e.message.toLowerCase().includes('timeout'))) {
    return 'The server took longer than expected to respond. On the free tier, the backend sleeps when inactive and can take 30-45 seconds to wake up. Please wait a moment and try again.';
  }
  if (e?.message === 'Network Error' || e?.code === 'ERR_NETWORK') {
    return 'Unable to reach the server. The backend may be spinning up from sleep or your connection was interrupted. Please retry in a few seconds.';
  }
  return e?.response?.data?.message || e?.message || 'Something went wrong. Please try again.';
};

export const resolveFileUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }
  const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  const backendBase = apiBase.replace(/\/api\/?$/, '');
  const cleanPath = url.startsWith('/') ? url : `/${url}`;
  return `${backendBase}${cleanPath}`;
};

export const authApi = {
  login: (email, password, entityId) => API.post('/auth/login', { email, password, entityId }).then((r) => r.data),
  register: (payload) => API.post('/auth/register', payload).then((r) => r.data),
  oauth: (payload) => API.post('/auth/oauth', payload).then((r) => r.data),
  providers: () => API.get('/auth/providers').then((r) => r.data),
  me: () => API.get('/auth/me').then((r) => r.data),
  sendOfficialOtp: (email, entityId) => API.post('/auth/send-official-otp', { email, entityId }).then((r) => r.data),
  verifyOfficialOtp: (email, entityId, otp) => API.post('/auth/verify-official-otp', { email, entityId, otp }).then((r) => r.data),
  uploadRegisterPhoto: (file, onUploadProgress) => {
    const fd = new FormData();
    fd.append('photo', file);
    return API.post('/auth/upload-photo', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress,
    }).then((r) => r.data);
  },
};

export const entityApi = {
  list: (params) => API.get('/entities', { params }).then((r) => r.data),
  get: (slugOrId) => API.get(`/entities/${slugOrId}`).then((r) => r.data),
  request: (payload) => API.post('/entities/request', payload).then((r) => r.data),
  adminList: (params) => API.get('/entities/admin/all', { params }).then((r) => r.data),
  adminAnalytics: () => API.get('/entities/admin/analytics').then((r) => r.data),
  adminRequests: (params) => API.get('/entities/admin/requests', { params }).then((r) => r.data),
  adminReviewRequest: (requestId, payload) => API.put(`/entities/admin/requests/${requestId}`, payload).then((r) => r.data),
  uploadLogo: (formData, onProgress) =>
    API.post('/entities/upload-logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
  uploadBanner: (formData, onProgress) =>
    API.post('/entities/upload-banner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
  create: (payload) => API.post('/entities', payload).then((r) => r.data),
  update: (id, payload) => API.put(`/entities/${id}`, payload).then((r) => r.data),
  updateStatus: (id, payload) => API.patch(`/entities/${id}/status`, payload).then((r) => r.data),
  remove: (id, force = false) => API.delete(`/entities/${id}${force ? '?force=true' : ''}`).then((r) => r.data),
  assignAdmin: (id, payload) => API.post(`/entities/${id}/assign-admin`, payload).then((r) => r.data),
};

export const entityAdminApi = {
  overview: (params) => API.get('/entity-admin/overview', { params }).then((r) => r.data),
  users: (params) => API.get('/entity-admin/users', { params }).then((r) => r.data),
  approveUser: (userId, payload) => API.put(`/entity-admin/users/${userId}/approval`, payload).then((r) => r.data),
  updateRole: (userId, role) => API.put(`/entity-admin/users/${userId}/role`, { role }).then((r) => r.data),
  updateStatus: (userId, payload) => API.put(`/entity-admin/users/${userId}/status`, payload).then((r) => r.data),
  getSettings: (params) => API.get('/entity-admin/settings', { params }).then((r) => r.data),
  updateSettings: (payload) => API.put('/entity-admin/settings', payload).then((r) => r.data),
  uploadLogo: (formData, onProgress) =>
    API.post('/entity-admin/upload-logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
  uploadBanner: (formData, onProgress) =>
    API.post('/entity-admin/upload-banner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
};

export const problemApi = {
  list: (params) => API.get('/problems', { params }).then((r) => r.data),
  get: (id) => API.get(`/problems/${id}`).then((r) => r.data),
  create: (payload) => API.post('/problems', payload).then((r) => r.data),
  update: (id, payload) => API.put(`/problems/${id}`, payload).then((r) => r.data),
  remove: (id) => API.delete(`/problems/${id}`).then((r) => r.data),
  analyze: (title, description) => API.post('/problems/analyze', { title, description }).then((r) => r.data),
  uploadImage: (formData, onProgress) =>
    API.post('/problems/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
};

export const competitionApi = {
  list: (params) => API.get('/competitions', { params }).then((r) => Array.isArray(r.data) ? r.data : (r.data?.competitions || [])),
  listOpen: (params) => API.get('/competitions', { params: { ...params, open: 'true' } }).then((r) => Array.isArray(r.data) ? r.data : (r.data?.competitions || [])),
  get: (id) => API.get(`/competitions/${id}`).then((r) => r.data),
  create: (payload) => API.post('/competitions', payload).then((r) => r.data),
  update: (id, payload) => API.put(`/competitions/${id}`, payload).then((r) => r.data),
  updateStatus: (id, status) => API.patch(`/competitions/${id}/status`, { status }).then((r) => r.data),
  assignJudges: (id, payload) => API.post(`/competitions/${id}/judges`, payload).then((r) => r.data),
  publishResults: (id, payload) => API.post(`/competitions/${id}/results`, payload).then((r) => r.data),
  teams: (id) => API.get(`/competitions/${id}/teams`).then((r) => Array.isArray(r.data) ? r.data : (r.data?.teams || [])),
  remove: (id, force = false) => API.delete(`/competitions/${id}${force ? '?force=true' : ''}`).then((r) => r.data),
  addDiscussion: (id, payload) => API.post(`/competitions/${id}/discussions`, payload).then((r) => r.data),
  replyDiscussion: (id, postId, payload) => API.post(`/competitions/${id}/discussions/${postId}/reply`, payload).then((r) => r.data),
  updateFaqs: (id, faqs) => API.put(`/competitions/${id}/faqs`, { faqs }).then((r) => r.data),
  toggleLike: (id) => API.post(`/competitions/${id}/like`).then((r) => r.data),
  recordShare: (id) => API.post(`/competitions/${id}/share`).then((r) => r.data),
  addReview: (id, payload) => API.post(`/competitions/${id}/reviews`, payload).then((r) => r.data),
  listPostsFeed: (params) => API.get('/competitions/posts/feed', { params }).then((r) => (Array.isArray(r.data) ? r.data : [])),
  uploadPostImage: (formData, onProgress) =>
    API.post('/competitions/posts/upload-image', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
  createPost: (compId, payload) => API.post(`/competitions/${compId}/posts`, payload).then((r) => r.data),
  deletePost: (compId, postId) => API.delete(`/competitions/${compId}/posts/${postId}`).then((r) => r.data),
  togglePostLike: (postId) => API.post(`/competitions/posts/${postId}/like`).then((r) => r.data),
  commentPost: (postId, text) => API.post(`/competitions/posts/${postId}/comment`, { text }).then((r) => r.data),
  sharePost: (postId) => API.post(`/competitions/posts/${postId}/share`).then((r) => r.data),
  uploadBanner: (formData, onProgress) =>
    API.post('/competitions/upload-banner', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
  deleteBanner: (id) => API.delete(`/competitions/${id}/banner`).then((r) => r.data),
};

export const teamApi = {
  list: (params) => API.get('/teams', { params }).then((r) => r.data),
  mine: () => API.get('/teams/mine').then((r) => r.data),
  get: (id) => API.get(`/teams/${id}`).then((r) => r.data),
  create: (payload) => API.post('/teams', payload).then((r) => r.data),
  update: (id, payload) => API.put(`/teams/${id}`, payload).then((r) => r.data),
  updateMemberRoles: (id, memberRoles) => API.put(`/teams/${id}/member-roles`, { memberRoles }).then((r) => r.data),
  moderate: (id, payload) => API.put(`/teams/admin/${id}/moderate`, payload).then((r) => r.data),
  remove: (id) => API.delete(`/teams/${id}`).then((r) => r.data),
  removeMember: (id, userId) => API.post(`/teams/${id}/remove-member`, { userId }).then((r) => r.data),
  uploadLogo: (teamId, formData, onProgress) => {
    const url = teamId ? `/teams/${teamId}/logo` : '/teams/upload-logo';
    return API.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data);
  },
  deleteLogo: (teamId) => API.delete(`/teams/${teamId}/logo`).then((r) => r.data),
  match: (paramsOrProblemId) => {
    const params =
      typeof paramsOrProblemId === 'object' && paramsOrProblemId !== null
        ? paramsOrProblemId
        : { problemId: paramsOrProblemId };
    return API.get('/teams/match', { params }).then((r) => r.data);
  },
  requestJoin: (teamId) => API.post(`/teams/${teamId}/request-join`).then((r) => r.data),
  analyze: (teamId) => API.get(`/teams/${teamId}/analyze`).then((r) => r.data),
  invite: (teamId, userId) => API.post(`/teams/${teamId}/invite`, { userId }).then((r) => r.data),
  respond: (teamId, userId, action) => API.post(`/teams/${teamId}/respond`, { userId, action }).then((r) => r.data),
  joinByCode: (inviteCode) => API.post('/teams/join-by-code', { inviteCode }).then((r) => r.data),
  workspace: (teamId) => API.get(`/teams/${teamId}/workspace`).then((r) => r.data),
  progress: (teamId) => API.get(`/teams/${teamId}/progress`).then((r) => r.data),
  createTask: (teamId, payload) => API.post(`/teams/${teamId}/tasks`, payload).then((r) => r.data),
  updateTask: (teamId, taskId, payload) => API.put(`/teams/${teamId}/tasks/${taskId}`, payload).then((r) => r.data),
  deleteTask: (teamId, taskId) => API.delete(`/teams/${teamId}/tasks/${taskId}`).then((r) => r.data),
  addMilestone: (teamId, payload) => API.post(`/teams/${teamId}/milestones`, payload).then((r) => r.data),
  updateMilestone: (teamId, milestoneId, payload) => API.put(`/teams/${teamId}/milestones/${milestoneId}`, payload).then((r) => r.data),
  addResource: (teamId, payload) => API.post(`/teams/${teamId}/resources`, payload).then((r) => r.data),
  messages: (teamId) => API.get(`/teams/${teamId}/messages`).then((r) => r.data),
  postMessage: (teamId, text) => API.post(`/teams/${teamId}/messages`, { text }).then((r) => r.data),
};

export const userApi = {
  leaderboard: (metric) => API.get('/users/leaderboard', { params: { metric } }).then((r) => r.data),
  list: (params) => API.get('/users', { params }).then((r) => r.data),
  get: (id) => API.get(`/users/${id}`).then((r) => r.data),
  updateProfile: (payload) => API.put('/users/profile', payload).then((r) => r.data),
  submitQuiz: (payload) => API.post('/users/quiz', payload).then((r) => r.data),
  quizHistory: () => API.get('/users/me/quiz-history').then((r) => r.data),
  update: (id, payload) => API.put(`/users/${id}`, payload).then((r) => r.data),
  remove: (id) => API.delete(`/users/${id}`).then((r) => r.data),
  addCertificate: (payload) => API.post('/users/certificates', payload).then((r) => r.data),
  uploadCertificate: (formData) =>
    API.post('/users/certificates/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
  deleteCertificate: (certId) => API.delete(`/users/certificates/${certId}`).then((r) => r.data),
  uploadResume: (formData) =>
    API.post('/users/resume/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
  deleteResume: () => API.delete('/users/resume').then((r) => r.data),
  uploadProfilePhoto: (formData, onProgress) =>
    API.post('/users/profile-photo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: onProgress,
    }).then((r) => r.data),
  deleteProfilePhoto: () => API.delete('/users/profile-photo').then((r) => r.data),
  pendingCertificates: (params) => API.get('/users/certificates/pending', { params }).then((r) => r.data),
  verifyCertificate: (certId, action, rejectionReason) =>
    API.put(`/users/certificates/${certId}/verify`, { action, rejectionReason }).then((r) => r.data),
  adminDirectory: (params) => API.get('/users/admin/directory', { params }).then((r) => r.data),
  adminGetDetails: (id) => API.get(`/users/admin/${id}`).then((r) => r.data),
  adminUpdateStatus: (id, payload) => API.put(`/users/admin/${id}/status`, payload).then((r) => r.data),
  adminAuditLogs: (id) => API.get(`/users/admin/${id}/audit-logs`).then((r) => r.data),
  adminOrganizers: () => API.get('/users/admin/organizers').then((r) => r.data),
  adminCreateOrganizer: (payload) => API.post('/users/admin/organizers', payload).then((r) => r.data),
  adminAssignOrganizer: (id, payload) => API.put(`/users/admin/organizers/${id}/assign`, payload).then((r) => r.data),
  reportUser: (payload) => API.post('/users/reports', payload).then((r) => r.data),
  adminReports: () => API.get('/users/admin/reports').then((r) => r.data),
  adminResolveReport: (reportId, payload) => API.put(`/users/admin/reports/${reportId}`, payload).then((r) => r.data),
  adminSettings: () => API.get('/users/admin/settings').then((r) => r.data),
  adminUpdateSettings: (payload) => API.put('/users/admin/settings', payload).then((r) => r.data),
  fetchSecureDocumentUrl: async (fileUrlOrPath) => {
    if (!fileUrlOrPath) return '';
    if (fileUrlOrPath.startsWith('http://') || fileUrlOrPath.startsWith('https://')) {
      if (!fileUrlOrPath.includes('/uploads/certificates/') && !fileUrlOrPath.includes('/uploads/resumes/')) {
        return fileUrlOrPath;
      }
    }
    const match = fileUrlOrPath.match(/\/uploads\/(certificates|resumes)\/([^/?#]+)/);
    if (!match) return resolveFileUrl(fileUrlOrPath);
    const [, category, fileName] = match;
    const response = await API.get(`/users/documents/${category}/${fileName}`, { responseType: 'blob' });
    return URL.createObjectURL(response.data);
  },
};

export const reviewApi = {
  create: (payload) => API.post('/reviews', payload).then((r) => r.data),
  byUser: (userId) => API.get(`/reviews/${userId}`).then((r) => r.data),
  all: () => API.get('/reviews').then((r) => r.data),
};

export const quizApi = {
  list: () => API.get('/quizzes').then((r) => r.data),
  getById: (id) => API.get(`/quizzes/id/${id}`).then((r) => r.data),
  bySkill: (skill) => API.get(`/quizzes/${skill}`).then((r) => r.data),
  create: (payload) => API.post('/quizzes', payload).then((r) => r.data),
  update: (id, payload) => API.put(`/quizzes/${id}`, payload).then((r) => r.data),
  remove: (id) => API.delete(`/quizzes/${id}`).then((r) => r.data),
  grade: (skill, answers) => API.post('/quizzes/grade', { skill, answers }).then((r) => r.data),
};

export const assessmentApi = {
  overview: () => API.get('/assessments/overview').then((r) => r.data),
  aptitudeQuestions: () => API.get('/assessments/aptitude/questions').then((r) => r.data),
  submitAptitude: (payload) => API.post('/assessments/aptitude/submit', payload).then((r) => r.data),
  personalityQuestions: () => API.get('/assessments/personality/questions').then((r) => r.data),
  submitPersonality: (payload) => API.post('/assessments/personality/submit', payload).then((r) => r.data),
  technicalSkills: () => API.get('/assessments/technical/skills').then((r) => r.data),
  technicalQuestions: (skill) => API.get(`/assessments/technical/${skill}/questions`).then((r) => r.data),
  submitTechnical: (payload) => API.post('/assessments/technical/submit', payload).then((r) => r.data),
  myHistory: (params) => API.get('/assessments/my-history', { params }).then((r) => r.data),
  adminStats: () => API.get('/assessments/admin/stats').then((r) => r.data),
  addAdminQuestion: (payload) => API.post('/assessments/admin/questions', payload).then((r) => r.data),
};

export const statsApi = {
  get: () => API.get('/stats').then((r) => r.data),
  admin: () => API.get('/stats/admin').then((r) => r.data),
};

export const submissionApi = {
  submit: (payload) => API.post('/submissions', payload).then((r) => r.data),
  getByTeam: (teamId) => API.get(`/submissions/team/${teamId}`).then((r) => r.data),
  list: (params) => API.get('/submissions', { params }).then((r) => r.data),
  getOne: (id) => API.get(`/submissions/${id}`).then((r) => r.data),
  review: (id, payload) => API.post(`/submissions/${id}/review`, payload).then((r) => r.data),
  upload: (formData) =>
    API.post('/submissions/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then((r) => r.data),
};

export const notificationApi = {
  list: (params) => API.get('/notifications', { params }).then((r) => r.data),
  unreadCount: () => API.get('/notifications/unread-count').then((r) => r.data),
  markAsRead: (id) => API.put(`/notifications/${id}/read`).then((r) => r.data),
  markAllAsRead: () => API.put('/notifications/read-all').then((r) => r.data),
  delete: (id) => API.delete(`/notifications/${id}`).then((r) => r.data),
};

export const healthApi = {
  check: () => API.get('/health').then((r) => r.data),
};

export default API;
