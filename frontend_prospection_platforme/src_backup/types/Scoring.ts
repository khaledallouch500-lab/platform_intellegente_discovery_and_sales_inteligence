export type ScoringRule = {
  key: string;
  points?: number | null;
  priority?: number | null;
  params: Record<string, unknown>;
  version?: number;
  is_active?: boolean;
};

export type ScoringCriterion = {
  key: string;
  max_pts: number;
  rules: ScoringRule[];
};

export type ScoringDimension = {
  key: "d1" | "d2" | "d3" | "d4" | "d5" | string;
  label: string;
  max_pts: number;
  weight_pct: number;
  criteria: ScoringCriterion[];
};

export type ScoringConfig = {
  active_version: number;
  total_active_rows: number;
  total_weight_pct: number;
  total_max_pts: number;
  is_weight_valid: boolean;
  dimensions: ScoringDimension[];
};

export type ScoringConfigResponse = {
  status: string;
  message?: string;
  active_version?: number;
  version?: number;
  is_active?: boolean;
  config: ScoringConfig;
};

export type ScoringSummaryDimension = {
  key: string;
  label: string;
  weight_pct: number;
  max_pts: number;
  criteria_count: number;
  rules_count: number;
};

export type ScoringSummary = {
  status: string;
  active_version: number;
  total_active_rows: number;
  dimensions_count: number;
  total_weight_pct: number;
  total_max_pts: number;
  is_weight_valid: boolean;
  dimensions: ScoringSummaryDimension[];
};

export type ScoringVersionItem = {
  version: number;
  rows_count: number;
  is_active: boolean;
  total_weight_pct: number;
  total_max_pts: number;
};

export type ScoringVersionsResponse = {
  status: string;
  items: ScoringVersionItem[];
};

export type SaveScoringVersionPayload = {
  activate: boolean;
  dimensions: ScoringDimension[];
};

export type SaveScoringVersionResponse = {
  status: string;
  message: string;
  new_version: number;
  inserted_rows: number;
  is_active: boolean;
  weight_valid?: boolean;
};

export type DuplicateScoringConfigPayload = {
  activate: boolean;
};

export type DuplicateScoringConfigResponse = {
  status: string;
  message: string;
  new_version: number;
  inserted_rows: number;
  is_active: boolean;
};

export type ActivateScoringVersionResponse = {
  status: string;
  message: string;
  active_version: number;
};

export type ScoringPreviewRequest = {
  company_id: string;
  version: number;
};

export type ScoringCompactScore = {
  company_id: string;
  config_version: number;
  d1_score: number;
  d2_score: number;
  d3_score: number;
  d4_score: number;
  d5_score: number;
  crisis_penalty: number;
  raw_score: number;
  confidence_factor: number;
  final_score: number;
  label: string;
  recommended_service: string;
  cluster_id?: string | null;
};

export type NumericDiff = {
  current: number;
  simulated: number;
  delta: number;
};

export type TextDiff = {
  current: string;
  simulated: string;
  changed: boolean;
};

export type ScoringPreviewDiff = {
  d1_score: NumericDiff;
  d2_score: NumericDiff;
  d3_score: NumericDiff;
  d4_score: NumericDiff;
  d5_score: NumericDiff;
  crisis_penalty: NumericDiff;
  raw_score: NumericDiff;
  confidence_factor: NumericDiff;
  final_score: NumericDiff;
  label: TextDiff;
  recommended_service: TextDiff;
};

export type ScoringPreviewResponse = {
  status: string;
  company_id: string;
  active_version: number;
  simulated_version: number;
  current: ScoringCompactScore;
  simulated: ScoringCompactScore;
  diff: ScoringPreviewDiff;
  message: string;
};
