export const CATEGORIES = ['electrical', 'plumbing', 'hvac', 'structural', 'safety', 'general'] as const;
export const PRIORITIES = ['emergency', 'urgent', 'routine', 'low'] as const;
export const SKILL_LEVELS = ['junior', 'mid', 'senior', 'specialist'] as const;

export const MAX_BATCH_SIZE = 10;

export type Category = (typeof CATEGORIES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export interface ServiceRequest {
  id: number;
  title: string;
  description: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: Priority;
  category: Category;
  location: string;
  requester_name: string;
  requester_email: string;
  assigned_technician_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface Technician {
  id: number;
  name: string;
  email: string;
  phone: string;
  specialties: string[] | string;
  certification_level: SkillLevel;
  available: boolean | number;
  current_location: string;
}

export interface TriageResult {
  category: Category;
  priority: Priority;
  skillLevel: SkillLevel;
  suggestedResponse: string;
  reasoning: string;
  confidence: number | null;
}

export interface TriageOutcome {
  result: TriageResult;
  cached: boolean;
}

export type BatchTriageItem =
  | { success: true; data: TriageResult; cached: boolean }
  | { success: false; error: string };

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  issues?: { path: string; message: string }[];
  cached?: boolean;
}
