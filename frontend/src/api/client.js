import { apiBaseUrl, supabase } from '../lib/supabase'

function isJsonLikeBody(body) {
  if (body == null) {
    return false
  }

  if (body instanceof FormData || body instanceof Blob || body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
    return false
  }

  if (typeof body === 'string') {
    return false
  }

  if (body instanceof URLSearchParams) {
    return false
  }

  return typeof body === 'object'
}

function buildUrl(path) {
  if (!apiBaseUrl) {
    throw new Error('Missing VITE_API_URL environment variable.')
  }

  return new URL(path, apiBaseUrl).toString()
}

function formatErrorDetail(detail) {
  if (typeof detail === 'string') {
    return detail
  }

  if (Array.isArray(detail)) {
    return detail
      .map((item) => {
        if (typeof item === 'string') {
          return item
        }

        if (item && typeof item === 'object') {
          return item.msg ?? item.message ?? JSON.stringify(item)
        }

        return String(item)
      })
      .join(', ')
  }

  if (detail && typeof detail === 'object') {
    return detail.msg ?? detail.message ?? JSON.stringify(detail)
  }

  return null
}

export class ApiError extends Error {
  constructor(message, { status, detail, data } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.data = data
  }
}

export async function apiRequest(path, options = {}) {
  const { auth = false, headers, body, ...requestOptions } = options
  const requestHeaders = new Headers(headers ?? {})
  let requestBody = body

  if (auth) {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession()

    if (error) {
      throw new ApiError('Failed to read the current Supabase session.', {
        detail: error.message,
      })
    }

    const accessToken = session?.access_token

    if (!accessToken) {
      throw new ApiError('Authentication is required for this request, but no active Supabase session was found.')
    }

    requestHeaders.set('Authorization', `Bearer ${accessToken}`)
  }

  if (isJsonLikeBody(body)) {
    if (!requestHeaders.has('Content-Type')) {
      requestHeaders.set('Content-Type', 'application/json')
    }

    requestBody = JSON.stringify(body)
  }

  const response = await fetch(buildUrl(path), {
    ...requestOptions,
    headers: requestHeaders,
    body: requestBody,
  })

  const contentType = response.headers.get('content-type') ?? ''
  const responseIsJson = contentType.includes('application/json')
  let responseData = null

  if (response.status !== 204) {
    if (responseIsJson) {
      responseData = await response.json()
    } else {
      responseData = await response.text()
    }
  }

  if (!response.ok) {
    const detail = responseIsJson ? formatErrorDetail(responseData?.detail) : null
    const fallbackMessage = response.statusText || 'Request failed.'
    const message = detail ?? (typeof responseData === 'string' && responseData.trim() ? responseData : fallbackMessage)

    throw new ApiError(message, {
      status: response.status,
      detail: detail ?? responseData,
      data: responseData,
    })
  }

  return responseData
}
