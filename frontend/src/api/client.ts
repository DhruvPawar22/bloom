import axios from "axios";
const client = axios.create({ baseURL: import.meta.env.VITE_API_URL , headers: { 'Content-Type': 'application/json' } })
client.interceptors.request.use((config) => {
  const token = localStorage.getItem("token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

/** Fired when a request that needed a login came back 401 (e.g. the token expired). AuthContext reacts. */
export const UNAUTHORIZED_EVENT = "bloom:unauthorized"
client.interceptors.response.use(
  (response) => response,
  (error) => {
    const url: string = error?.config?.url ?? ""
    // /auth/* 401s are "wrong password" style answers, handled by their own pages.
    if (axios.isAxiosError(error) && error.response?.status === 401 && !url.startsWith("/auth/") && localStorage.getItem("token")) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT))
    }
    return Promise.reject(error)
  },
)
export default client