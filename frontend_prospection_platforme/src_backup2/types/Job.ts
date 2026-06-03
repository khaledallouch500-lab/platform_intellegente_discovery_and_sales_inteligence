/**
 * Job.ts — Types alignés avec le backend FastAPI + Celery
 */

export type JobStatus = "PENDING" | "RUNNING" | "DONE" | "FAILED";

export type ScrapingPhase = {
  phase: number;
  name: string;
  status: "pending" | "running" | "done" | "failed" | "skipped";
  duration_s?: number;
  error?: string;
  message?: string;
};

export type JobResult = {
  company: string;
  website: string;
  company_id?: string;
  report_url?: string;
  label?: string;
  medallion?: Record<string, string>;
  completeness: number; // 0-100
  score?: number;
  summary?: string;
  industry?: string;
  country?: string;
  size?: string;
  revenue_range?: string;
  founded_year?: number;
  services?: string[];
  tech_stack?: string[];
  growth_signals?: string[];
  contacts?: { name: string; role: string; email?: string }[];
  finance?: Record<string, unknown>;
  reviews?: { platform: string; rating: number; count: number }[];
};

export type Job = {
  id: string;
  type: string;
  url: string;
  status: JobStatus;
  created_at: string;
  started_at?: string;
  finished_at?: string;
  duration_s?: number;
  phases?: ScrapingPhase[];
  result?: JobResult;
  error?: string;
};

export type CreateJobPayload = {
  url: string;
  options?: {
    skip_linkedin?: boolean;
    skip_finance?: boolean;
    skip_reviews?: boolean;
  };
};

export type CreateJobResponse = {
  job_id: string;
  status: JobStatus;
  message: string;
};
