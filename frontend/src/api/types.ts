// The shapes the backend returns (backend/accountable/schemas.py).
import type { StageKey, StatusKey } from '../lib/stages';

export type Kind = 'note' | 'call' | 'email';
export type FollowUpState = 'overdue' | 'today' | 'soon' | 'later' | 'done';

export interface Organization {
  id: number;
  name: string;
  website: string;
  industry: string;
  notes: string;
  contact_count: number;
  open_deal_count: number;
  open_value: number;
}

export interface Contact {
  id: number;
  first_name: string;
  last_name: string;
  name: string;
  email: string;
  phone: string;
  job_title: string;
  organization_id: number | null;
  organization_name: string | null;
  status: StatusKey;
}

export interface Deal {
  id: number;
  name: string;
  organization_id: number | null;
  organization_name: string | null;
  contact_id: number | null;
  contact_name: string | null;
  stage: StageKey;
  value: number;
  probability: number;
  expected: number;
  close_date: string | null;
  late: boolean;
  position: number;
}

export interface Entry {
  id: number;
  kind: Kind | 'stage_change';
  description: string;
  occurred_at: string;
  contact_id: number | null;
  contact_name: string | null;
  deal_id: number | null;
  deal_name: string | null;
  from_stage: StageKey | null;
  to_stage: StageKey | null;
  follow_up_date: string | null;
  follow_up_done: boolean;
  follow_up_state: FollowUpState | null;
  follow_up_days: number | null;
}

export interface OrganizationDetail extends Organization {
  contacts: Contact[];
  deals: Deal[];
}

export interface ContactDetail extends Contact {
  deals: Deal[];
  timeline: Entry[];
}

export interface DealDetail extends Deal {
  timeline: Entry[];
}

export interface Column {
  stage: StageKey;
  name: string;
  count: number;
  total: number;
  expected: number;
  deals: Deal[];
}

export interface Board {
  columns: Column[];
  open_total: number;
  open_expected: number;
}

export interface Dashboard {
  today: string;
  revenue_won: number;
  revenue_won_previous: number;
  open_pipeline: number;
  expected_revenue: number;
  deals_won: number;
  overdue_follow_ups: number;
  months: { month: string; revenue: number; won: number; lost: number }[];
  funnel: { stage: StageKey; value: number; share_of_previous: number | null }[];
  recent_activity: Entry[];
  follow_ups: Entry[];
}

export interface Clock {
  today: string;
  now: string;
}

export interface Impact {
  contacts?: number;
  deals?: number;
  activities?: number;
  stage_changes?: number;
}
