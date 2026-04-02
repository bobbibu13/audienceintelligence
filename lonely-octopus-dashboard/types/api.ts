import type { Comment, Theme, PainPoint, Recommendation, Source, IngestionRun } from "./db";

export interface ApiError {
  error: string;
  details?: string;
}

// Auth
export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  username: string;
}

// Sources
export interface CreateSourceRequest {
  type: "youtube" | "linkedin" | "csv";
  label: string;
  externalId?: string;
  config?: Record<string, unknown>;
}

// Comments
export interface CommentsResponse {
  comments: Comment[];
  total: number;
  page: number;
  limit: number;
}

// Themes
export interface ThemesResponse {
  themes: (Theme & { trend?: number })[];
}

export interface ThemeDetailResponse {
  theme: Theme;
  comments: Comment[];
  total: number;
  painPoints: PainPoint[];
}

// Pain Points
export interface PainPointsResponse {
  painPoints: PainPoint[];
  total: number;
}

// Recommendations
export interface RecommendationsResponse {
  recommendations: Recommendation[];
  generatedAt: string | null;
}

// Cluster
export interface ClusterRequest {
  sourceIds?: number[];
  force?: boolean;
}

export interface ClusterResponse {
  runId: number;
  status: string;
  themesGenerated: number;
  commentsProcessed: number;
}

// Trends
export interface TrendPoint {
  date: string;
  count: number;
  theme_id?: number;
  theme_name?: string;
}

export interface TrendsResponse {
  series: TrendPoint[];
  themes?: { id: number; name: string; color: string }[];
}

// Dashboard summary
export interface DashboardStats {
  totalComments: number;
  commentsDelta: number;
  activeThemes: number;
  openPainPoints: number;
  avgSeverity: number;
  recentRuns: (IngestionRun & { source_label: string; source_type: string })[];
  dailyCounts: { date: string; count: number }[];
  sourceBreakdown: { source_id: number; source_label: string; source_type: string; count: number }[];
}
