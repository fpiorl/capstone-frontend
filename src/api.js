// TODO Warning in produzione andrebbe cambiato localhost, pero a scopo dimostrativo lo lascio
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const TOKEN_KEY = 'rag_jwt_token'

const getStoredToken = () => localStorage.getItem(TOKEN_KEY)

const setStoredToken = (token) => {
  localStorage.setItem(TOKEN_KEY, token)
}

const clearStoredToken = () => {
  localStorage.removeItem(TOKEN_KEY)
}

const request = async (path, options = {}) => {
  const { auth = false, body, headers = {}, ...rest } = options
  const token = getStoredToken()
  const requestHeaders = { ...headers }

  if (auth && token) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  let requestBody = body
  if (body && !(body instanceof FormData)) {
    requestHeaders['Content-Type'] = 'application/json'
    requestBody = JSON.stringify(body)
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: requestHeaders,
    body: requestBody,
  })

  if (!response.ok) {
    let message = 'Request failed'
    try {
      const data = await response.json()
      if (data.errorsList && Array.isArray(data.errorsList) && data.errorsList.length > 0) {
        message = data.errorsList.join(', ')
      } else {
        message = data.message || data.error || message
      }
    } catch {
      message = response.statusText || message
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export const login = async (email, password) => {
  const data = await request('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
  if (data?.accessToken) {
    setStoredToken(data.accessToken)
  }
  return data
}

export const register = (email, password) =>
  request('/auth/register', {
    method: 'POST',
    body: { email, password },
  })

export const uploadDocument = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return request('/api/documents', {
    method: 'POST',
    auth: true,
    body: formData,
  })
}

export const getDocuments = (page = 0) =>
  request(`/api/documents?page=${page}&size=10&sort=createdAt,desc`, {
    auth: true,
  })

export const deleteDocument = (id) =>
  request(`/api/documents/${id}`, {
    method: 'DELETE',
    auth: true,
  })

export const chat = (query) =>
  request('/api/chat', {
    method: 'POST',
    auth: true,
    body: { query },
  })

export const getChatHistory = (page = 0) =>
  request(`/api/chat/history?page=${page}&size=20&sort=createdAt,desc`, {
    auth: true,
  })

export const query = (queryText) =>
  request('/api/query', {
    method: 'POST',
    auth: true,
    body: { query: queryText },
  })

export { API_BASE, TOKEN_KEY, getStoredToken, setStoredToken, clearStoredToken }
