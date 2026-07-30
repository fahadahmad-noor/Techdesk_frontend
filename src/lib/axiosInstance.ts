import axios from 'axios'
import { toast } from 'sonner'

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

    // Gateway rate limit: surface once with the Retry-After hint, dedup bursts
    if (error.response?.status === 429) {
      const headerRetry = Number(error.response.headers?.['retry-after'])
      const retryAfter =
        error.response.data?.retryAfterSeconds ??
        (Number.isFinite(headerRetry) && headerRetry > 0 ? headerRetry : 60)
      toast.error(`Too many requests — please wait ${retryAfter}s and try again.`, {
        id: 'rate-limit',
      })
      return Promise.reject(error)
    }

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
