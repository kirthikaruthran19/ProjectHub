export type ClientStatus = 'ACTIVE' | 'INACTIVE';

export interface Client {
  id: number;
  client_code: string;
  company_name: string;
  industry: string;
  website: string;
  contact_person: string;
  email: string;
  phone_number: string;
  alternate_phone: string;
  address: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
  status: ClientStatus;
  notes: string;
  created_by: number | null;
  created_by_name: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClientPayload {
  client_code: string;
  company_name: string;
  industry?: string;
  website?: string;
  contact_person: string;
  email?: string;
  phone_number: string;
  alternate_phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  postal_code?: string;
  status?: ClientStatus;
  notes?: string;
}

export interface ClientActivity {
  id: number;
  client: number;
  performed_by: number | null;
  performed_by_name: string;
  action: 'CREATED' | 'UPDATED' | 'ACTIVATED' | 'DEACTIVATED';
  description: string;
  old_value: Record<string, unknown> | null;
  new_value: Record<string, unknown> | null;
  created_at: string;
}

export interface ClientListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: Client[];
}