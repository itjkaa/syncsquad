const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || data.message || `HTTP ${res.status}`);
  }
  return data as T;
}

export type Mahasiswa = {
  user_id: string;
  nim: string;
  nama_lengkap: string;
  email_kampus: string;
  kode_prodi: string;
  nama_prodi: string;
  fakultas: string;
  reliability_score: number;
  open_to_squad: boolean;
};

export type SkillItem = {
  skill_id: string;
  nama_skill: string;
  level_penguasaan: number;
};

export type Member = {
  id: string;
  name: string;
  email: string;
  nim: string;
  role: string;
  color: string;
};

export type Task = {
  id: string;
  project_id: string;
  title: string;
  desc: string;
  pts: number;
  owner: string | null;
  ownerName?: string | null;
  due: string;
  dueRaw: string;
  link?: string;
  status: 'open' | 'in_progress' | 'done';
};

export type Project = {
  id: string;
  title: string;
  course: string;
  kind: 'kelas' | 'lomba';
  deadline: string;
  deadlineRaw: string;
  days: number;
  slots: string;
  quota: number;
  createdBy: string;
  members: Member[];
  tasks: Task[];
};

export type FinderTeam = {
  id: string;
  title: string;
  by: string;
  cat: 'kelas' | 'lomba';
  tag: string;
  slots: string;
  size: string;
  isFull: boolean;
  joined: boolean;
  mine: boolean;
  match: number;
};

export type Notif = {
  id: string;
  kind: 'nudge' | 'deadline' | 'applicant' | 'proof';
  title: string;
  body: string;
  time: string;
  read: boolean;
};

export type Email = {
  id: string;
  to: string;
  toName: string;
  subject: string;
  body: string;
  time: string;
  kind: 'nudge' | 'digest';
};

export type LogItem = {
  id: string;
  who: string;
  text: string;
  time: string;
  color: string;
};

export type BootstrapData = {
  user: Mahasiswa;
  skills: SkillItem[];
  allSkills: { skill_id: string; nama_skill: string }[];
  projects: Project[];
  teams: FinderTeam[];
  notifs: Notif[];
  emails: Email[];
  myReviews: { project_id: string; reviewee_id: string; rating: number; tag_objektif: string }[];
  reviewStats: { project_id: string; reviewee_id: string; nama_lengkap: string; jumlah_ulasan: number; rata_rating: number }[];
  activityLog: LogItem[];
};

export const api = {
  health: () => request<{ status: string; tables: Record<string, number> }>('/api/health'),
  listUsers: () => request<Mahasiswa[]>('/api/users'),
  login: (identifier: string) =>
    request<{ user: Mahasiswa }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    }),
  bootstrap: (userId: string) => request<BootstrapData>(`/api/bootstrap/${userId}`),

  createProject: (payload: {
    title: string;
    course: string;
    kategori: 'kelas' | 'lomba';
    deadline: string;
    slots: string;
    quota: number;
    role: string;
    createdBy: string;
  }) =>
    request<{ project_id: string; message: string }>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  applyProject: (projectId: string, userId: string, role: string) =>
    request<{ message: string }>(`/api/projects/${projectId}/apply`, {
      method: 'POST',
      body: JSON.stringify({ userId, role }),
    }),

  createTask: (projectId: string, payload: {
    title: string;
    desc: string;
    pts: number;
    owner: string | null;
    due: string;
    createdBy: string;
  }) =>
    request<{ task_id: string; message: string }>(`/api/projects/${projectId}/tasks`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  submitProof: (taskId: string, link: string, userId: string) =>
    request<{ message: string }>(`/api/tasks/${taskId}/proof`, {
      method: 'PATCH',
      body: JSON.stringify({ link, userId }),
    }),

  deleteTask: (taskId: string) =>
    request<{ message: string }>(`/api/tasks/${taskId}`, { method: 'DELETE' }),

  sendNudge: (payload: {
    projectId: string;
    senderId: string;
    recipientId: string;
    subject: string;
    body: string;
  }) =>
    request<{ message: string }>('/api/notifications/nudge', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  readAllNotifs: (userId: string) =>
    request<{ message: string }>(`/api/notifications/read-all/${userId}`, { method: 'PATCH' }),

  readOneNotif: (notifId: string) =>
    request<{ message: string }>(`/api/notifications/${notifId}/read`, { method: 'PATCH' }),

  submitReview: (payload: {
    projectId: string;
    reviewerId: string;
    revieweeId: string;
    rating: number;
    tagObjektif: string;
  }) =>
    request<{ message: string }>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  addSkill: (userId: string, namaSkill: string, level: number) =>
    request<{ message: string }>(`/api/users/${userId}/skills`, {
      method: 'POST',
      body: JSON.stringify({ namaSkill, level }),
    }),

  deleteSkill: (userId: string, skillId: string) =>
    request<{ message: string }>(`/api/users/${userId}/skills/${skillId}`, { method: 'DELETE' }),

  toggleOpenToSquad: (userId: string, open: boolean) =>
    request<{ open_to_squad: boolean }>(`/api/users/${userId}/open-to-squad`, {
      method: 'PATCH',
      body: JSON.stringify({ open }),
    }),
};
