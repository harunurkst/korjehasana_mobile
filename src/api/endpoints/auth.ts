import { api } from '../client';
import type { LoginResponse, User } from '@/types/api';

export async function login(username: string, password: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/login/', { username, password });
  return data;
}

export async function logout(refresh: string): Promise<void> {
  await api.post('/auth/logout/', { refresh });
}

export async function changePassword(
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  await api.post('/auth/password/change/', {
    old_password: oldPassword,
    new_password: newPassword,
  });
}

export async function getMe(): Promise<User> {
  const { data } = await api.get<User>('/auth/me/');
  return data;
}
