export interface User {
  id: number;
  username: string;
  password_hash: string;
  created_at: string;
  last_login: string | null;
}

export interface Source {
  id: number;
  type: "youtube" | "linkedin" | "csv";
  label: string;
  external_id: string | null;
  config: string; // JSON
  status: "idle" | "running" | "success" | "error";
  last_synced_at: string | null;
  last_error: string | null;
  created_at: string;
}

export interface IngestionRun {
  id: number;
  source_id: number;
  started_at: string;
  finished_at: string | null;
  status: "running" | "success" | "error";
  comments_added: number;
  error_message: string | null;
}

export interface Comment {
  id: number;
  source_id: number;
  external_id: string | null;
  author: string | null;
  body: string;
  published_at: string | null;
  ingested_at: string;
  metadata: string; // JSON
}

export interface Theme {
  id: number;
  name: string;
  description: string | null;
  color: string;
  comment_count: number;
  avg_severity: number | null;
  created_at: string;
  updated_at: string;
  cluster_run_id: number | null;
}

export interface CommentTheme {
  comment_id: number;
  theme_id: number;
  confidence: number;
  is_primary: number;
}

export interface ClusterRun {
  id: number;
  started_at: string;
  finished_at: string | null;
  status: "running" | "success" | "error";
  comments_processed: number;
  themes_generated: number;
  model_used: string | null;
  error_message: string | null;
  source_filter: string | null; // JSON array
}

export interface PainPoint {
  id: number;
  theme_id: number | null;
  title: string;
  description: string;
  category: "pain_point" | "feature_request" | "competitor_frustration";
  severity: number;
  frequency: number;
  first_seen_at: string;
  last_seen_at: string;
  is_resolved: number;
  source_ids: string; // JSON array
  example_comment_ids: string; // JSON array
}

export interface Recommendation {
  id: number;
  title: string;
  rationale: string;
  priority: number;
  linked_theme_ids: string; // JSON array
  linked_pain_point_ids: string; // JSON array
  generated_at: string;
  cluster_run_id: number | null;
  is_dismissed: number;
}

export interface RefreshLog {
  id: number;
  triggered_at: string;
  trigger_type: "manual" | "scheduled";
  sources_refreshed: number;
  status: "running" | "success" | "partial" | "error";
}
