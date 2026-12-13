import { User } from '../types';

export interface RequestOtpResponse {
  success: boolean;
  delivery: 'email' | 'preview';
  previewOtp?: string;
  expiresInSeconds: number;
}

export interface AuthResponse {
  success: boolean;
  token: string;
  user: User;
}

export async function requestEmailOtp(email: string): Promise<RequestOtpResponse> {
  const response = await fetch('/api/auth/request-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Failed to send OTP code.');
  }
  return data;
}

export async function verifyEmailOtp(email: string, otp: string): Promise<AuthResponse> {
  const response = await fetch('/api/auth/verify-otp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, otp }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Invalid OTP code.');
  }
  return data;
}

export async function loginWithPassword(email: string, password: string): Promise<AuthResponse> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Sign in failed.');
  }
  return data;
}

export async function registerWithPassword(
  email: string,
  password: string,
  name?: string
): Promise<AuthResponse> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, name }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || 'Account registration failed.');
  }
  return data;
}
