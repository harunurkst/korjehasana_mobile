import { api } from '../client';
import type { Member, Team } from '@/types/api';

export async function listTeams(): Promise<Team[]> {
  const { data } = await api.get<Team[] | { results: Team[] }>('/organization/teams/');
  return Array.isArray(data) ? data : data.results;
}

export async function listMembers(params: {
  team?: number;
  q?: string;
  has_active_loan?: boolean;
}): Promise<Member[]> {
  const { data } = await api.get<Member[] | { results: Member[] }>(
    '/peoples/members/',
    {
      params: {
        team: params.team,
        q: params.q,
        has_active_loan: params.has_active_loan,
        include: 'balance,active_loan',
      },
    },
  );
  return Array.isArray(data) ? data : data.results;
}

export async function getMember(id: number): Promise<Member> {
  const { data } = await api.get<Member>(`/peoples/members/${id}/`);
  return data;
}

export async function createMember(payload: {
  name: string;
  guardian_name?: string;
  mobile?: string;
  nid_number?: string;
  gender?: 'M' | 'F';
  team: number;
  serial_number: number;
}): Promise<Member> {
  const { data } = await api.post<Member>('/peoples/members/', payload);
  return data;
}

export async function createTeam(payload: { name: string; address?: string }): Promise<Team> {
  const { data } = await api.post<Team>('/organization/teams/', payload);
  return data;
}

export async function deleteMember(id: number): Promise<void> {
  await api.delete(`/peoples/members/${id}/`);
}

export async function deleteTeam(id: number): Promise<void> {
  await api.delete(`/organization/teams/${id}/`);
}
