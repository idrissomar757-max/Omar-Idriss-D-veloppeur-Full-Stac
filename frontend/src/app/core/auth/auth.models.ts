export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: 'ADMIN' | 'USER';
  avatar?: string | null;
  is_active?: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}
