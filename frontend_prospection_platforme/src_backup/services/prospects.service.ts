/**
 * prospects.service.ts — Prospects réels depuis /discovery/
 */

import { apiClient } from "../api/apiClient";
import type { Prospect } from "../types/Prospect";

type DiscoveryBackendItem = {
  company_id: string;
  name: string;

  contact?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  linkedin_url?: string | null;

  country?: string | null;
  region?: string | null;
  city?: string | null;
  industry?: string | null;
  sector?: string | null;
  employee_bucket?: string | null;

  final_score?: number | null;
  raw_score?: number | null;
  label?: string | null;

  d1_score?: number | null;
  d2_score?: number | null;
  d3_score?: number | null;
  d4_score?: number | null;
  d5_score?: number | null;

  cluster_label?: string | null;
  priority_rank?: number | null;
  recommended_service?: string | null;
  nb_signals_total?: number | null;
  nb_negatif?: number | null;
  confidence_factor?: number | null;
  crisis_penalty?: number | null;

  top_technologies?: string[] | null;
  top_keywords?: string[] | null;

  computed_at?: string | null;
};

type DiscoveryListResponse = {
  total: number;
  page: number;
  page_size: number;
  items: DiscoveryBackendItem[];
};

function mapDiscoveryToProspect(item: DiscoveryBackendItem): Prospect {
  const label = item.label ?? "NEW";
  const score = Number(item.final_score ?? 0);

  const insights = [
    item.recommended_service ? `Recommended service: ${item.recommended_service}` : null,
    item.cluster_label ? `Cluster: ${item.cluster_label}` : null,
    item.nb_signals_total !== undefined && item.nb_signals_total !== null
      ? `${item.nb_signals_total} signals detected`
      : null,
  ].filter(Boolean) as string[];

  return {
    id: item.company_id,
    company_id: item.company_id,
    company: item.name,
    name: item.name,

    contact: item.contact ?? "",
    phone: item.phone ?? "",
    email: item.email ?? undefined,
    website: item.website ?? undefined,
    linkedin_url: item.linkedin_url ?? undefined,

    country: item.country ?? "",
    region: item.region ?? undefined,
    city: item.city ?? undefined,
    industry: item.industry ?? item.sector ?? "",
    sector: item.sector ?? "",

    stage: label,
    label,

    score,
    final_score: score,
    raw_score: item.raw_score ?? undefined,

    d1_score: item.d1_score ?? undefined,
    d2_score: item.d2_score ?? undefined,
    d3_score: item.d3_score ?? undefined,
    d4_score: item.d4_score ?? undefined,
    d5_score: item.d5_score ?? undefined,

    cluster_label: item.cluster_label ?? undefined,
    priority_rank: item.priority_rank ?? undefined,
    recommended_service: item.recommended_service ?? undefined,
    nb_signals_total: item.nb_signals_total ?? undefined,
    nb_negatif: item.nb_negatif ?? undefined,
    confidence_factor: item.confidence_factor ?? undefined,
    crisis_penalty: item.crisis_penalty ?? undefined,
    employee_bucket: item.employee_bucket ?? undefined,

    top_technologies: item.top_technologies ?? undefined,
    top_keywords: item.top_keywords ?? undefined,

    updatedAt: item.computed_at ?? new Date().toISOString(),
    computed_at: item.computed_at ?? undefined,

    insights,
  };
}

export const prospectsService = {
  async list(params?: { stage?: string; search?: string; limit?: number; offset?: number }): Promise<Prospect[]> {
    const pageSize = params?.limit ?? 100;
    const page = params?.offset ? Math.floor(params.offset / pageSize) + 1 : 1;

    const queryParams: Record<string, string | number> = {
      page,
      page_size: pageSize,
    };

    if (params?.stage && params.stage !== "ALL") {
      queryParams.label = params.stage;
    }

    const res = await apiClient.get<DiscoveryListResponse>("/discovery/", {
      params: queryParams,
    });

    let items = (res.items ?? []).map(mapDiscoveryToProspect);

    if (params?.search) {
      const q = params.search.trim().toLowerCase();
      items = items.filter((p) =>
        p.company.toLowerCase().includes(q) ||
        p.contact.toLowerCase().includes(q) ||
        p.industry.toLowerCase().includes(q) ||
        p.country.toLowerCase().includes(q) ||
        p.sector.toLowerCase().includes(q)
      );
    }

    return items;
  },

  async getById(id: string): Promise<Prospect> {
    const item = await apiClient.get<DiscoveryBackendItem>(`/discovery/${id}`);
    return mapDiscoveryToProspect(item);
  },

  async updateStage(id: string, stage: Prospect["stage"]): Promise<Prospect> {
    const current = await this.getById(id);
    return { ...current, stage, label: stage };
  },
};
