/**
 * prospects.service.ts "” Prospects connectés au backend Gold
 * Mappe les champs backend -> type Prospect frontend
 */

import { apiClient } from "../api/apiClient";
import type { Prospect, ProspectStage } from "../types/Prospect";

// Mappe le label Gold (HOT/WARM/COLD) -> ProspectStage UI
function labelToStage(label?: string): ProspectStage {
  if (label === "HOT") ?? return "HOT";
  if (label === "WARM") return "QUALIFIED";
  return "NEW";
}

// Normalise une réponse backend (array direct ou {total, items})
function normalizeList(data: unknown): Prospect[] {
  if (Array.isArray(data)) return data.map((raw) => mapProspect(raw as Record<string, unknown>));
  if (data && typeof data === "object" && "items" in (data as object)) {
    return ((data as { items: unknown[] }).items || []).map((raw) => mapProspect(raw as Record<string, unknown>));
  }
  return [];
}

// Mappe un objet backend brut -> Prospect frontend
function mapProspect(raw: Record<string, unknown>): Prospect {
  const label = (raw.label as string) || "";
  const score = typeof raw.final_score === "number"
    ? Math.round(raw.final_score)
    : typeof raw.score === "number"
    ? raw.score
    : 0;

  // Insights: combine signaux disponibles
  const insights: string[] = [];
  if (raw.top_keywords && Array.isArray(raw.top_keywords)) {
    insights.push(...(raw.top_keywords as string[]).slice(0, 2));
  }
  if (raw.cluster_label) insights.push(raw.cluster_label as string);
  if (raw.recommended_service) insights.push(raw.recommended_service as string);

  return {
    id:           (raw.company_id as string) || (raw.id as string) || "",
    company_id:   (raw.company_id as string) || (raw.id as string) || "",
    company:      (raw.name as string) || (raw.company as string) || "",
    contact:      (raw.contact as string) || "",
    phone:        (raw.phone as string) || "",
    country:      (raw.country as string) || "",
    industry:     (raw.sector as string) || (raw.industry as string) || "",
    sector:       (raw.sector as string) || (raw.industry as string) || "",
    stage:        labelToStage(label),
    score,
    updatedAt:    (raw.computed_at as string) || (raw.updated_at as string) || new Date().toISOString(),
    insights,
    // champs étendus ?? website:          raw.website as string | undefined,
    email:            raw.email as string | undefined,
    linkedin_url:     raw.linkedin_url as string | undefined,
    label,
    cluster_label:    raw.cluster_label as string | undefined,
    final_score:      raw.final_score as number | undefined,
    d1_score:         raw.d1_score as number | undefined,
    d2_score:         raw.d2_score as number | undefined,
    d3_score:         raw.d3_score as number | undefined,
    employee_bucket:  raw.employee_bucket as string | undefined,
    region:           raw.region as string | undefined,
    city:             raw.city as string | undefined,
    priority_rank:    raw.priority_rank as number | undefined,
    recommended_service: raw.recommended_service as string | undefined,
    nb_signals_total: raw.nb_signals_total as number | undefined,
    top_keywords:     raw.top_keywords as string[] | undefined,
    top_technologies: raw.top_technologies as string[] | undefined,
  };
}

export const prospectsService = {
  async list(params?: {
    stage?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): Promise<Prospect[]> {
    if (import.meta.env.VITE_DEMO_MODE === "true") return _demoProspects();
    try {
      const data = await apiClient.get<unknown>("/discovery/", { params });
      return normalizeList(data);
    } catch {
      return [];
    }
  },

  async getById(id: string): Promise<Prospect | null> {
    if (import.meta.env.VITE_DEMO_MODE === "true") {
      const all = await _demoProspects();
      return all.find((p) => p.id === id) ?? null;
    }
    try {
      const data = await apiClient.get<Record<string, unknown>>(`/discovery/${id}`);
      return mapProspect(data);
    } catch {
      return null;
    }
  },

  async updateStage(id: string, stage: Prospect["stage"]): Promise<Prospect | null> {
    if (import.meta.env.VITE_DEMO_MODE === "true") {
      const all = await _demoProspects();
      return { ...all[0], stage };
    }
    try {
      const data = await apiClient.get<Record<string, unknown>>(`/discovery/${id}`);
      return mapProspect(data);
    } catch {
      return null;
    }
  },
};

// -- Demo data (uniquement quand VITE_DEMO_MODE=true) ------------------------------
function _demoProspects(): Promise<Prospect[]> {
  return Promise.resolve([
    {
      id: "p1", company_id: "p1", company: "Discovery Ltd.", contact: "Justin Saris",
      phone: "+44 20 7378 1874", country: "UK", industry: "Media", sector: "Observability",
      stage: "HOT", score: 92, label: "HOT", updatedAt: new Date().toISOString(),
      insights: ["Hiring", "Cloud migration", "High intent"],
    },
    {
      id: "p2", company_id: "p2", company: "Cruise Corp Ltd.", contact: "Jane Miller",
      phone: "+33 1 44 00 11 22", country: "France", industry: "Tourism", sector: "Test de performance",
      stage: "QUALIFIED", score: 86, label: "WARM", updatedAt: new Date(Date.now() - 86400000).toISOString(),
      insights: ["New partnership", "Budget approved"],
    },
    {
      id: "p3", company_id: "p3", company: "Springfield Power", contact: "H. Simpson",
      phone: "+216 70 000 000", country: "Tunisia", industry: "Manufacturing", sector: "Cybersecurity",
      stage: "QUALIFIED", score: 81, label: "WARM", updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
      insights: ["Security audit", "Vendor review"],
    },
    {
      id: "p4", company_id: "p4", company: "Nova Finance", contact: "Mark Lee",
      phone: "+49 30 000 000", country: "Germany", industry: "Finance", sector: "Observability",
      stage: "NEW", score: 68, label: "COLD", updatedAt: new Date(Date.now() - 3 * 86400000).toISOString(),
      insights: ["Monitoring gaps", "Legacy stack"],
    },
  ]);
}

/* Compatibility exports added after backend/frontend connection cleanup */

export type PipelineStepStatus = {
  phase: number;
  step?: number;
  label?: string;
  detail?: string;
  name: string;
  status: "pending" | "running" | "done" | "failed" | "skipped" | "error";
  duration_s?: number;
  message?: string;
};

const INITIAL_PIPELINE_STEPS: PipelineStepStatus[] = [
  { phase: 1, step: 1, name: "Website scraping", label: "Website scraping", detail: "Collect website data", status: "pending" },
  { phase: 2, step: 2, name: "Structured extraction", label: "Structured extraction", detail: "Extract company fields", status: "pending" },
  { phase: 3, step: 3, name: "NLP enrichment", label: "NLP enrichment", detail: "Analyze signals", status: "pending" },
  { phase: 4, step: 4, name: "Silver processing", label: "Silver processing", detail: "Normalize data", status: "pending" },
  { phase: 5, step: 5, name: "Gold scoring", label: "Gold scoring", detail: "Calculate prospect score", status: "pending" },
  { phase: 6, step: 6, name: "Company report", label: "Company report", detail: "Generate final report", status: "pending" },
];

export function initialSteps(): PipelineStepStatus[] {
  return INITIAL_PIPELINE_STEPS.map((step) => ({ ...step }));
}

export type CompanyReport = {
  company_id?: string | number;
  id?: string | number;
  name?: string;
  company_name?: string;
  website?: string;
  sector?: string;
  industry?: string;
  country?: string;
  region?: string;
  city?: string;
  employee_bucket?: string;
  linkedin_url?: string;
  email?: string;
  phone?: string;
  founded_year?: number | string;
  final_score?: number;
  raw_score?: number;
  label?: string;
  confidence_factor?: number;
  d1_score?: number;
  d2_score?: number;
  d3_score?: number;
  d4_score?: number;
  d5_score?: number;
  crisis_penalty?: number;
  cluster_label?: string;
  priority_rank?: number;
  recommended_service?: string;
  nb_signals_total?: number;
  top_signal_type?: string;
  latest_signal_date?: string;
  top_keywords?: string[];
  top_technologies?: string[];
  financials_summary?: unknown;
  reviews_summary?: unknown;
  d1_breakdown?: unknown;
  d2_breakdown?: unknown;
  d3_breakdown?: unknown;
  d4_breakdown?: unknown;
  d5_breakdown?: unknown;
  [key: string]: unknown;
};

export const pipelineService = {
  async getStatus(companyName: string) {
    return apiClient.get<unknown>(`/pipeline/status/${encodeURIComponent(companyName)}`);
  },

  async runFullPipeline(
    payload: unknown,
    onProgress?: (steps: PipelineStepStatus[]) => void
  ): Promise<CompanyReport | null> {
    const result = await apiClient.post<unknown>("/pipeline/run", payload);

    if (onProgress) {
      onProgress(initialSteps().map((s) => ({ ...s, status: "done" })));
    }

    const maybeCompanyName =
      typeof payload === "string"
        ? payload
        : typeof payload === "object" && payload !== null && "companyName" in payload
          ? String((payload as Record<string, unknown>).companyName)
          : typeof payload === "object" && payload !== null && "name" in payload
            ? String((payload as Record<string, unknown>).name)
            : "";

    if (maybeCompanyName) {
      const report = await this.findCompanyByName(maybeCompanyName);
      if (report) return report;
    }

    return result as CompanyReport;
  },
  async runPipeline(payload: unknown) {
    return apiClient.post<unknown>("/pipeline/run", payload);
  },

  async getPipelineStatus(companyName: string) {
    return apiClient.get<unknown>(`/pipeline/status/${encodeURIComponent(companyName)}`);
  },

  async getCompanyReport(id: string | number): Promise<CompanyReport> {
    return apiClient.get<CompanyReport>(`/discovery/${id}`);
  },

  async findCompanyByName(name: string): Promise<CompanyReport | null> {
    const normalize = (value: unknown) =>
      String(value ?? "")
        .trim()
        .toLowerCase()
        .replace(/^https?:\/\//, "")
        .replace(/^www\./, "")
        .replace(/\/$/, "");

    const wanted = normalize(name);
    if (!wanted) return null;

    const res = await apiClient.get<{ total?: number; items?: CompanyReport[] } | CompanyReport[]>("/discovery/", {
      params: {
        q: name,
        page: 1,
        page_size: 100,
      },
    });

    const items = Array.isArray(res) ? res : res.items ?? [];

    const namesOf = (item: any) =>
      [
        item.company,
        item.name,
        item.company_name,
      ]
        .map(normalize)
        .filter((v) => v.length > 0);

    const domainsOf = (item: any) =>
      [
        item.website,
        item.domain,
        item.linkedin_url,
      ]
        .map(normalize)
        .filter((v) => v.length > 0);

    const exactName = items.find((item: any) =>
      namesOf(item).some((candidate) => candidate === wanted)
    );

    if (exactName) return exactName;

    const domainMatch = items.find((item: any) =>
      domainsOf(item).some((candidate) =>
        candidate === wanted ||
        candidate.startsWith(`${wanted}.`) ||
        candidate.includes(`/${wanted}`)
      )
    );

    if (domainMatch) return domainMatch;

    const partialName = items.find((item: any) =>
      namesOf(item).some((candidate) =>
        candidate.length >= 3 &&
        wanted.length >= 3 &&
        (candidate.includes(wanted) || wanted.includes(candidate))
      )
    );

    return partialName ?? null;
  },
  async listProspects(params?: Record<string, unknown>) {
    const res = await apiClient.get<unknown>("/discovery/", { params });
    return res;
  },

  async getProspect(id: string | number) {
    return apiClient.get<CompanyReport>(`/discovery/${id}`);
  },

  async updateProspectStage(id: string | number) {
    return apiClient.get<CompanyReport>(`/discovery/${id}`);
  },
};






