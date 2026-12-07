export type Role = "student" | "lecturer";

export interface DocumentRecord {
  id: number;
  filename: string;
  original_name?: string;
  kind: "cv" | "transcript";
  size_bytes?: number;
  created_at?: string;
  download_url?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  bio?: string;
  gpa?: number | null;
  skills: string[];
  interests: string[];
  major?: string;
  year?: number | null;
  university?: string;
  website?: string;
  consent_ai: boolean;
  documents?: DocumentRecord[];
}

export interface Publication {
  id: number;
  lab_id?: number;
  title: string;
  abstract?: string;
  url?: string;
  year?: number | null;
  source?: string;
  topics?: string[];
  keywords?: string[];
  source_url?: string;
}

export interface Lab {
  id: number;
  name: string;
  slug: string;
  summary: string;
  description: string;
  topics: string[];
  skills: string[];
  min_gpa: number;
  capacity: number;
  location: string;
  website?: string;
  owner_id: number;
  lecturer_name: string;
  publication_count: number;
  is_open: boolean;
  publications?: Publication[];
}

export type ApplicationStatus =
  | "submitted"
  | "reviewing"
  | "interview"
  | "accepted"
  | "rejected"
  | "withdrawn";

export interface ApplicationEvent {
  id?: number;
  from_status?: string | null;
  to_status?: string;
  status?: string;
  actor_id?: number;
  note?: string;
  created_at?: string;
}

export interface Application {
  id: number;
  lab_id: number;
  lab_name: string;
  student_id: number;
  student_name: string;
  student_email: string;
  student_gpa: number | null;
  student_skills: string[];
  student_interests: string[];
  cover_letter: string;
  status: ApplicationStatus;
  created_at: string;
  updated_at: string;
  history?: ApplicationEvent[];
  documents?: DocumentRecord[];
}

export interface Match {
  lab_id: number;
  score: number;
  reasons: string[];
  gaps: string[];
}

export interface Source {
  id: string | number;
  entity_id?: number;
  title: string;
  type?: string;
  url?: string;
  excerpt?: string;
  score?: number;
}

export interface ChatReply {
  answer: string;
  kind?: "conversation" | "catalog" | "retrieval";
  mode: string;
  model?: string | null;
  sources: Source[];
  filters?: Record<string, unknown>;
  warning?: string | null;
  vector_store?: string;
}

export interface ImportPreview {
  title: string;
  summary: string;
  topics: string[];
  keywords: string[];
  publications: {
    title: string;
    abstract?: string;
    year?: number | null;
    url?: string;
  }[];
  source_url: string;
  warning?: string;
}

export interface DashboardMetrics {
  role: Role;
  total_applications: number;
  open_labs: number;
  owned_labs: number;
  by_status: Record<ApplicationStatus, number>;
  pending: number;
  interviews: number;
  accepted: number;
}

export interface HealthResponse {
  status: string;
  env: string;
  database: string;
  ai_mode: string;
}
