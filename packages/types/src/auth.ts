export interface AuthUser {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
}

export interface SessionInfo {
  id: string;
  userAgent: string | null;
  createdAt: string;
  lastUsedAt: string;
  current: boolean;
}

export interface UserSummary {
  id: string;
  email: string;
  name: string;
  verified: boolean;
  active: boolean;
  roles: string[];
}
