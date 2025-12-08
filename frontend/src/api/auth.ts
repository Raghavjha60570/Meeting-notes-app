import { post, get, del } from '../utils/fetcher';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface User {
  id: string;
  email: string;
  name?: string;
}

export interface AuthResponse {
  user: User;
  token?: string;
}

/**
 * Login with email and password
 */
export async function login(credentials: LoginCredentials): Promise<AuthResponse> {
  return post<AuthResponse>('/api/auth/login', credentials);
}

/**
 * Get current user
 */
export async function getUser(): Promise<User> {
  return get<User>('/api/auth/me');
}

/**
 * Logout
 */
export async function logout(): Promise<void> {
  return del<void>('/api/auth/logout');
}

