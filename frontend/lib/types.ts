export type UserRole = "Admin" | "HR" | "Engineer" | "Sales";

export type User = {
  id: number;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
};

export type AuthResponse = {
  access_token: string;
  token_type: string;
  user: User;
};

export type Citation = {
  document_id: string;
  title: string;
  chunk_id: string;
  content_preview: string;
  score: number;
};

export type ChatResponse = {
  session_id: number;
  session_name: string;
  answer: string;
  citations: Citation[];
  confidence_score: number;
  created_at: string;
};

export type DocumentItem = {
  id: number;
  title: string;
  original_filename: string;
  department: string;
  document_kind: "policy" | "procedure" | "handbook" | "playbook" | "reference" | "other";
  source_label?: string | null;
  allowed_roles: string[];
  tags: string[];
  chunk_count: number;
  status: "draft" | "uploaded" | "processing" | "processed" | "failed";
  last_ingested_at?: string | null;
  summary?: string | null;
  created_at: string;
};

export type DashboardStats = {
  total_documents: number;
  total_users: number;
  most_asked_questions: Array<{ question: string; count: number }>;
  low_confidence_queries: Array<{ id: number; question: string; confidence_score: number }>;
};
