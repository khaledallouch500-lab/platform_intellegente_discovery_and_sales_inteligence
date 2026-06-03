/**
 * src/services/discovery.service.ts "" VERSION CORRIGÃ‰E
 * Aligne avec la vraie réponse backend :
 *   POST /jobs/scrape -> { job_id, status, message }
 *   GET  /jobs/{id}   -> { id, job_id, url, status, phases, result, ... }
 *
 * REMPLACE ton fichier actuel src/services/discovery.service.ts
 */

import { apiClient } from "../api/apiClient";
import type { Job, CreateJobPayload } from "../types/Job";

const POLL_INTERVAL_MS    = 3_000;
const MAX_POLL_DURATION_MS = 15 * 60 * 1000;

export type DiscoveryProgressCallback = (job: Job) => void;

// Réponse réelle de POST /jobs/scrape
type BackendCreateResponse = {
  job_id:  string;
  status:  string;
  message: string;
};

export const discoveryService = {
  async runAndPoll(
    url: string,
    onProgress: DiscoveryProgressCallback,
    options?: CreateJobPayload["options"]
  ): Promise<Job> {
    const isDemoMode = import.meta.env.VITE_DEMO_MODE === "true";
    if (isDemoMode) return _demoRunAndPoll(url, onProgress);

    // 1. Créer le job "" backend attend { url, options? }
    const created = await apiClient.post<BackendCreateResponse>("/jobs/scrape", {
      url,
      options: options ?? {},
    });
    const jobId = created.job_id;

    // 2. Polling GET /jobs/{id}
    const start = Date.now();
    while (Date.now() - start < MAX_POLL_DURATION_MS) {
      const job = await apiClient.get<Job>(`/jobs/${jobId}`);
      onProgress(job);
      if (job.status === "DONE" || job.status === "FAILED") return job;
      await _sleep(POLL_INTERVAL_MS);
    }

    throw new Error("Job polling timeout après 15 minutes");
  },

  async listJobs(params?: { limit?: number; offset?: number; status?: string }): Promise<Job[]> {
    if (import.meta.env.VITE_DEMO_MODE === "true") return _demoJobs();
    const res = await apiClient.get<{ total: number; items: Job[] }>("/jobs/", { params });
    return res.items ?? [];
  },

  async getJob(id: string): Promise<Job> {
    if (import.meta.env.VITE_DEMO_MODE === "true") {
      const jobs = await _demoJobs();
      return jobs.find(j => j.id === id) ?? jobs[0];
    }
    return apiClient.get<Job>(`/jobs/${id}`);
  },

  async cancelJob(id: string): Promise<void> {
    if (import.meta.env.VITE_DEMO_MODE === "true") return;
    await apiClient.patch(`/jobs/${id}/cancel`);
  },
};

function _sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function _demoRunAndPoll(url: string, onProgress: DiscoveryProgressCallback): Promise<Job> {
  const jobId = "demo-" + Date.now();
  const company = url.replace(/https?:\/\//, "").split("/")[0].toUpperCase();
  const phases: any[] = [
    { phase: 1, name: "Site scraping",            status: "pending" as "pending" | "running" | "done" | "skipped" | "failed" },
    { phase: 2, name: "LinkedIn",                  status: "pending" as "pending" | "running" | "done" | "skipped" | "failed" },
    { phase: 3, name: "Finance (Pappers + Yahoo)", status: "pending" as "pending" | "running" | "done" | "skipped" | "failed" },
    { phase: 4, name: "Reviews (Trustpilot)",      status: "pending" as "pending" | "running" | "done" | "skipped" | "failed" },
    { phase: 5, name: "Articles",                  status: "pending" as "pending" | "running" | "done" | "skipped" | "failed" },
    { phase: 6, name: "Technologies",              status: "pending" as "pending" | "running" | "done" | "skipped" | "failed" },
  ];
  for (let i = 0; i < phases.length; i++) {
    phases[i] = { ...phases[i], status: "running" };
    onProgress({ id: jobId, type: "Discovery", url, status: "RUNNING", created_at: new Date().toISOString(), phases: [...phases] });
    await _sleep(1200);
    phases[i] = { ...phases[i], status: i === 1 ? "skipped" : "done", duration_s: Math.floor(Math.random() * 30 + 5) };
    onProgress({ id: jobId, type: "Discovery", url, status: "RUNNING", created_at: new Date().toISOString(), phases: [...phases] });
  }
  const finalJob: Job = {
    id: jobId, type: "Discovery", url, status: "DONE",
    created_at: new Date().toISOString(), finished_at: new Date().toISOString(), duration_s: 97, phases,
    result: { company, website: url, completeness: 78, score: 88, industry: "IT Services", country: "France", size: "50-200", revenue_range: "$5M-$20M", founded_year: 2018, services: ["Cybersecurity", "Observability", "Monitoring"], tech_stack: ["AWS", "Docker", "Kubernetes", "React", "PostgreSQL"], growth_signals: ["Hiring: +9 roles (30d)", "New partnership with AWS", "Product launch announced"], contacts: [{ name: "Justin Saris", role: "Head of Ops", email: "justin@company.com" }], reviews: [{ platform: "Trustpilot", rating: 4.2, count: 312 }] },
  };
  onProgress(finalJob);
  return finalJob;
}

function _demoJobs(): Promise<Job[]> {
  return Promise.resolve([
    { id: "job-1201", job_id: "job-1201", type: "Discovery", url: "https://ovhcloud.com", status: "DONE", created_at: "2026-03-01T10:00:00Z", duration_s: 417, result: { company: "OVHcloud", website: "https://ovhcloud.com", completeness: 64, score: 82 } },
    { id: "job-1202", job_id: "job-1202", type: "Discovery", url: "https://orange.com", status: "FAILED", created_at: "2026-03-01T12:00:00Z", error: "LinkedIn scraping timeout" },
    { id: "job-1203", job_id: "job-1203", type: "Discovery", url: "https://capgemini.com", status: "RUNNING", created_at: "2026-03-01T14:00:00Z" },
  ]);
}




