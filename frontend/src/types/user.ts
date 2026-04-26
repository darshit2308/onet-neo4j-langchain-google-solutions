export type ThemePreference = "dark" | "light" | "system";
export type AuthProvider = "email" | "google";

export interface ResumeMetadata {
  file_key: string | null;
  file_name: string | null;
  uploaded_at: string | null;
}

export interface UserPreferences {
  theme: ThemePreference;
  default_current_role: string | null;
  default_target_role: string | null;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  auth_provider: AuthProvider;
  google_id?: string | null;
  created_at: string;
  updated_at: string;
  preferences: UserPreferences;
  resume: ResumeMetadata;
}

export interface AuthResponse {
  access_token: string;
  refresh_token?: string | null;
  token_type: string;
  user: User;
}
