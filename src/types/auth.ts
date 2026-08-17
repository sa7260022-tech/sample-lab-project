export type UserRole = 'admin' | 'pathologist' | 'technician';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  roleTitle: string;
  avatarBg?: string;
  lastLogin?: string;
}

export const PRESET_USERS: User[] = [
  {
    id: 'user-admin',
    username: 'admin',
    name: 'Administrator',
    email: 'admin@medixlab.com',
    role: 'admin',
    roleTitle: 'System Administrator',
    avatarBg: 'bg-blue-600',
  },
];
