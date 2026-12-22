export type SettingsSection = 'GENERAL' | 'SECURITY' | 'CHAT';

export interface GeneralSettings {
  id: number;
  company_name: string;
  application_name: string;
  company_email: string;
  phone: string;
  website: string;
  address: string;
  logo: string | null;
  timezone: string;
  date_format: string;
  language: string;
  maintenance_mode: boolean;
  updated_by: number | null;
  updated_at: string;
}

export interface SecuritySettings {
  id: number;
  min_password_length: number;
  require_uppercase: boolean;
  require_lowercase: boolean;
  require_numbers: boolean;
  require_special_characters: boolean;
  password_expiry_days: number;
  max_login_attempts: number;
  lockout_duration_minutes: number;
  session_timeout_minutes: number;
  updated_by: number | null;
  updated_at: string;
}

export interface ChatSettings {
  id: number;
  chat_enabled: boolean;
  allow_individual_chat: boolean;
  allow_group_chat: boolean;
  allow_file_sharing: boolean;
  allow_image_sharing: boolean;
  allow_group_creation: boolean;
  allow_message_edit: boolean;
  allow_message_delete: boolean;
  max_group_members: number;
  max_file_size_mb: number;
  updated_by: number | null;
  updated_at: string;
}

export interface AllSystemSettings {
  message: string;
  general: GeneralSettings;
  security: SecuritySettings;
  chat: ChatSettings;
}

export interface SettingsActivity {
  id: number;
  section: SettingsSection;
  performed_by: number | null;
  performed_by_name: string;
  action: string;
  description: string;
  old_value: Record<string, unknown>;
  new_value: Record<string, unknown>;
  created_at: string;
}

export interface SettingsActivityResponse {
  count: number;
  results: SettingsActivity[];
}