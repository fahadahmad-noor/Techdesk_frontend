import axios from 'axios'

const axiosInstance = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// single-flight guard: all concurrent 401s share one refresh promise
let refreshPromise: Promise<string> | null = null

axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config

    const isRefreshEndpoint = original?.url?.includes('/auth/refresh-token')
    const is401 = error.response?.status === 401
    const alreadyRetried = original?._retry

    if (is401 && !alreadyRetried && !isRefreshEndpoint) {
      original._retry = true

      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = localStorage.getItem('refreshToken')
            const res = await axios.post('/api/auth/refresh-token', { refreshToken })
            const { accessToken, refreshToken: newRefresh } = res.data
            localStorage.setItem('accessToken', accessToken)
            localStorage.setItem('refreshToken', newRefresh)
            return accessToken
          })().finally(() => {
            refreshPromise = null
          })
        }

        const newToken = await refreshPromise
        original.headers.Authorization = `Bearer ${newToken}`
        return axiosInstance(original)
      } catch {
        localStorage.removeItem('accessToken')
        localStorage.removeItem('refreshToken')
        window.location.href = '/login'
        return Promise.reject(error)
      }
    }

    return Promise.reject(error)
  }
)

export default axiosInstance
