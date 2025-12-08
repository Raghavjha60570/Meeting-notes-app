/**
 * Centralized API fetcher with automatic credential handling
 * and error management
 */

export interface FetcherOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
}

export class ApiError extends Error {
  constructor(
    public status: number,
    public statusText: string,
    public data?: any
  ) {
    super(`API Error: ${status} ${statusText}`);
    this.name = 'ApiError';
  }
}

/**
 * Get base API URL from environment or use proxy
 */
function getApiUrl(): string {
  const apiUrl = import.meta.env.VITE_API_URL;
  if (apiUrl) {
    return apiUrl;
  }
  // If no VITE_API_URL, use relative URLs (proxy will handle it)
  return '';
}

/**
 * Base fetcher function that handles all API requests
 */
export async function fetcher<T>(
  url: string,
  options: FetcherOptions = {}
): Promise<T> {
  const { params, ...fetchOptions } = options;

  // Build URL with query parameters
  const baseUrl = getApiUrl();
  let finalUrl = baseUrl ? `${baseUrl}${url}` : url;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      searchParams.append(key, String(value));
    });
    finalUrl = `${finalUrl}?${searchParams.toString()}`;
  }

  // Set default headers
  const headers = new Headers(fetchOptions.headers);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  // Make request with credentials (cookies)
  const response = await fetch(finalUrl, {
    ...fetchOptions,
    headers,
    credentials: 'include', // Always include cookies
  });

  // Handle errors
  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { message: response.statusText };
    }

    // Handle authentication errors
    if (response.status === 401) {
      // TODO: Handle token refresh or redirect to login
      window.location.href = '/login';
    }

    throw new ApiError(response.status, response.statusText, errorData);
  }

  // Parse JSON response
  try {
    return await response.json();
  } catch {
    throw new ApiError(500, 'Invalid JSON response');
  }
}

/**
 * GET request helper
 */
export function get<T>(url: string, options?: FetcherOptions): Promise<T> {
  return fetcher<T>(url, { ...options, method: 'GET' });
}

/**
 * POST request helper
 */
export function post<T>(
  url: string,
  data?: any,
  options?: FetcherOptions
): Promise<T> {
  return fetcher<T>(url, {
    ...options,
    method: 'POST',
    body: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * PUT request helper
 */
export function put<T>(
  url: string,
  data?: any,
  options?: FetcherOptions
): Promise<T> {
  return fetcher<T>(url, {
    ...options,
    method: 'PUT',
    body: data ? JSON.stringify(data) : undefined,
  });
}

/**
 * DELETE request helper
 */
export function del<T>(url: string, options?: FetcherOptions): Promise<T> {
  return fetcher<T>(url, { ...options, method: 'DELETE' });
}

