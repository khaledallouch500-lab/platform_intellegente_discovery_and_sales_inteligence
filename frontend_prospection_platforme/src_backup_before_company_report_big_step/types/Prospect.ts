export type ProspectStage = "HOT" | "WARM" | "COLD" | "QUALIFIED" | "NEW" | string;

export type ProspectSector = string;

export type ProspectSignals = {
  technologies?: string[];
  keywords?: string[];
  signals?: string[];
  [key: string]: unknown;
};

export type Prospect = {
  id: string;
  company_id: string;
  company: string;
  name?: string;

  contact: string;
  phone: string;
  email?: string;
  website?: string;
  linkedin_url?: string;

  country: string;
  region?: string;
  city?: string;
  industry: string;
  sector: string;

  stage: ProspectStage;
  label?: string;

  score: number;
  final_score?: number;
  raw_score?: number;

  d1_score?: number;
  d2_score?: number;
  d3_score?: number;
  d4_score?: number;
  d5_score?: number;

  cluster_label?: string;
  priority_rank?: number;
  recommended_service?: string;
  nb_signals_total?: number;
  nb_negatif?: number;
  confidence_factor?: number;
  crisis_penalty?: number;
  employee_bucket?: string;

  top_technologies?: string[];
  top_keywords?: string[];

  updatedAt: string;
  computed_at?: string;

  insights: string[];
  signals?: ProspectSignals;
};
