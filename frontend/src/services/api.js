const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '')

const defaultHeaders = {
  'Content-Type': 'application/json',
}

const buildOptions = (options = {}) => ({
  credentials: 'include',
  ...options,
  headers: {
    ...(options.body instanceof FormData ? {} : defaultHeaders),
    ...(options.headers ?? {}),
  },
})

export const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${API_BASE_URL}${path}`, buildOptions(options))
  const contentType = response.headers.get('content-type') ?? ''
  const payload = contentType.includes('application/json') ? await response.json() : null

  if (!response.ok) {
    throw new Error(payload?.message ?? 'Request failed.')
  }

  return payload
}

export const authApi = {
  signup: (body) =>
    apiRequest('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  login: (body) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  logout: () =>
    apiRequest('/auth/logout', {
      method: 'POST',
    }),
  me: () => apiRequest('/auth/me'),
}

export const userDataApi = {
  getMe: () => apiRequest('/user-data/me'),
  saveProgress: (progress) =>
    apiRequest('/user-data/progress', {
      method: 'PUT',
      body: JSON.stringify({ progress }),
    }),
  // Surgically update specific progress sub-fields without overwriting the whole object.
  // fields: { 'completedTopics.java:arrays': true, 'streak.current': 5 }
  patchProgress: (fields) =>
    apiRequest('/user-data/progress', {
      method: 'PATCH',
      body: JSON.stringify({ fields }),
    }),
  submitFeedback: (payload) =>
    apiRequest('/user-data/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getNotes: () => apiRequest('/user-data/notes'),
  createNote: (payload) =>
    apiRequest('/user-data/notes', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateNote: (id, payload) =>
    apiRequest(`/user-data/notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteNote: (id) =>
    apiRequest(`/user-data/notes/${id}`, {
      method: 'DELETE',
    }),
  getRoutines: () => apiRequest('/user-data/routines'),
  createRoutine: (payload) =>
    apiRequest('/user-data/routines', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateRoutine: (id, payload) =>
    apiRequest(`/user-data/routines/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteRoutine: (id) =>
    apiRequest(`/user-data/routines/${id}`, {
      method: 'DELETE',
    }),
  getPracticeAttempt: (attemptKey) =>
    apiRequest(`/user-data/practice-attempts/${encodeURIComponent(attemptKey)}`),
  savePracticeAttempt: (attemptKey, attempt) =>
    apiRequest(`/user-data/practice-attempts/${encodeURIComponent(attemptKey)}`, {
      method: 'PUT',
      body: JSON.stringify({ attempt }),
    }),
  getPreferences: () => apiRequest('/user-data/preferences'),
  savePreferences: (preferences) =>
    apiRequest('/user-data/preferences', {
      method: 'PUT',
      body: JSON.stringify({ preferences }),
    }),
}

// /api/user/* — spec-aligned endpoints.
// These provide the exact API surface described in the requirements.
export const userApi = {
  // GET /api/user/me — returns { user: { id, name, email } }
  getMe: () => apiRequest('/user/me'),

  // PUT /api/user/update-progress — updates progress% for a specific subject
  // body: { subject: 'java', progress: 75 }
  updateProgress: (subject, progress) =>
    apiRequest('/user/update-progress', {
      method: 'PUT',
      body: JSON.stringify({ subject, progress }),
    }),

  // PUT /api/user/update-quiz — surgically updates quiz stats for a subject
  // body: { subject: 'java', levelsDone: 5, accuracy: 88, speedScore: 72 }
  updateQuiz: (subject, stats) =>
    apiRequest('/user/update-quiz', {
      method: 'PUT',
      body: JSON.stringify({ subject, ...stats }),
    }),
}

export const companyProgressApi = {
  getAll: () => apiRequest('/progress'),
  getOne: (companyName) => apiRequest(`/progress/${encodeURIComponent(companyName)}`),
  save: (companyName, progress) =>
    apiRequest(`/progress/${encodeURIComponent(companyName)}`, {
      method: 'PUT',
      body: JSON.stringify(progress),
    }),
}

export const codeApi = {
  getCategories: () => apiRequest('/code/categories'),
  getByCategory: (category) =>
    apiRequest(`/code/category/${encodeURIComponent(category)}`),
  getProblem: (id) => apiRequest(`/code/problem/${id}`),
}

export const feedbackApi = {
  submit: (payload) =>
    apiRequest('/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitHelpful: (payload) =>
    apiRequest('/feedback/helpful', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getAll: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`/feedback${query ? `?${query}` : ''}`)
  },
  updateStatus: (id, payload) =>
    apiRequest(`/feedback/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
}

export const resumeApi = {
  analyze: (file) => {
    const formData = new FormData()
    formData.append('resume', file)

    return apiRequest('/resume/analyze', {
      method: 'POST',
      body: formData,
    })
  },
  analyzeDemo: () => apiRequest('/resume/demo'),
}

export const placementGptApi = {
  listConversations: (query = '') => {
    const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''
    return apiRequest(`/placement-gpt/conversations${qs}`)
  },
  createConversation: (title = 'New Chat') =>
    apiRequest('/placement-gpt/conversations', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
  getConversation: (id) =>
    apiRequest(`/placement-gpt/conversations/${encodeURIComponent(id)}`),
  renameConversation: (id, title) =>
    apiRequest(`/placement-gpt/conversations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),
  deleteConversation: (id) =>
    apiRequest(`/placement-gpt/conversations/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  saveMessage: (conversationId, payload) =>
    apiRequest(
      `/placement-gpt/conversations/${encodeURIComponent(conversationId)}/messages`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    ),
}
