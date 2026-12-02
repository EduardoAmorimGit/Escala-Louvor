import { toast } from 'sonner'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''
const TOKEN_KEY = 'escala.token'
const WAKE_TOAST = 'servidor-acordando'
const WAKE_MESSAGE = 'Acordando o servidor… o primeiro acesso pode levar até 1 minuto.'

export class ApiError extends Error {
  status: number
  fieldErrors: Record<string, string>

  constructor(status: number, message: string, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = tokenStore.get()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let response: Response
  // Em produção o servidor dorme sem uso: se a resposta demorar, avisa em vez de parecer travado.
  const slow = BASE_URL ? setTimeout(() => toast.loading(WAKE_MESSAGE, { id: WAKE_TOAST }), 4000) : undefined
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.')
  } finally {
    clearTimeout(slow)
    toast.dismiss(WAKE_TOAST)
  }

  if (response.status === 401 && token) {
    onUnauthorized()
  }
  if (!response.ok) {
    let message = 'Não foi possível concluir a operação.'
    let fieldErrors: Record<string, string> = {}
    try {
      const data = await response.json()
      message = data.message ?? message
      fieldErrors = data.fieldErrors ?? {}
    } catch {
      /* resposta sem corpo */
    }
    throw new ApiError(response.status, message, fieldErrors)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: <T>(path: string) => request<T>('DELETE', path),
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const fields = Object.values(error.fieldErrors)
    return fields.length ? `${error.message} ${fields.join(' ')}` : error.message
  }
  return 'Erro inesperado. Tente novamente.'
}
