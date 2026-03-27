
import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  timeout: 30000
});

// 请求拦截器 - 添加认证token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器 - 统一处理错误
api.interceptors.response.use(
  response => {
    // 正常响应直接返回数据
    return response.data;
  },
  error => {
    // 只有错误响应才进来
    const errorMsg = error.response?.data?.error || '请求失败';
    
    // 401 清除 token - 只有真的认证失败才清除
    if (error?.response?.status === 401) {
      localStorage.removeItem('token');
      // 只有在不是主动退出的情况下跳转到登录页
      if (!window.location.pathname.includes('/login')) {
        setTimeout(() => {
          window.location.href = '/login';
        }, 1000);
      }
    }
    
    return Promise.reject(error.response?.data || error);
  }
);

// 认证相关
export const auth = {
  login: (data) => api.post('/auth/login', data),
  register: (data) => api.post('/auth/register', data),
  getMe: () => api.get('/auth/me')
};

// 公开接口
export const publicApi = {
  getCategories: () => api.get('/public/categories'),
  searchSkills: (params) => api.get('/public/skills', { params }),
  getSkillDetail: (id) => api.get(`/public/skills/${id}`),
  getVersions: (id) => api.get(`/public/skills/${id}/versions`),
  downloadSkill: (id, versionId) => {
    let url = `/api/public/skills/${id}/download`;
    if (versionId) {
      url += `?version=${versionId}`;
    }
    window.open(url, '_blank');
  }
};

// 私有接口（需要登录）
export const privateApi = {
  checkNameExists: (name) => api.get(`/private/skills/check-name?name=${encodeURIComponent(name)}`),
  parseSkill: (formData) => api.post('/private/skills/parse', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  uploadSkill: (formData) => api.post('/private/skills/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getMySkills: () => api.get('/private/my/skills'),
  updateSkill: (id, data) => api.put(`/private/skills/${id}`, data),
  deleteSkill: (id) => api.delete(`/private/skills/${id}`),
  toggleStar: (id) => api.post(`/private/skills/${id}/star`)
};

// 管理员接口
export const adminApi = {
  getPending: () => api.get('/admin/pending'),
  approveVersion: (id) => api.post(`/admin/approve/${id}`),
  rejectVersion: (id, data) => api.post(`/admin/reject/${id}`, data),
  getUsers: () => api.get('/admin/users'),
  updateUserRole: (id, data) => api.post(`/admin/users/${id}/role`, data)
};

export default api;
