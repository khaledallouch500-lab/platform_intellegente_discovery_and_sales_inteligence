// @ts-nocheck
/**
 * CompanyReport.tsx - Confoline Sales Intelligence
 * Premium consultant-oriented report - redesigned
 * Route: /company/:id/report OR /company/report?name=Company
 */

import React from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { pipelineService } from "../services/pipeline.service";
import type { CompanyReport as TCompanyReport } from "../services/pipeline.service";



async function exportBackendProspectionPdf() {
  const companyId = window.location.pathname.match(/\/company\/([^/]+)\/report/)?.[1];

  if (!companyId) {
    alert("Export PDF impossible : company_id introuvable.");
    return;
  }

  let apiBase =
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8000/api/v1";

  apiBase = String(apiBase).replace(/\/$/, "");

  if (!apiBase.endsWith("/api/v1")) {
    apiBase = `${apiBase}/api/v1`;
  }

  const token =
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("authToken") ||
    "";

  const response = await fetch(`${apiBase}/discovery/${companyId}/export-pdf`, {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    const msg = await response.text().catch(() => "");
    console.error("PDF backend error:", response.status, msg);
    alert("Erreur export PDF : le backend n'a pas généré le fichier.");
    return;
  }

  const blob = await response.blob();
  const disposition = response.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const fileName = match?.[1] || `fiche-prospection-${companyId}.pdf`;

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}


// ———————————————————————————————————————
// Helpers
// ———————————————————————————————————————

function cleanText(value: unknown, fallback = "Non disponible"): string {
  if (value == null || value === "") return fallback;
  let text = String(value);
  const replacements: Array<[string, string]> = [
    ["\u00e9", "é"], ["\u00e8", "è"], ["\u00ea", "ê"], ["\u00e0", "à"],
    ["\u00f4", "ô"], ["\u00ee", "î"], ["\u00e7", "ç"], ["\u2019", "’"],
    ["\u00a0", " "], ["\u00b7", "-"],
  ];
  replacements.forEach(([from, to]) => { text = text.split(from).join(to); });
  return text.replace(/\s+/g, " ").trim() || fallback;
}


function cleanVisibleText(input: unknown): string {
  let s = String(input ?? "");

  const replacements: Array<[string, string]> = [
    ["Ã©", "é"], ["Ã¨", "è"], ["Ãª", "ê"], ["Ã«", "ë"],
    ["Ã ", "à"], ["Ã¢", "â"], ["Ã§", "ç"], ["Ã®", "î"],
    ["Ã¯", "ï"], ["Ã´", "ô"], ["Ã¹", "ù"], ["Ã»", "û"],
    ["Ã¼", "ü"], ["Ã‰", "É"], ["Ãˆ", "È"], ["Ã‡", "Ç"],
    ["â€™", "’"], ["â€œ", "\""], ["â€", "\""], ["â€¦", "…"],
    ["â€“", "–"], ["â€”", "—"], ["Â°", "°"], ["Â«", "«"],
    ["Â»", "»"], ["Â ", " "],
    ["représente", "représente"],
    ["opportunité", "opportunité"],
    ["priorité", "priorité"],
    ["poss?de", "possède"],
    ["d?int?r?t", "d’intérêt"],
    ["bas?", "basé"],
    ["l?entreprise", "l’entreprise"],
    ["L?entreprise", "L’entreprise"],
    ["l’adéquation", "l’adéquation"],
    ["recommandés", "recommandés"],
    ["recommandé", "recommandé"],
    ["qualit?", "qualité"],
    ["d?taill?es", "détaillées"],
    ["Probl?mes", "Problèmes"],
    ["probl?mes", "problèmes"],
    ["probl?me", "problème"],
    ["détectés", "détectés"],
    ["détecté", "détecté"],
    ["r?sum?", "résumé"],
    ["données", "données"],
    ["financi?res", "financières"],
    ["analys?es", "analysées"],
    ["analys?s", "analysés"],
    ["analys?", "analysé"],
    ["l?appel", "l’appel"],
    ["d?appel", "d’appel"],
    ["d?abonnement", "d’abonnement"],
    ["d?sabonnement", "désabonnement"],
    ["l?onglet", "l’onglet"],
    ["t?l?phone", "téléphone"],
    ["T?l?phone", "Téléphone"],
    ["int?ressante", "intéressante"],
    ["int?r?t", "intérêt"],
    ["confirm?", "confirmé"],
    ["utilis?es", "utilisées"],
    ["utilis?", "utilisé"],
    ["généré", "généré"],
    ["nÃ©gatif", "négatif"],
  ];

  for (const [bad, good] of replacements) {
    if (bad) s = s.split(bad).join(good);
  }

  return s;
}


function safeStr(value: unknown, fallback = "N/A"): string {
  if (value === null || value === undefined) return fallback;
  const s = cleanVisibleText(value).trim();
  return s.length ? s : fallback;
}

function safeArr(value: unknown): string[] { return Array.isArray(value) ? value.map((x) => safeStr(x, "")).filter(Boolean) : []; }
function fmtInt(value: unknown): string { const n = Number(value); return Number.isFinite(n) ? Math.round(n).toString() : "-"; }
function fmtScore(value: unknown): number { const n = Number(value); return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0; }
function fmtDate(value: unknown): string {
  if (!value) return "";
  const d = new Date(String(value));
  if (Number.isNaN(d.getTime())) return safeStr(value, "");
  return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}


const pickCompanyDescription = (r: any) =>
  safeStr(
    r?.description ||
    r?.linkedin_description ||
    r?.linkedinDescription ||
    r?.company_description ||
    r?.companyDescription ||
    r?.source_company_info?.description ||
    r?.source_company_info?.linkedin_description ||
    r?.sourceCompanyInfo?.description ||
    r?.company?.description ||
    r?.company?.linkedin_description ||
    r?.silver_company?.description ||
    r?.silver_company_full?.description ||
    r?.raw?.description ||
    r?.raw?.linkedin_description ||
    r?.report?.description ||
    r?.report?.linkedin_description,
    "Description de l'entreprise non disponible dans les donnees importees."
  );

function initials(name: string): string {
  return safeStr(name, "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
}
function flagFromIso2(code: string): string {
  const clean = String(code || "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(clean)) return String.fromCodePoint(0x1F310);
  return clean.replace(/[A-Z]/g, (char) => String.fromCodePoint(127397 + char.charCodeAt(0)));
}

function normalizeCountryValue(value: unknown): string {
  return safeStr(value, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function countryFlag(value: unknown): string {
  const c = normalizeCountryValue(value);

  const map: Record<string, string> = {
    "fr": "FR", "france": "FR",
    "tn": "TN", "tunisia": "TN", "tunisie": "TN",
    "us": "US", "usa": "US", "united states": "US", "united states of america": "US", "etats unis": "US",
    "gb": "GB", "uk": "GB", "united kingdom": "GB", "royaume uni": "GB", "england": "GB",
    "de": "DE", "germany": "DE", "allemagne": "DE",
    "es": "ES", "spain": "ES", "espagne": "ES",
    "it": "IT", "italy": "IT", "italie": "IT",
    "ca": "CA", "canada": "CA",
    "ma": "MA", "morocco": "MA", "maroc": "MA",
    "dz": "DZ", "algeria": "DZ", "algerie": "DZ",
    "eg": "EG", "egypt": "EG", "egypte": "EG",
    "be": "BE", "belgium": "BE", "belgique": "BE",
    "ch": "CH", "switzerland": "CH", "suisse": "CH",
    "nl": "NL", "netherlands": "NL", "pays bas": "NL",
    "pt": "PT", "portugal": "PT",
    "ae": "AE", "uae": "AE", "united arab emirates": "AE", "emirats arabes unis": "AE",
    "sa": "SA", "saudi arabia": "SA", "arabie saoudite": "SA",
    "qa": "QA", "qatar": "QA",
    "tr": "TR", "turkey": "TR", "turquie": "TR",
    "br": "BR", "brazil": "BR", "bresil": "BR",
    "in": "IN", "india": "IN", "inde": "IN",
    "cn": "CN", "china": "CN", "chine": "CN",
    "jp": "JP", "japan": "JP", "japon": "JP",
    "kr": "KR", "south korea": "KR", "korea": "KR", "coree": "KR"
  };

  if (map[c]) return flagFromIso2(map[c]);

  for (const key of Object.keys(map)) {
    if (key.length > 2 && c.includes(key)) return flagFromIso2(map[key]);
  }

  return String.fromCodePoint(0x1F310);
}
function normalizeReport(raw: TCompanyReport) {
  const name = raw?.name || raw?.company_name || raw?.company || "Unknown Company";
  const score = fmtScore(raw?.final_score ?? raw?.score ?? raw?._score);
  return { ...raw, name: safeStr(name, "Unknown Company"), _score: score };
}
function getScoreColor(score: number) {
  if (score >= 75) return "#DC2626";
  if (score >= 45) return "#D97706";
  return "#64748B";
}
function getLabelConfig(label?: string) {
  const l = String(label || "COLD").toUpperCase();
  if (l === "HOT") return { value: "HOT", text: "Priorité immédiate", bg: "#FEF2F2", border: "#FECACA", color: "#DC2626", dot: "#DC2626" };
  if (l === "WARM") return { value: "WARM", text: "Cible prometteuse", bg: "#FFF7ED", border: "#FED7AA", color: "#D97706", dot: "#F59E0B" };
  return { value: "COLD", text: "À surveiller", bg: "#F8FAFC", border: "#CBD5E1", color: "#64748B", dot: "#94A3B8" };
}
function pickValue(item: any, keys: string[], fallback = "") {
  for (const key of keys) {
    const v = item?.[key];
    if (typeof v === "string" && v.trim()) return cleanText(v, fallback);
    if (typeof v === "number" && Number.isFinite(v)) return String(v);
  }
  return fallback;
}
function getApiBaseUrl(): string {
  if (typeof import.meta !== "undefined" && (import.meta as any).env) {
    const e = (import.meta as any).env;
    return e.VITE_API_BASE_URL || e.VITE_BACKEND_URL || "/api";
  }
  return "/api";
}
function getAuthToken(): string | null {
  try { return localStorage.getItem("access_token") || localStorage.getItem("auth_token") || localStorage.getItem("token") || null; }
  catch { return null; }
}
async function exportCompanyFullPdf(companyId: string, companyName?: string) {
  if (!companyId) throw new Error("Missing company id for PDF export.");
  const token = getAuthToken();
  const response = await fetch(`${getApiBaseUrl()}/discovery/${companyId}/export-pdf`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) throw new Error(await response.text().catch(() => "PDF export failed."));
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const safeName = safeStr(companyName, "company").replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "company";
  const a = document.createElement("a");
  a.href = url;
  a.download = `company-report-${safeName}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

// ———————————————————————————————————————
// UI Primitives
// ———————————————————————————————————————

function LoadingSkeleton() {
  return (
    <div className="cr-page">
      <style>{CR_STYLES}</style>
      <div className="cr-loading">
        <div className="cr-skel cr-skel-hero" />
        <div className="cr-skel cr-skel-snap" />
        <div className="cr-skel cr-skel-main" />
      </div>
    </div>
  );
}

function ErrorState({ message, onBack, onDiscover }: { message: string; onBack: () => void; onDiscover: () => void }) {
  return (
    <div className="cr-page">
      <style>{CR_STYLES}</style>
      <div className="cr-error-wrap">
        <div className="cr-error-icon">!</div>
        <h2>Rapport introuvable</h2>
        <p>{message}</p>
        <div className="cr-error-actions">
          <button className="cr-btn cr-btn-outline" onClick={onBack}>Retour aux prospects</button>
          <button className="cr-btn cr-btn-primary" onClick={onDiscover}>Lancer une analyse</button>
        </div>
      </div>
    </div>
  );
}

function Modal({ open, onClose, title, children, wide = false }: {
  open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean;
}) {
  React.useEffect(() => {
    if (!open) return;
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", fn);
    return () => document.removeEventListener("keydown", fn);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="cr-overlay" onClick={onClose}>
      <div className={`cr-modal ${wide ? "cr-modal-wide" : ""}`} onClick={(e) => e.stopPropagation()}>
        <div className="cr-modal-head">
          <h2>{cleanVisibleText(title)}</h2>
          <button className="cr-modal-close" onClick={onClose} aria-label="Fermer">✕</button>
        </div>
        <div className="cr-modal-body">{children}</div>
      </div>
    </div>
  );
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <svg width="96" height="96" viewBox="0 0 96 96">
      <circle cx="48" cy="48" r={r} fill="none" stroke="#EEF2F7" strokeWidth="8" />
      <circle cx="48" cy="48" r={r} fill="none" stroke={color} strokeWidth="8"
        strokeDasharray={`${dash} ${circ}`} strokeDashoffset={circ / 4} strokeLinecap="round" />
      <text x="48" y="54" textAnchor="middle" fill={color} fontSize="22" fontWeight="700">{Math.round(score)}</text>
    </svg>
  );
}

function DimBar({ label, value, max, color }: { label: string; value?: number; max: number; color: string }) {
  const n = Number(value);
  const pct = Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round((n / max) * 100))) : 0;
  return (
    <div className="cr-dim">
      <div className="cr-dim-head">
        <span className="cr-dim-label">{label}</span>
        <b className="cr-dim-val" style={{ color }}>{Number.isFinite(n) ? `${Math.round(n)}/${max}` : "-"}</b>
      </div>
      <div className="cr-dim-track">
        <div className="cr-dim-fill" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

// Converts country name or code to flag emoji
function countryToFlag(country: string): string {
  if (!country) return "🌍";
  const c = country.trim().toUpperCase();
  // Direct 2-letter ISO code
  if (/^[A-Z]{2}$/.test(c)) {
    return c.replace(/./g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
  }
  // Common names map
  const map: Record<string, string> = {
    FRANCE: "🇫🇷", FRENCH: "🇫🇷", "UNITED STATES": "🇺🇸", USA: "🇺🇸", "US": "🇺🇸",
    "UNITED KINGDOM": "🇬🇧", UK: "🇬🇧", GERMANY: "🇩🇪", SPAIN: "🇪🇸", ITALY: "🇮🇹",
    NETHERLANDS: "🇳🇱", BELGIUM: "🇧🇪", SWITZERLAND: "🇨🇭", CANADA: "🇨🇦",
    AUSTRALIA: "🇦🇺", JAPAN: "🇯🇵", CHINA: "🇨🇳", INDIA: "🇮🇳", BRAZIL: "🇧🇷",
    PORTUGAL: "🇵🇹", SWEDEN: "🇸🇪", NORWAY: "🇳🇴", DENMARK: "🇩🇰", FINLAND: "🇫🇮",
    POLAND: "🇵🇱", AUSTRIA: "🇦🇹", LUXEMBOURG: "🇱🇺", SINGAPORE: "🇸🇬",
    "UNITED ARAB EMIRATES": "🇦🇪", UAE: "🇦🇪", MAROC: "🇲🇦", MOROCCO: "🇲🇦",
    TUNISIE: "🇹🇳", TUNISIA: "🇹🇳", ALGERIE: "🇩🇿", ALGERIA: "🇩🇿",
  };
  return map[c] || "🌍";
}

// SVG Icons for access cards
function IconAlert() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
    </svg>
  );
}
function IconDocument() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
      <polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
    </svg>
  );
}
function IconPeople() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
      <circle cx="9" cy="7" r="4"/>
      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
    </svg>
  );
}

function IconBriefcase() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>
      <path d="M2 13h20"/>
    </svg>
  );
}

function IconHandshake() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 17l-2 2a3 3 0 0 1-4.2 0l-1.4-1.4a3 3 0 0 1 0-4.2L8 8"/>
      <path d="M13 7l2-2a3 3 0 0 1 4.2 0l1.4 1.4a3 3 0 0 1 0 4.2L16 16"/>
      <path d="M8 12h8"/>
    </svg>
  );
}

function IconTarget() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/>
      <circle cx="12" cy="12" r="6"/>
      <circle cx="12" cy="12" r="2"/>
    </svg>
  );
}

function SnapCard({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="cr-snap">
      <span className="cr-snap-label">{label}</span>
      {href
        ? <a className="cr-snap-val cr-snap-link" href={href} target="_blank" rel="noreferrer">{value} ↗</a>
        : <strong className="cr-snap-val">{value}</strong>}
    </div>
  );
}

function AccessCard({ tone, iconEl, title, count, onClick }: {
  tone: "red" | "blue" | "green" | "orange" | "purple"; iconEl: React.ReactNode; title: string; count: string; onClick: () => void;
}) {
  return (
    <button className={`cr-access cr-access-${tone}`} onClick={onClick}>
      <span className={`cr-access-icon cr-access-icon-${tone}`}>{iconEl}</span>
      <span className="cr-access-text">
        <strong>{cleanVisibleText(title)}</strong>
        <small>{count}</small>
      </span>
      <span className="cr-access-arrow">→</span>
    </button>
  );
}

// ———————————————————————————————————————
// Modal Content Components
// ———————————————————————————————————————







const getMemberJobTitle = (m: any) =>
  safeStr(
    m?.job_title ||
    m?.title ||
    m?.position ||
    m?.poste ||
    m?.role ||
    m?.function ||
    m?.fonction ||
    m?.headline ||
    m?.linkedin_title ||
    m?.occupation,
    "Poste non disponible"
  );

function buildProofCards(
  problem: any,
  sourceArticles: any[],
  sourceReviews: any[],
  sourceReviewComments: any[]
) {
  const cards: Array<{
    kind: string;
    title: string;
    excerpt: string;
    author: string;
    date: string;
    url?: string;
  }> = [];

  const evidenceUsed = Array.isArray(problem?.evidence_used)
    ? problem.evidence_used
    : [];

  evidenceUsed.forEach((ev: any) => {
    const sourceType = String(ev?.source_type || ev?.source || "").toLowerCase();

    // On garde uniquement les commentaires réellement utilisés par Qwen.
    if (
      !sourceType.includes("commentaire") &&
      !sourceType.includes("comment") &&
      !sourceType.includes("review")
    ) {
      return;
    }

    const author = pickValue(
      ev,
      ["author", "auteur", "source_author", "reviewer", "user", "username"],
      "Auteur non disponible"
    );

    const date = pickValue(
      ev,
      ["date", "source_date", "comment_date", "date_avis", "published_at", "created_at"],
      "Date non disponible"
    );

    const excerpt = pickValue(
      ev,
      ["value", "excerpt", "content", "contenu", "comment", "text", "summary"],
      "Commentaire utilisé par Qwen sans extrait detaille."
    );

    cards.push({
      kind: "Commentaire client",
      title: pickValue(ev, ["label", "title", "source_title"], "Commentaire utilisé comme preuve"),
      excerpt,
      author,
      date,
      url: ev?.url || ev?.source_url || ev?.link,
    });
  });

  return cards.slice(0, 8);
}


function ProblemItem({
  problem,
  index,
  sourceArticles = [],
  sourceReviews = [],
  sourceReviewComments = [],
}: {
  problem: any;
  index: number;
  sourceArticles?: any[];
  sourceReviews?: any[];
  sourceReviewComments?: any[];
}) {
  const [open, setOpen] = React.useState(index === 0);
  const [proofOpen, setProofOpen] = React.useState(false);

  const title = safeStr(problem?.title || problem?.problem || problem?.name, "Probleme commercial a qualifier");
  const service = safeStr(problem?.related_service || problem?.service || problem?.category, "Qualification commerciale");
  const observed = safeStr(problem?.description || problem?.problem || problem?.summary, "Signal a verifier pendant l'appel.");
  const interpretation = safeStr(
    problem?.interpretation || problem?.how_to_interpret || problem?.meaning,
    "Ce signal doit etre qualifie pendant l'appel. Il ne doit pas etre presente comme un probleme confirme sans validation."
  );
  const why = safeStr(
    problem?.confoline_importance || problem?.business_impact || problem?.why_confoline,
    `Ce signal peut ouvrir un angle commercial lie a ${cleanVisibleText(service)}.`
  );
  const question = safeStr(
    problem?.question_to_ask || problem?.call_question,
    "Comment validez-vous aujourd'hui ce sujet avant mise en production ?"
  );

  const proofs = buildProofCards(problem, sourceArticles, sourceReviews, sourceReviewComments);

  return (
    <div className="cr2-problem-final-card">
      <button className="cr2-problem-final-head" onClick={() => setOpen(!open)}>
        <div className="cr2-problem-final-line">
          <span className="cr2-problem-final-index">{index + 1}</span>
          <span className="cr2-problem-final-title">{cleanVisibleText(title)}</span>
          <span className="cr2-problem-final-arrow">-&gt;</span>
          <span className="cr2-problem-final-signal">SIGNAL !!</span>
        </div>
        <span className="cr2-chevron">{open ? "\u25b4" : "\u25be"}</span>
      </button>

      {open && (
        <div className="cr2-problem-final-body">
          <div className="cr2-problem-red-block">
            <div className="cr2-problem-red-icon">!</div>
            <div>
              <span className="cr2-problem-red-label">Probleme detecte / signal d'alerte</span>
              <p>{cleanVisibleText(observed)}</p>
            </div>
          </div>

          <div className="cr2-problem-grid-2">
            <div className="cr2-problem-info-block cr2-problem-orange">
              <span className="cr2-problem-block-label">Comment l'interpreter</span>
              <p>{cleanVisibleText(interpretation)}</p>
            </div>

            <div className="cr2-problem-info-block cr2-problem-purple">
              <span className="cr2-problem-block-label">Pourquoi c'est important pour Confoline</span>
              <p>{cleanVisibleText(why)}</p>
            </div>
          </div>

          <div className="cr2-problem-green-block">
            <span className="cr2-green-service-label">Service recommandé</span>
            <strong>{cleanVisibleText(service)}</strong>
            <p>Ce service est l'angle commercial a proposer ou a verifier pendant l'appel.</p>
          </div>

          <div className="cr2-proof-compact-block">
            <div>
              <span className="cr2-problem-block-label">Commentaires clients utilisés comme preuves</span>
              <p>
                {proofs.length > 0
                  ? `${proofs.length} commentaire(s) disponible(s) avec auteur et date.`
                  : ""}
              </p>
            </div>

            <button type="button" className="cr2-proof-open-btn" onClick={() => setProofOpen(true)}>
              Voir les commentaires
            </button>
          </div>

          <div className="cr2-question-block cr2-question-block-premium">
            <span className="cr2-question-label">Question a poser pendant l'appel</span>
            <p>{cleanVisibleText(question)}</p>
          </div>

          <Modal
      open={proofOpen}
            onClose={() => setProofOpen(false)}
            title={`Commentaires clients utilisés comme preuves - ${cleanVisibleText(title)}`}
          >
            {proofs.length > 0 ? (
              <div className="cr2-proof-modal-list">
                {proofs.map((src, i) => (
                  <div key={i} className="cr2-proof-modal-card">
                    <div className="cr2-proof-modal-top">
                      <span className="cr2-source-kind">{src.kind}</span>
                      <span className="cr2-source-strength">{i === 0 ? "Source principale" : "Source de contexte"}</span>
                    </div>

                    <div className="cr2-source-justification-title">{cleanVisibleText(src.title)}</div>

                    <div className="cr-proof-comment-meta">
                      <span>{src.author || "Auteur non disponible"}</span>
                      <span>{src.date || "Date non disponible"}</span>
                    </div>

                    <p>{cleanVisibleText(src.excerpt)}</p>

                    {src.url && (
                      <a href={String(src.url)} target="_blank" rel="noreferrer" className="cr2-link-small">
                        Ouvrir la source &rarr;
                      </a>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="cr2-no-proof-box">
                
              </div>
            )}
          </Modal>
        </div>
      )}
    </div>
  );
}



function SourcesContent({
  sourceArticles = [],
  sourceReviews = [],
  sourceReviewComments = [],
  sourceTechnologies = [],
  sourceFinancials = [],
  report = null,
}: any) {
  const r: any = report || {};

  const articles = Array.isArray(sourceArticles) && sourceArticles.length
    ? sourceArticles
    : Array.isArray(r.source_articles)
      ? r.source_articles
      : [];

  const comments = Array.isArray(sourceReviewComments) && sourceReviewComments.length
    ? sourceReviewComments
    : Array.isArray(r.source_review_comments)
      ? r.source_review_comments
      : [];

  const reviews = Array.isArray(sourceReviews) && sourceReviews.length
    ? sourceReviews
    : Array.isArray(r.source_reviews)
      ? r.source_reviews
      : [];

  const financials = Array.isArray(sourceFinancials) && sourceFinancials.length
    ? sourceFinancials
    : Array.isArray(r.source_financials)
      ? r.source_financials
      : [];

  const yahooFinancials = financials.filter((x: any) =>
    String(x?.source || x?.provider || x?.platform || "").toLowerCase().includes("yahoo")
  );

  const pappersFinancials = financials.filter((x: any) =>
    String(x?.source || x?.provider || x?.platform || "").toLowerCase().includes("pappers")
  );

  const [tab, setTab] = React.useState<"articles" | "comments" | "yahoo" | "pappers">("articles");

  const tabs = [
    { id: "articles", label: "Articles analysés", count: articles.length },
    { id: "comments", label: "Commentaires clients", count: comments.length },
    { id: "yahoo", label: "Finance Yahoo", count: yahooFinancials.length },
    { id: "pappers", label: "Finance Pappers", count: pappersFinancials.length },
  ] as const;

  const renderEmpty = (text: string) => (
    <div className="cr-source-empty">{text}</div>
  );

  const renderArticle = (item: any, i: number) => (
    <div key={i} className="cr-source-card cr-source-article-card">
      <div className="cr-source-card-head">
        <span className="cr-badge cr-badge-blue">Article</span>
        <span className="cr-source-date">
          {safeStr(item?.publication_date || item?.date || item?.published_at, "Date non disponible")}
        </span>
              <div className="cr-member-job">
                {getMemberJobTitle(item)}
              </div>

      </div>

      <h4>{pickValue(item, ["title", "headline", "titre", "source_domain"], "Article analysé")}</h4>

      <p>
        {pickValue(
          item,
          ["summary", "excerpt", "description", "content", "text", "nlp_ready"],
          "Article analysé disponible sans résumé détaillé."
        )}
      </p>

      {(item?.url || item?.source_url || item?.link || item?.article_url) && (
        <a
      className="cr-source-link"
          href={String(item?.url || item?.source_url || item?.link || item?.article_url)}
          target="_blank"
          rel="noreferrer"
        >
          Ouvrir l’article
        </a>
      )}
    </div>
  );

  const renderComment = (item: any, i: number) => (
    <div key={i} className="cr-source-card cr-source-comment-card">
      <div className="cr-source-card-head">
        <span className="cr-badge cr-badge-red">Commentaire client</span>
        <span className="cr-source-date">
          {safeStr(item?.comment_date || item?.date_avis || item?.date || item?.created_at, "Date non disponible")}
        </span>
      </div>

      <div className="cr-source-author">
        {safeStr(item?.author || item?.auteur || item?.user || item?.reviewer, "Auteur non disponible")}
      </div>

      <h4>{pickValue(item, ["title", "titre", "subject"], "Commentaire analysé")}</h4>

      <p>
        {pickValue(
          item,
          ["content", "contenu", "comment", "comment_text", "review_text", "text", "message", "body"],
          "Commentaire client disponible sans extrait détaillé."
        )}
      </p>

      {(item?.sentiment || item?.themes_detected || item?.themes_detectes) && (
        <div className="cr-source-mini-meta">
          {item?.sentiment && <span>Sentiment : {String(item.sentiment)}</span>}
          {(item?.themes_detected || item?.themes_detectes) && (
            <span>Thèmes : {String(item?.themes_detected || item?.themes_detectes)}</span>
          )}
        </div>
      )}
    </div>
  );


  const formatFinanceKey = (key: string) =>
    String(key)
      .replace(/_/g, " ")
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const flattenFinanceData = (obj: any, prefix = ""): Record<string, any> => {
    const out: Record<string, any> = {};

    Object.entries(obj || {}).forEach(([key, value]) => {
      const fullKey = prefix ? `${prefix}_${key}` : key;

      if (value && typeof value === "object" && !Array.isArray(value)) {
        Object.assign(out, flattenFinanceData(value, fullKey));
      } else {
        out[fullKey] = value;
      }
    });

    return out;
  };

  const isUsefulFinanceValue = (value: any) => {
    if (value === null || value === undefined) return false;
    if (typeof value === "string" && value.trim() === "") return false;
    if (Array.isArray(value) && value.length === 0) return false;
    if (typeof value === "object" && Object.keys(value).length === 0) return false;
    return true;
  };

  const renderFinanceValue = (value: any) => {
    if (value === null || value === undefined) return "N/A";
    if (Array.isArray(value)) return value.join(", ");
    if (typeof value === "object") return JSON.stringify(value);
    return String(value);
  };

  const renderAllFinanceFields = (item: any, hiddenKeys: string[] = []) => {
    const hidden = new Set([
      "company_id",
      "financial_id",
      "created_at",
      "updated_at",
      ...hiddenKeys,
    ]);

    const flat = flattenFinanceData(item);

    const entries = Object.entries(flat)
      .filter(([key, value]) => !hidden.has(key) && isUsefulFinanceValue(value));

    if (entries.length === 0) {
      return <div className="cr-source-empty">Aucune donnee detaillee disponible.</div>;
    }

    return (
      <div className="cr-finance-all-grid">
        {entries.map(([key, value]) => (
          <div key={key} className="cr-finance-all-item">
            <span>{formatFinanceKey(key)}</span>
            <strong>{renderFinanceValue(value)}</strong>
          </div>
        ))}
      </div>
    );
  };


  const renderYahoo = (item: any, i: number) => (
    <div key={i} className="cr-source-card cr-source-finance-card">
      <div className="cr-source-card-head">
        <span className="cr-badge cr-badge-green">Yahoo Finance</span>
        <span className="cr-source-date">
          {safeStr(item?.year || item?.date || item?.period || item?.updated_at, "Période non disponible")}
        </span>
      </div>

      <h4>{pickValue(item, ["recommendation_key", "symbol", "ticker", "source"], "Donnée Yahoo")}</h4>

      {renderAllFinanceFields(item, ["source"])}

      <div className="cr-finance-grid">
        <div><span>Recommandation</span><strong>{safeStr(item?.recommendation_key, "N/A")}</strong></div>
        <div><span>Analystes</span><strong>{safeStr(item?.nb_analyst_opinions, "N/A")}</strong></div>
        <div><span>Prix cible</span><strong>{safeStr(item?.target_mean_price || item?.target_price, "N/A")}</strong></div>
        <div><span>Market cap</span><strong>{safeStr(item?.market_cap, "N/A")}</strong></div>
      </div>
    </div>
  );

  const renderPappers = (item: any, i: number) => (
    <div key={i} className="cr-source-card cr-source-finance-card">
      <div className="cr-source-card-head">
        <span className="cr-badge cr-badge-purple">Pappers</span>
        <span className="cr-source-date">
          {safeStr(item?.year || item?.date || item?.period || item?.updated_at, "Période non disponible")}
        </span>
      </div>

      <h4>{pickValue(item, ["legal_form", "source", "name"], "Donnée Pappers")}</h4>

      <div className="cr-finance-grid">
        <div><span>CA</span><strong>{safeStr(item?.revenue || item?.chiffre_affaires || item?.ca, "N/A")}</strong></div>
        <div><span>Résultat</span><strong>{safeStr(item?.net_income || item?.resultat_net || item?.profit, "N/A")}</strong></div>
        <div><span>Capital</span><strong>{safeStr(item?.capital, "N/A")}</strong></div>
        <div><span>SIREN</span><strong>{safeStr(item?.siren, "N/A")}</strong></div>
      </div>
    </div>
  );

  return (
    <div className="cr-sources-premium">
      <div className="cr-source-tabs">
        {tabs.map((t) => (
          <button key={t.id}
            type="button"
            className={`cr-source-tab ${tab === t.id ? "active" : ""}`}
            onClick={() => setTab(t.id)}
          >
            <span>{t.label}</span>
            <strong>{t.count}</strong>
          </button>
        ))}
      </div>

      <div className="cr-source-panel">
        {tab === "articles" && (
          articles.length > 0
            ? articles.map(renderArticle)
            : renderEmpty("Aucun article analysé disponible.")
        )}

        {tab === "comments" && (
          comments.length > 0
            ? comments.map(renderComment)
            : renderEmpty("Aucun commentaire client analysé disponible.")
        )}

        {tab === "yahoo" && (
          yahooFinancials.length > 0
            ? yahooFinancials.map(renderYahoo)
            : renderEmpty("Aucune donnée financière Yahoo disponible.")
        )}

        {tab === "pappers" && (
          pappersFinancials.length > 0
            ? pappersFinancials.map(renderPappers)
            : renderEmpty("Aucune donnée financière Pappers disponible.")
        )}
      </div>
    </div>
  );
}


function MemberItem({ member }: { member: any }) {
  const name = safeStr(
    member?.name ||
    member?.full_name ||
    member?.member_name ||
    member?.person_name,
    "Membre identifié"
  );

  const role = safeStr(
    member?.job_title ||
    member?.title ||
    member?.position ||
    member?.poste ||
    member?.role ||
    member?.function ||
    member?.fonction ||
    member?.headline ||
    member?.linkedin_title ||
    member?.occupation ||
    member?.current_position,
    ""
  );

  const source = safeStr(member?.source || member?.provider || member?.origin, "");
  const linkedinUrl = safeStr(member?.linkedin_url || member?.profile_url || member?.url, "");

  return (
    <div className="cr-member">
      <div className="cr-member-avatar">{initials(name)}</div>

      <div className="cr-member-info">
        <strong>{name}</strong>

        {role ? (
          <p className="cr-member-position">{role}</p>
        ) : (
          <p className="cr-member-position cr-member-position-empty">Poste non disponible</p>
        )}

        {source && <small>{source}</small>}

        {linkedinUrl && (
          <a className="cr-link" href={String(linkedinUrl)} target="_blank" rel="noreferrer">
            LinkedIn →
          </a>
        )}
      </div>
    </div>
  );
}

function getArrayFromReport(r: any, keys: string[]): any[] {
  for (const key of keys) {
    const value = r?.[key];
    if (Array.isArray(value)) return value;
  }
  return [];
}

function itemMainTitle(item: any, fallback: string): string {
  if (typeof item === "string") return safeStr(item, fallback);
  return pickValue(
    item,
    ["name", "nom", "title", "titre", "label", "client", "partner", "service", "company", "organisation", "organization", "domain", "url"],
    fallback
  );
}

function itemDescription(item: any): string {
  if (typeof item === "string") return "Détecté depuis les données web collectées.";
  return pickValue(
    item,
    ["description", "summary", "resume", "excerpt", "details", "text", "value", "content", "contexte"],
    "Élément récupéré depuis les données PostgreSQL exposées par l'API."
  );
}

function itemMeta(item: any): string {
  if (typeof item === "string") return "Source web";
  return pickValue(
    item,
    ["source", "platform", "categorie", "category", "type", "kind", "relation", "confidence"],
    "Source web"
  );
}

function itemUrl(item: any): string {
  if (typeof item === "string") return "";
  return safeStr(item?.url || item?.link || item?.href || item?.website || item?.source_url, "");
}

function WebEvidenceContent({ items, emptyText, badge }: { items: any[]; emptyText: string; badge: string }) {
  if (!items.length) {
    return <div className="cr-empty">{emptyText}</div>;
  }

  return (
    <div className="cr-web-list">
      {items.map((item, i) => {
        const title = itemMainTitle(item, `Élément ${i + 1}`);
        const description = itemDescription(item);
        const meta = itemMeta(item);
        const url = itemUrl(item);

        return (
          <div key={i} className="cr-web-card">
            <div className="cr-web-card-head">
              <span className="cr-badge cr-badge-blue">{badge}</span>
              <span className="cr-web-meta">{cleanVisibleText(meta)}</span>
            </div>
            <h4>{cleanVisibleText(title)}</h4>
            <p>{cleanVisibleText(description)}</p>
            {url && (
              <a className="cr-source-link" href={String(url)} target="_blank" rel="noreferrer">
                Ouvrir la source →
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}


function SignalTypesContent({ items }: { items: any[] }) {
  if (!items.length) {
    return <div className="cr-empty">Aucun type de signal détecté pour cette entreprise.</div>;
  }

  return (
    <div className="cr-web-list">
      {items.map((item, i) => {
        const signalType = typeof item === "string"
          ? item
          : safeStr(item?.signal_type || item?.signalType || item?.type || item?.name || item?.label, `Signal ${i + 1}`);
        const count = typeof item === "object" && item !== null ? Number(item?.count || item?.total || item?.occurrences || 0) : 0;

        return (
          <div key={i} className="cr-web-card">
            <div className="cr-web-card-head">
              <span className="cr-badge cr-badge-blue">Signal</span>
              <span className="cr-web-meta"></span>
            </div>
            <h4>{cleanVisibleText(signalType)}</h4>
            <p>{count > 0 ? `${count} occurrence(s) détectée(s) pour cette entreprise.` : "Signal détecté pour cette entreprise."}</p>
          </div>
        );
      })}
    </div>
  );
}



// ———————————————————————————————————————
// Main Page
// ———————————————————————————————————————

export default function CompanyReport() {
  const navigate = useNavigate();
  const { id: paramId } = useParams<{ id?: string }>();
  const location = useLocation();
  const qName = new URLSearchParams(location.search).get("name") || "";
  const [report, setReport] = React.useState<TCompanyReport | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [pdfExporting, setPdfExporting] = React.useState(false);
  const [modalOpen, setModalOpen] = React.useState<"problems" | "sources" | "members" | "clients" | "partners" | "services" | "signals" | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const load = async () => {
      try {
        let data: TCompanyReport | null = null;
        if (paramId) { try { data = await pipelineService.getCompanyReport(paramId); } catch { data = null; } }
        if (!data && qName) {
          data = await pipelineService.findCompanyByName(qName);
          const id = data?.company_id || data?.id;
          if (id) { try { data = await pipelineService.getCompanyReport(String(id)); } catch { /* keep partial */ } }
        }
        if (!cancelled) { setReport(data); if (!data) setError("Rapport introuvable. Il n'a peut-être pas encore été généré."); }
      } catch (e: any) { if (!cancelled) setError(e?.message || "Impossible de charger le rapport."); }
      finally { if (!cancelled) setLoading(false); }
    };
    load();
  return () => { cancelled = true; };
  }, [paramId, qName]);

  if (loading) return <LoadingSkeleton />;
  if (error || !report) return <ErrorState message={error || "Rapport introuvable."} onBack={() => navigate("/prospects")} onDiscover={() => navigate("/new-discovery")} />;

  const r = normalizeReport(report);
  const score = r._score;
  const labelCfg = getLabelConfig(r.label);
  const scoreColor = getScoreColor(score);
  const diag = (r as any).commercial_diagnosis || {};
  const executive = diag.executive_summary || {};
  const painPoints = Array.isArray(diag.pain_points) ? diag.pain_points : [];

  const salesCall = diag.sales_call || {};
  const sourceArticles = Array.isArray((r as any).source_articles) ? (r as any).source_articles : [];
  const sourceReviews = Array.isArray((r as any).source_reviews) ? (r as any).source_reviews : [];
  const sourceReviewComments = Array.isArray((r as any).source_review_comments) ? (r as any).source_review_comments : [];
  const sourceTechnologies = Array.isArray((r as any).source_technologies) ? (r as any).source_technologies : [];
  const sourceFinancials = Array.isArray((r as any).source_financials) ? (r as any).source_financials : [];
  const sourceMembers = Array.isArray((r as any).source_members) ? (r as any).source_members : Array.isArray((r as any).linkedin_members) ? (r as any).linkedin_members : [];
  const websiteClients = getArrayFromReport(r, ["website_clients", "websiteClients", "source_website_clients", "clients", "detected_clients"]);
  const websitePartners = getArrayFromReport(r, ["website_partners", "websitePartners", "source_website_partners", "partners", "detected_partners"]);
  const websiteServices = getArrayFromReport(r, ["website_services", "websiteServices", "source_website_services", "services_distribues", "distributed_services", "services", "detected_services"]);
  const detectedSignalTypes = getArrayFromReport(r, ["detected_signal_types", "detectedSignalTypes", "signal_types", "signalTypes", "signals_by_type", "signalsByType"]);
  const companyInfo = (r as any).source_company_info && typeof (r as any).source_company_info === "object" ? (r as any).source_company_info : {};
  const companyCountryRaw = r.country || r.country_name || r.country_code || companyInfo.country || companyInfo.country_name || companyInfo.country_code || companyInfo.location || companyInfo.address || "";
  const companyCountryLabel = safeStr(companyCountryRaw, "Pays non disponible");
  const companyCountryFlag = countryFlag(companyCountryRaw);
  const evidenceCount = sourceArticles.length + sourceReviews.length + sourceReviewComments.length + sourceTechnologies.length + sourceFinancials.length;
  const mainService = safeStr(painPoints[0]?.related_service || executive.main_recommended_service || r.recommended_service, "Qualification commerciale");
  const findLinkedinDescriptionDeep = (obj: any): string => {
    const wantedKeys = [
      "linkedin_description",
      "linkedinDescription",
      "linkedin_about",
      "linkedinAbout",
      "description_linkedin",
      "linkedInDescription",
      "company_description",
      "companyDescription",
      "about",
      "overview",
      "description",
      "bio"
    ];

    const seen = new Set<any>();

    const walk = (value: any): string => {
      if (!value || typeof value !== "object" || seen.has(value)) return "";
      seen.add(value);

      for (const key of wantedKeys) {
        const found = value?.[key];
        if (typeof found === "string" && found.trim().length > 20) {
          return found.trim();
        }
      }

      for (const nested of Object.values(value)) {
        const result = walk(nested);
        if (result) return result;
      }

      return "";
    };

    return walk(obj);
  };

  const linkedinDescription = safeStr(
    (r as any).linkedin_description ||
    (r as any).linkedinDescription ||
    (r as any).linkedin_about ||
    (r as any).description_linkedin ||
    (r as any).company_description ||
    (r as any).source_company_info?.linkedin_description ||
    (r as any).source_company_info?.linkedin_about ||
    (r as any).source_company_info?.description_linkedin ||
    (r as any).source_company_info?.company_description ||
    (r as any).source_company_info?.about ||
    (r as any).source_company_info?.overview ||
    (r as any).source_company_info?.description ||
    companyInfo.linkedin_description ||
    companyInfo.linkedin_about ||
    companyInfo.description_linkedin ||
    companyInfo.company_description ||
    companyInfo.about ||
    companyInfo.overview ||
    companyInfo.description ||
    findLinkedinDescriptionDeep((r as any).source_company_info) ||
    findLinkedinDescriptionDeep(companyInfo) ||
    findLinkedinDescriptionDeep(r) ||
    findLinkedinDescriptionDeep(report),
    "Description LinkedIn non disponible dans les donnees scrapees."
  );
  const websiteDisplay = r.website ? String(r.website).replace(/^https?:\/\//, "").split("/")[0] : "";
  const websiteHref = r.website ? (String(r.website).startsWith("http") ? String(r.website) : `https://${r.website}`) : "";
  const dims = [
    { key: "d1", label: "ICP Fit", color: "#5B6CF7", value: r.d1_score, max: 30 },
    { key: "d2", label: "Besoin", color: "#8B5CF6", value: r.d2_score, max: 25 },
    { key: "d3", label: "Capacité", color: "#16A34A", value: r.d3_score, max: 20 },
    { key: "d4", label: "Timing", color: "#D97706", value: r.d4_score, max: 15 },
    { key: "d5", label: "Tech Stack", color: "#0891B2", value: r.d5_score, max: 10 },
  ];
  const insightSummary = safeStr(
    executive.summary,
    labelCfg.value === "HOT"
      ? "Cette entreprise présente un fort potentiel commercial. Le consultant peut préparer une approche rapide et personnalisée."
      : labelCfg.value === "WARM"
        ? "Cette entreprise présente une opportunité commerciale à qualifier. Les signaux doivent être confirmés avant l'approche."
        : "Cette entreprise doit être surveillée ou enrichie avant de devenir prioritaire."
  );
  const insightPoints = [
    `Score ${Math.round(score)}/100 : ${labelCfg.text}.`,
    `Service recommandé : ${mainService}.`,
    painPoints.length
      ? `${painPoints.length} signal(s) à vérifier pendant l'appel.`
      : "Aucun problème public fort confirmé pour le moment.",
  ];

  const handleExportPdf = async () => {
  await exportBackendProspectionPdf();
};

  const countryText = safeStr(r.country || companyInfo.country, "");

  return (
    <div className="cr-page">
      <details className="cr-contact-popover">
        <summary title="Contact entreprise" aria-label="Contact entreprise" aria-label="Contact entreprise"><svg className="cr-contact-svg" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.8-.4 1.2-.3 1.3.4 2.6.6 4 .6.7 0 1.2.5 1.2 1.2v3.6c0 .7-.5 1.2-1.2 1.2C10.3 21.5 2.5 13.7 2.5 3.4c0-.7.5-1.2 1.2-1.2h3.6c.7 0 1.2.5 1.2 1.2 0 1.4.2 2.7.6 4 .1.4 0 .9-.3 1.2l-2.2 2.2z" />
          </svg></summary>
        <div className="cr-contact-popover-box">
          <div className="cr-contact-popover-title">Contact entreprise</div>

          <div className="cr-contact-row">
            <span>Email</span>
            <strong>{safeStr(
              (report as any)?.email ||
              (report as any)?.contact_email ||
              (report as any)?.company_email ||
              (report as any)?.source_company_info?.email ||
              (report as any)?.source_company_info?.contact_email ||
              "",
              "Email non disponible"
            )}</strong>
          </div>

          <div className="cr-contact-row">
            <span>Téléphone</span>
            <strong>{safeStr(
              (report as any)?.phone ||
              (report as any)?.telephone ||
              (report as any)?.contact_phone ||
              (report as any)?.company_phone ||
              (report as any)?.source_company_info?.phone ||
              (report as any)?.source_company_info?.telephone ||
              "",
              "Téléphone non disponible"
            )}</strong>
          </div>
        </div>
      </details>

      <style>{CR_STYLES}</style>

      {/* — TOP BAR — */}
      <header className="cr-topbar">
        <button className="cr-back" onClick={() => navigate("/prospects")}>← Retour prospects</button>
        <div className="cr-topbar-right">
          {r.computed_at && <span className="cr-topbar-date">Généré le {fmtDate(r.computed_at)}</span>}
          <button className="cr-btn cr-btn-outline" onClick={handleExportPdf} disabled={pdfExporting}>
            {pdfExporting ? "Export…" : "↓ PDF"}
          </button>
        </div>
      </header>

      <div className="cr-shell">

        {/* — HERO — */}
        <section className="cr-hero">
          <div className="cr-hero-left">
            <div className="cr-avatar">{initials(r.name)}</div>
            <div className="cr-hero-info">
              <h1 className="cr-hero-name">{r.name}</h1>
              <div className="cr-hero-meta">
                {countryText && (
                  <span className="cr-country-flag" title={companyCountryLabel} aria-label={companyCountryLabel}>{companyCountryFlag}</span>
                )}
                <span className="cr-label-pill" style={{ background: labelCfg.bg, color: labelCfg.color, borderColor: labelCfg.border }}>
                  <span className="cr-label-dot" style={{ background: labelCfg.dot }} />
                  {labelCfg.value}
                </span>
              </div>
              <p className="cr-hero-summary">{insightSummary}</p>
            </div>
          </div>
          <div className="cr-hero-score">
            <ScoreRing score={score} color={scoreColor} />
            <div className="cr-score-info">
              <small>SCORE GLOBAL</small>
              <button
      onClick={handleExportPdf}
                disabled={pdfExporting}
                style={{marginTop:"10px",display:"flex",alignItems:"center",gap:"6px",background:"linear-gradient(135deg,#5B35E8,#7C3AED)",color:"#fff",border:"none",borderRadius:"12px",padding:"9px 18px",fontSize:"12px",fontWeight:700,cursor:"pointer",boxShadow:"0 8px 20px rgba(91,53,232,0.35)",whiteSpace:"nowrap"}}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9 15 12 18 15 15"/></svg>
                {pdfExporting ? "Export..." : "Exporter PDF"}
              </button>
            </div>
          </div>
        </section>

        {/* — SNAPSHOT PILLS — */}
        <section className="cr-snaps">
          <SnapCard label="Secteur" value={safeStr(r.sector || r.industry || companyInfo.sector)} />
          <SnapCard label="Taille" value={safeStr(r.employee_bucket || r.employee_count || companyInfo.employees)} />
          <SnapCard label="Cluster" value={safeStr(r.cluster_label)} />

          <SnapCard label="Service recommandé" value={mainService} />
          {websiteDisplay && <SnapCard label="Site web" value={websiteDisplay} href={websiteHref} />}
          {r.linkedin_url && <SnapCard label="LinkedIn" value="Voir le profil" href={String(r.linkedin_url)} />}
        </section>

        {/* — MAIN GRID: Executive + Score — */}
        


<section className="cr-main-grid">
          <article className="cr-card cr-web-overview-card">
            <p className="cr-eyebrow">Données web récupérées</p>
            <h2></h2>
            <p className="cr-web-overview-intro">
              
            </p>

            <section className="cr-access-grid cr-web-access-grid">
              <AccessCard tone="blue" iconEl={<IconBriefcase />} title="Clients détectés" count={`${websiteClients.length} élément(s)`} onClick={() => setModalOpen("clients")} />
              <AccessCard tone="green" iconEl={<IconHandshake />} title="Partenaires" count={`${websitePartners.length} élément(s)`} onClick={() => setModalOpen("partners")} />
              <AccessCard tone="purple" iconEl={<IconTarget />} title="Services distribués" count={`${websiteServices.length} élément(s)`} onClick={() => setModalOpen("services")} />
              <AccessCard tone="orange" iconEl={<IconTarget />} title="Types de signaux" count={`${detectedSignalTypes.length} type(s)`} onClick={() => setModalOpen("signals")} />
            </section>

            <div className="cr-web-secondary-grid">
              <AccessCard tone="red" iconEl={<IconAlert />} title="Problèmes détectés" count={`${painPoints.length} signal(s)`} onClick={() => setModalOpen("problems")} />
              <AccessCard tone="blue" iconEl={<IconDocument />} title="Sources analysées" count={`${evidenceCount} source(s)`} onClick={() => setModalOpen("sources")} />
              <AccessCard tone="green" iconEl={<IconPeople />} title="Membres & contacts" count={`${sourceMembers.length} profil(s)`} onClick={() => setModalOpen("members")} />
            </div>

            <div className="cr-exec-linkedin cr-web-linkedin-inline">
              <p className="cr-eyebrow">Description LinkedIn</p>
              <h2>Présentation de l'entreprise</h2>
              <p className="cr-linkedin-description">{linkedinDescription}</p>
              {r.linkedin_url && (
                <a className="cr-linkedin-link" href={String(r.linkedin_url)} target="_blank" rel="noreferrer">
                  Voir le profil LinkedIn
                </a>
              )}
            </div>
          </article>

          <aside className="cr-card cr-score-panel">
            <p className="cr-eyebrow">Détail du score</p>
            <div className="cr-dims">
              {dims.map((d) => <DimBar key={d.key} {...d} />)}
            </div>
            <div className="cr-score-tags">
              {r.nb_signals_total != null && <span className="cr-tag">{fmtInt(r.nb_signals_total)} signaux</span>}
              {r.top_signal_type && <span className="cr-tag">{safeStr(r.top_signal_type)}</span>}
              {r.latest_signal_date && <span className="cr-tag">📅 {fmtDate(r.latest_signal_date)}</span>}
            </div>
          </aside>
        </section>

        <article className="cr-card cr-executive cr-executive-vertical">
          <p className="cr-eyebrow">Résumé commercial exécutif</p>
          <h2>Pourquoi cette entreprise est intéressante</h2>
          <p className="cr-exec-summary-text">{cleanVisibleText(executive.summary || insightSummary)}</p>
          <ul className="cr-bullets">
            {insightPoints.map((pt, i) => <li key={i}>{cleanVisibleText(pt)}</li>)}
          </ul>
          {(salesCall.opening_question || painPoints[0]?.question_to_ask) && (
            <div className="cr-opening-question">
              <span className="cr-oq-label">Question d'ouverture recommandée</span>
              <p className="cr-oq-text">{safeStr(salesCall.opening_question || painPoints[0]?.question_to_ask)}</p>
            </div>
          )}
        </article>

        {/* — ACCESS CARDS — */}
        


        

      </div>

      {/* — MODALS — */}
      <Modal open={modalOpen === "problems"} onClose={() => setModalOpen(null)} title={`Problèmes détectés - ${r.name}`} wide>
        {painPoints.length
          ? (
            <div className="cr-problem-list">
              <div className="cr-modal-note">
                <strong>{painPoints.length}</strong> signal(s) à qualifier. Les preuves sont séparées du problème pour éviter toute confusion.
              </div>
              {painPoints.map((p: any, i) => (
                <ProblemItem key={i} problem={p} index={i} sourceArticles={sourceArticles} sourceReviews={sourceReviews} sourceReviewComments={sourceReviewComments} />
              ))}
            </div>
          )
          : <div className="cr-empty">Aucun problème détecté pour cette entreprise.</div>}
      </Modal>

      <Modal open={modalOpen === "sources"} onClose={() => setModalOpen(null)} title={`Sources analysées - ${r.name}`} wide>
        <SourcesContent
      report={r}
            sourceArticles={sourceArticles}
            sourceReviews={sourceReviews}
            sourceReviewComments={sourceReviewComments}
            sourceTechnologies={sourceTechnologies}
            sourceFinancials={sourceFinancials}
          />
      </Modal>

      <Modal open={modalOpen === "members"} onClose={() => setModalOpen(null)} title={`Membres & contacts - ${r.name}`} wide>
        {sourceMembers.length
          ? <div className="cr-members-grid">{sourceMembers.map((m: any, i) => <MemberItem key={i} member={m} />)}</div>
          : <div className="cr-empty">Aucun membre identifié pour cette entreprise.</div>}
      </Modal>

      <Modal open={modalOpen === "clients"} onClose={() => setModalOpen(null)} title={`Clients détectés - ${r.name}`} wide>
        <WebEvidenceContent
          items={websiteClients}
          badge="Client"
          emptyText="Aucun client détecté dans les données web récupérées depuis PostgreSQL."
        />
      </Modal>

      <Modal open={modalOpen === "partners"} onClose={() => setModalOpen(null)} title={`Partenaires - ${r.name}`} wide>
        <WebEvidenceContent
          items={websitePartners}
          badge="Partenaire"
          emptyText="Aucun partenaire détecté dans les données web récupérées depuis PostgreSQL."
        />
      </Modal>

      <Modal open={modalOpen === "services"} onClose={() => setModalOpen(null)} title={`Services distribués - ${r.name}`} wide>
        <WebEvidenceContent
          items={websiteServices}
          badge="Service"
          emptyText="Aucun service distribué détecté dans les données web récupérées depuis PostgreSQL."
        />
      </Modal>

      <Modal open={modalOpen === "signals"} onClose={() => setModalOpen(null)} title={`Types de signaux détectés - ${r.name}`} wide>
        <SignalTypesContent items={detectedSignalTypes} />
      </Modal>
    </div>
  );
}

// ———————————————————————————————————————
// Styles
// ———————————————————————————————————————

const CR_STYLES = `
  *, *::before, *::after { box-sizing: border-box; }

  .cr-page {
    min-height: 100vh;
    background: #F6F7FB;
    color: #111827;
    font-family: 'Inter', 'DM Sans', 'Segoe UI', system-ui, sans-serif;
    font-size: 14px;
    line-height: 1.6;
  }

  /* — TOP BAR — */
  .cr-topbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 24px;
    background: #fff;
    border-bottom: 1px solid #E5E7EB;
    position: sticky;
    top: 0;
    z-index: 100;
  }
  .cr-topbar-right { display: flex; align-items: center; gap: 12px; }
  .cr-topbar-date { color: #94A3B8; font-size: 13px; }
  .cr-back {
    background: none;
    border: 1px solid #E2E8F0;
    border-radius: 999px;
    padding: 8px 16px;
    font-size: 13px;
    font-weight: 600;
    color: #475569;
    cursor: pointer;
    transition: background .15s, border-color .15s;
  }
  .cr-back:hover { background: #F8FAFC; border-color: #C7D2FE; }

  /* — SHELL — */
  .cr-shell {
    max-width: 1380px;
    margin: 0 auto;
    padding: 14px 24px 32px;
    display: grid;
    gap: 12px;
  }

  /* — BUTTONS — */
  .cr-btn {
    border: none;
    border-radius: 10px;
    padding: 9px 16px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: opacity .15s, transform .1s;
  }
  .cr-btn:disabled { opacity: .6; cursor: not-allowed; }
  .cr-btn-primary { background: #5B6CF7; color: #fff; }
  .cr-btn-primary:hover:not(:disabled) { opacity: .9; }
  .cr-btn-outline {
    background: #fff;
    color: #475569;
    border: 1px solid #E2E8F0;
  }
  .cr-btn-outline:hover:not(:disabled) { border-color: #C7D2FE; background: #F8FAFC; }

  /* — LOADING SKELETON — */
  .cr-loading { padding: 32px 28px; display: grid; gap: 12px; max-width: 1380px; margin: 0 auto; }
  .cr-skel { border-radius: 20px; background: linear-gradient(90deg, #EEF2F7, #fff, #EEF2F7); animation: shimmer 1.4s infinite; }
  .cr-skel-hero { height: 140px; }
  .cr-skel-snap { height: 80px; }
  .cr-skel-main { height: 320px; }
  @keyframes shimmer { 0%,100%{opacity:.6} 50%{opacity:1} }

  /* — ERROR STATE — */
  .cr-error-wrap {
    max-width: 500px;
    margin: 100px auto;
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 24px;
    padding: 40px;
    text-align: center;
    box-shadow: 0 24px 60px rgba(15,23,42,.08);
  }
  .cr-error-icon {
    width: 52px; height: 52px;
    border-radius: 999px;
    background: #FEF2F2;
    color: #DC2626;
    display: grid;
    place-items: center;
    font-size: 24px;
    font-weight: 800;
    margin: 0 auto 16px;
  }
  .cr-error-actions { display: flex; gap: 12px; justify-content: center; margin-top: 20px; }

  /* — CARD — */
  .cr-card {
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 18px;
    padding: 20px 26px;
    box-shadow: 0 2px 12px rgba(15,23,42,.04);
  }

  /* — HERO — */
  .cr-hero {
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 18px;
    padding: 20px 26px;
    box-shadow: 0 2px 12px rgba(15,23,42,.04);
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 14px;
  }
  .cr-hero-left { display: flex; align-items: flex-start; gap: 12px; flex: 1; min-width: 0; }
  .cr-avatar {
    width: 60px; height: 60px;
    border-radius: 16px;
    background: linear-gradient(135deg, #6254E8, #21A2FF);
    color: #fff;
    display: grid;
    place-items: center;
    font-size: 22px;
    font-weight: 800;
    flex-shrink: 0;
    box-shadow: 0 8px 20px rgba(98,84,232,.2);
  }
  .cr-hero-info { flex: 1; min-width: 0; }
  .cr-hero-name { margin: 0 0 7px; font-size: 28px; font-weight: 800; letter-spacing: -.03em; line-height: 1.15; }
  .cr-hero-meta { display: flex; align-items: center; gap: 7px; flex-wrap: wrap; margin-bottom: 10px; }
  .cr-meta-pill {
    background: #F1F5F9;
    border: 1px solid #E2E8F0;
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 12px;
    font-weight: 600;
    color: #64748B;
  }
  .cr-label-pill {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border-radius: 999px;
    border: 1px solid;
    padding: 4px 10px;
    font-size: 12px;
    font-weight: 700;
  }
  .cr-label-dot { width: 6px; height: 6px; border-radius: 999px; }
  .cr-hero-summary { margin: 0; color: #475569; font-size: 13px; line-height: 1.6; max-width: 640px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
  .cr-hero-score { display: flex; align-items: center; gap: 12px; flex-shrink: 0; }
  .cr-score-info small { display: block; font-size: 10px; font-weight: 700; letter-spacing: .1em; color: #94A3B8; text-transform: uppercase; margin-bottom: 3px; }
  .cr-score-info strong { display: block; font-size: 14px; font-weight: 700; }

  /* — SNAPS — */
  .cr-snaps {
    display: grid;
    grid-template-columns: repeat(7, minmax(120px, 1fr));
    gap: 8px;
  }
  .cr-snap {
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 12px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .cr-snap-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; color: #94A3B8; }
  .cr-snap-val { font-size: 12px; font-weight: 700; color: #111827; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cr-snap-link { color: #4F46E5 !important; text-decoration: none; }
  .cr-snap-link:hover { text-decoration: underline; }

  /* — MAIN GRID — */
  .cr-main-grid {
    display: grid;
    grid-template-columns: 1fr 320px;
    gap: 12px;
  }

  /* — EXECUTIVE CARD — */
  .cr-eyebrow {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .11em;
    color: #6254E8;
    margin: 0 0 5px;
  }
  .cr-executive h2, .cr-action-card h2 {
    margin: 0 0 12px;
    font-size: 18px;
    font-weight: 800;
    letter-spacing: -.025em;
    color: #111827;
  }
  .cr-bullets {
    margin: 0 0 14px;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 7px;
  }
  .cr-bullets li {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    color: #475569;
    font-size: 13px;
    line-height: 1.5;
  }
  .cr-bullets li::before {
    content: '';
    width: 6px; height: 6px;
    border-radius: 999px;
    background: #6254E8;
    margin-top: 7px;
    flex-shrink: 0;
  }
  .cr-opening-question {
    background: #EEF2FF;
    border-left: 4px solid #5B6CF7;
    border-radius: 10px;
    padding: 11px 14px;
  }
  .cr-oq-label { display: block; font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: .1em; color: #4F46E5; margin-bottom: 4px; }
  .cr-oq-text { margin: 0; font-size: 13px; font-style: italic; color: #374151; line-height: 1.55; }

  /* — SCORE PANEL — */
  .cr-score-panel {}
  .cr-dims { display: grid; gap: 10px; margin: 10px 0 12px; }
  .cr-dim {}
  .cr-dim-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px; }
  .cr-dim-label { font-size: 12px; color: #64748B; font-weight: 600; }
  .cr-dim-val { font-size: 12px; font-weight: 700; }
  .cr-dim-track { height: 6px; border-radius: 999px; background: #F1F5F9; overflow: hidden; }
  .cr-dim-fill { height: 100%; border-radius: 999px; transition: width .4s ease; }
  .cr-score-tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .cr-tag {
    background: #F8FAFC;
    border: 1px solid #E2E8F0;
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 600;
    color: #64748B;
  }

  /* — ACCESS CARDS — */
  .cr-access-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
  .cr-access {
    display: flex;
    align-items: center;
    gap: 14px;
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 14px;
    padding: 14px 18px;
    cursor: pointer;
    text-align: left;
    transition: transform .15s, border-color .15s, box-shadow .15s;
    box-shadow: 0 2px 8px rgba(15,23,42,.03);
  }
  .cr-access:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(15,23,42,.08); }
  .cr-access-red:hover { border-color: #FECACA; }
  .cr-access-blue:hover { border-color: #C7D2FE; }
  .cr-access-green:hover { border-color: #A7F3D0; }
  .cr-access-icon {
    width: 40px; height: 40px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    font-size: 18px;
    flex-shrink: 0;
  }
  .cr-access-icon-red { background: #FEF2F2; color: #DC2626; }
  .cr-access-icon-blue { background: #EEF2FF; color: #4F46E5; }
  .cr-access-icon-green { background: #ECFDF5; color: #059669; }
  .cr-access-text { flex: 1; display: grid; gap: 2px; }
  .cr-access-text strong { font-size: 14px; font-weight: 700; color: #111827; }
  .cr-access-text small { font-size: 12px; color: #94A3B8; font-weight: 500; }
  .cr-access-arrow { color: #CBD5E1; font-size: 15px; font-weight: 700; }


  .cr-access-purple:hover { border-color: #DDD6FE; }
  .cr-access-orange:hover { border-color: #FED7AA; }
  .cr-access-icon-purple { background: #F5F3FF; color: #7C3AED; }
  .cr-access-icon-orange { background: #FFF7ED; color: #D97706; }

  .cr-web-overview-card {
    display: grid;
    gap: 12px;
    align-content: start;
  }
  .cr-web-overview-card h2, .cr-executive-vertical h2 {
    margin: 0;
    font-size: 19px;
    font-weight: 850;
    letter-spacing: -.025em;
    color: #111827;
  }
  .cr-web-overview-intro {
    margin: 0;
    color: #475569;
    font-size: 13px;
    line-height: 1.65;
  }
  .cr-web-access-grid {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .cr-web-secondary-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 10px;
    padding-top: 14px;
    border-top: 1px solid #EEF2F7;
  }
  .cr-web-linkedin-inline {
    margin-top: 2px;
  }
  .cr-executive-vertical {
    display: grid;
    gap: 12px;
  }
  .cr-exec-summary-text {
    margin: 0;
    color: #334155;
    font-size: 14px;
    line-height: 1.8;
    max-width: 980px;
  }
  .cr-web-list { display: grid; gap: 12px; }
  .cr-web-card {
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 16px;
    padding: 16px 18px;
    box-shadow: 0 2px 10px rgba(15,23,42,.035);
  }
  .cr-web-card-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
  }
  .cr-web-meta {
    color: #94A3B8;
    font-size: 12px;
    font-weight: 700;
  }
  .cr-web-card h4 {
    margin: 0 0 8px;
    font-size: 15px;
    font-weight: 800;
    color: #111827;
  }
  .cr-web-card p {
    margin: 0;
    color: #475569;
    font-size: 13px;
    line-height: 1.65;
  }

  /* — ACTION CARD — */
  .cr-action-card {}
  .cr-action-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 12px;
  }
  .cr-action-col { display: grid; gap: 8px; align-content: start; }
  .cr-action-col-head {
    font-size: 10px;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: .09em;
    padding: 6px 12px;
    border-radius: 7px;
    margin-bottom: 2px;
  }
  .cr-action-col-head-violet { background: #EEF2FF; color: #4F46E5; }
  .cr-action-col-head-orange { background: #FFF7ED; color: #D97706; }
  .cr-action-col-head-blue { background: #F0F9FF; color: #0369A1; }
  .cr-action-item {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 8px 10px;
    background: #FAFBFF;
    border: 1px solid #F1F5F9;
    border-radius: 9px;
  }
  .cr-action-item strong { display: block; font-size: 12px; color: #111827; line-height: 1.4; }
  .cr-action-item p { margin: 3px 0 0; font-size: 11px; color: #6B7280; line-height: 1.45; }
  .cr-check { color: #5B6CF7; font-size: 13px; flex-shrink: 0; margin-top: 1px; }
  .cr-dot { font-size: 16px; font-weight: 800; flex-shrink: 0; line-height: 1.2; }
  .cr-dot-orange { color: #D97706; }
  .cr-dot-blue { color: #0369A1; }
  .cr-question-text { margin: 0; font-size: 12px; color: #374151; line-height: 1.5; font-style: italic; }

  /* — MODAL — */
  .cr-overlay {
    position: fixed;
    inset: 0;
    background: rgba(15,23,42,.55);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 24px;
    backdrop-filter: blur(4px);
  }
  .cr-modal {
    background: #fff;
    border-radius: 24px;
    width: min(720px, calc(100vw - 40px));
    max-height: 88vh;
    display: flex;
    flex-direction: column;
    box-shadow: 0 32px 80px rgba(15,23,42,.22);
    overflow: hidden;
  }
  .cr-modal-wide { width: min(960px, calc(100vw - 40px)); }
  .cr-modal-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 22px 28px;
    border-bottom: 1px solid #EEF2F7;
  }
  .cr-modal-head h2 { margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -.025em; }
  .cr-modal-close {
    width: 38px; height: 38px;
    border: none;
    background: #F1F5F9;
    border-radius: 10px;
    color: #64748B;
    font-size: 16px;
    cursor: pointer;
    display: grid;
    place-items: center;
    transition: background .15s;
  }
  .cr-modal-close:hover { background: #E2E8F0; }
  .cr-modal-body { padding: 24px 28px; overflow-y: auto; background: #FAFBFF; }
  .cr-modal-note {
    background: #EEF2FF;
    border: 1px solid #C7D2FE;
    color: #3730A3;
    border-radius: 12px;
    padding: 12px 16px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.6;
    margin-bottom: 18px;
  }

  /* — BADGES — */
  .cr-badge {
    display: inline-block;
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: .06em;
  }
  .cr-badge-blue { background: #EEF2FF; color: #4F46E5; }
  .cr-badge-green { background: #ECFDF5; color: #047857; }
  .cr-badge-gray { background: #F1F5F9; color: #64748B; }

  /* — LINK — */
  .cr-link { display: inline-block; margin-top: 8px; color: #4F46E5; font-weight: 700; font-size: 13px; text-decoration: none; }
  .cr-link:hover { text-decoration: underline; }

  /* — EMPTY — */
  .cr-empty {
    background: #FFF7ED;
    color: #9A3412;
    border: 1px solid #FED7AA;
    border-radius: 14px;
    padding: 16px 20px;
    font-weight: 600;
    font-size: 13px;
  }

  /* — PROBLEMS MODAL — */
  .cr-problem-list { display: grid; gap: 14px; }
  .cr-problem {
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 2px 12px rgba(15,23,42,.04);
  }
  .cr-problem-head {
    width: 100%;
    border: none;
    background: #fff;
    padding: 16px 20px;
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    text-align: left;
    transition: background .12s;
  }
  .cr-problem-head:hover { background: #FAFBFF; }
  .cr-problem-num {
    width: 32px; height: 32px;
    border-radius: 10px;
    background: #EEF2FF;
    color: #4F46E5;
    display: grid;
    place-items: center;
    font-size: 13px;
    font-weight: 800;
    flex-shrink: 0;
  }
  .cr-problem-title { flex: 1; font-size: 15px; font-weight: 700; color: #111827; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cr-signal-badge {
    background: #DC2626;
    color: #fff;
    border-radius: 999px;
    padding: 4px 10px;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: .07em;
    flex-shrink: 0;
  }
  .cr-problem-chevron { color: #94A3B8; font-size: 11px; flex-shrink: 0; }
  .cr-problem-body {
    border-top: 1px solid #EEF2F7;
    padding: 18px 20px 22px;
    display: grid;
    gap: 14px;
    background: linear-gradient(180deg, #fff, #FAFBFF);
  }
  .cr-pb-alert {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    background: linear-gradient(135deg, #FEF2F2, #fff);
    border: 1px solid #FECACA;
    border-left: 5px solid #DC2626;
    border-radius: 14px;
    padding: 14px 16px;
  }
  .cr-pb-alert-icon {
    width: 36px; height: 36px;
    border-radius: 999px;
    background: #DC2626;
    color: #fff;
    display: grid;
    place-items: center;
    font-size: 18px;
    font-weight: 800;
    flex-shrink: 0;
  }
  .cr-pb-section-label { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .09em; color: #6254E8; margin: 0 0 6px; }
  .cr-pb-alert .cr-pb-section-label { color: #DC2626; }
  .cr-pb-text { margin: 0; color: #374151; font-size: 13px; line-height: 1.65; }
  .cr-pb-italic { font-style: italic; }
  .cr-pb-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .cr-pb-card { border-radius: 14px; padding: 14px 16px; border: 1px solid #E5E7EB; }
  .cr-pb-orange { background: #FFF7ED; border-left: 4px solid #F97316; }
  .cr-pb-purple { background: linear-gradient(135deg, #F5F3FF, #fff); border-left: 4px solid #7C3AED; }
  .cr-pb-service {
    background: linear-gradient(135deg, #ECFDF5, #fff);
    border: 1px solid #BBF7D0;
    border-left: 4px solid #16A34A;
    border-radius: 14px;
    padding: 14px 16px;
  }
  .cr-pb-service strong { display: block; font-size: 16px; color: #166534; margin-top: 4px; }
  .cr-pb-proof-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 14px;
    padding: 14px 16px;
    flex-wrap: wrap;
  }
  .cr-proof-btn {
    background: #5B6CF7;
    color: #fff;
    border: none;
    border-radius: 999px;
    padding: 10px 18px;
    font-size: 13px;
    font-weight: 700;
    cursor: pointer;
    transition: opacity .15s;
    white-space: nowrap;
    box-shadow: 0 8px 20px rgba(91,108,247,.22);
  }
  .cr-proof-btn:hover { opacity: .88; }
  .cr-pb-question {
    background: #EEF2FF;
    border-left: 4px solid #5B6CF7;
    border-radius: 14px;
    padding: 14px 16px;
  }

  /* — PROOF MODAL — */
  .cr-proof-list { display: grid; gap: 14px; }
  .cr-proof-note {
    background: #EEF2FF;
    border: 1px solid #C7D2FE;
    color: #3730A3;
    border-radius: 12px;
    padding: 12px 16px;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.6;
    margin-bottom: 4px;
  }
  .cr-proof-card {
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 14px;
    padding: 16px 18px;
  }
  .cr-proof-card-head { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
  .cr-proof-card-title { margin: 0 0 8px; font-size: 15px; font-weight: 700; color: #111827; }
  .cr-proof-card-text { margin: 0; color: #475569; font-size: 13px; line-height: 1.65; }

  /* — SOURCES MODAL — */
  .cr-tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 18px; }
  .cr-tab {
    border: 1px solid #E2E8F0;
    background: #fff;
    color: #64748B;
    border-radius: 999px;
    padding: 8px 15px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background .12s, border-color .12s;
  }
  .cr-tab-active { background: #5B6CF7 !important; color: #fff !important; border-color: #5B6CF7 !important; }
  .cr-source-list { display: grid; gap: 12px; }
  .cr-source-card { background: #fff; border: 1px solid #E5E7EB; border-radius: 14px; padding: 16px 18px; }
  .cr-source-card-head { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
  .cr-source-title { margin: 0 0 7px; font-size: 15px; font-weight: 700; color: #111827; }
  .cr-source-text { margin: 0; color: #475569; font-size: 13px; line-height: 1.65; }
  .cr-tech-wrap { display: flex; gap: 8px; flex-wrap: wrap; }
  .cr-tech-tag {
    background: #ECFEFF;
    color: #0E7490;
    border: 1px solid #A5F3FC;
    border-radius: 999px;
    padding: 7px 14px;
    font-size: 13px;
    font-weight: 600;
  }

  /* — MEMBERS MODAL — */
  .cr-members-grid { display: grid; gap: 12px; }
  .cr-member {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    background: #fff;
    border: 1px solid #E5E7EB;
    border-radius: 14px;
    padding: 16px 18px;
  }
  .cr-member-avatar {
    width: 46px; height: 46px;
    border-radius: 14px;
    background: linear-gradient(135deg, #5B6CF7, #8B5CF6);
    color: #fff;
    display: grid;
    place-items: center;
    font-size: 16px;
    font-weight: 800;
    flex-shrink: 0;
  }
  .cr-member-info strong { display: block; font-size: 15px; font-weight: 700; color: #111827; }
  .cr-member-info p { margin: 3px 0 0; color: #6B7280; font-size: 13px; }
  .cr-member-info small { display: block; margin-top: 2px; color: #94A3B8; font-size: 12px; }

  /* — RESPONSIVE — */
  @media (max-width: 1200px) {
    .cr-snaps { grid-template-columns: repeat(4, 1fr); }
    .cr-main-grid { grid-template-columns: 1fr 280px; }
  }
  @media (max-width: 1024px) {
    .cr-main-grid { grid-template-columns: 1fr; }
    .cr-snaps { grid-template-columns: repeat(3, 1fr); }
    .cr-action-grid { grid-template-columns: 1fr; }
    .cr-hero { flex-direction: column; }
  }
  @media (max-width: 768px) {
    .cr-shell { padding: 10px 12px 24px; }
    .cr-topbar { padding: 10px 12px; }
    .cr-hero-name { font-size: 22px; }
    .cr-snaps { grid-template-columns: repeat(2, 1fr); }
    .cr-access-grid { grid-template-columns: 1fr; }
    .cr-pb-two { grid-template-columns: 1fr; }
    .cr-modal-body { padding: 14px; }
    .cr-modal-head { padding: 14px; }
    .cr-card { padding: 16px; }
    .cr-web-access-grid, .cr-web-secondary-grid { grid-template-columns: 1fr; }
  }

  /* - CLEAN REPORT TOP AREA - */
  .cr-report-header,
  .cr-report-top,
  .cr-report-toolbar,
  .cr-toolbar,
  .cr-topbar,
  .cr-page-top,
  .cr-page-header,
  .cr-header-actions {
    display: none !important;
  }

  .cr-page {
    padding-top: 12px !important;
  }

  .cr-container,
  .cr-wrap,
  .cr-content,
  .cr-shell {
    padding-top: 0 !important;
    margin-top: 0 !important;
  }

  .cr-hero {
    margin-top: 0 !important;
  }
  /* - WIDER HERO + SNAPSHOT CARDS - */
  .cr-hero {
    align-items: stretch !important;
    gap: 28px !important;
  }

  .cr-hero-main,
  .cr-hero-left,
  .cr-hero-content {
    flex: 1 1 auto !important;
    min-width: 0 !important;
  }

  .cr-hero-summary {
    max-width: 920px !important;
    -webkit-line-clamp: 4 !important;
    font-size: 14px !important;
    line-height: 1.7 !important;
  }

  .cr-snaps {
    grid-template-columns: repeat(6, minmax(190px, 1fr)) !important;
    gap: 10px !important;
  }

  .cr-snap {
    min-height: 78px !important;
    padding: 15px 18px !important;
  }

  .cr-snap label,
  .cr-snap small,
  .cr-snap-title {
    white-space: normal !important;
    line-height: 1.35 !important;
  }

  .cr-snap strong,
  .cr-snap-value,
  .cr-snap a {
    white-space: normal !important;
    overflow: visible !important;
    text-overflow: unset !important;
    line-height: 1.35 !important;
    word-break: break-word !important;
  }

  @media (max-width: 1400px) {
    .cr-snaps {
      grid-template-columns: repeat(3, minmax(220px, 1fr)) !important;
    }
  }

  @media (max-width: 900px) {
    .cr-snaps {
      grid-template-columns: repeat(2, minmax(180px, 1fr)) !important;
    }
  }
  /* - COUNTRY FLAG BADGE - */
  .cr-country-flag {
    width: 42px !important;
    height: 34px !important;
    display: inline-grid !important;
    place-items: center !important;
    border-radius: 999px !important;
    background: #F8FAFC !important;
    border: 1px solid #E2E8F0 !important;
    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.06) !important;
    font-size: 21px !important;
    line-height: 1 !important;
    overflow: hidden !important;
    flex-shrink: 0 !important;
  }
  /* - LINKEDIN EXECUTIVE SPLIT - */
  .cr-main-grid {
    grid-template-columns: minmax(0, 2.25fr) minmax(300px, .75fr) !important;
  }

  .cr-executive-split {
    display: grid !important;
    grid-template-columns: minmax(0, 1.08fr) 1px minmax(320px, .92fr) !important;
    gap: 14px !important;
    align-items: stretch !important;
  }

  .cr-exec-col {
    min-width: 0 !important;
  }

  .cr-exec-main {
    padding-right: 2px !important;
  }

  .cr-exec-divider {
    width: 1px !important;
    min-height: 100% !important;
    background: linear-gradient(180deg, transparent, #E2E8F0, transparent) !important;
  }

  .cr-exec-linkedin {
    background: linear-gradient(135deg, #F8FAFF 0%, #FFFFFF 100%) !important;
    border: 1px solid #E6E9FF !important;
    border-radius: 18px !important;
    padding: 18px 20px !important;
    box-shadow: inset 0 1px 0 rgba(255,255,255,.75) !important;
  }

  .cr-exec-linkedin h2 {
    font-size: 18px !important;
    margin-bottom: 10px !important;
  }

  .cr-linkedin-description {
    margin: 0 !important;
    color: #334155 !important;
    font-size: 13.5px !important;
    line-height: 1.75 !important;
    max-height: 170px !important;
    overflow: auto !important;
    padding-right: 4px !important;
  }

  .cr-linkedin-link {
    display: inline-flex !important;
    align-items: center !important;
    margin-top: 14px !important;
    padding: 9px 13px !important;
    border-radius: 999px !important;
    background: #EEF2FF !important;
    color: #4F46E5 !important;
    font-size: 12px !important;
    font-weight: 800 !important;
    text-decoration: none !important;
    border: 1px solid #C7D2FE !important;
  }

  .cr-linkedin-link:hover {
    background: #E0E7FF !important;
  }

  @media (max-width: 1250px) {
    .cr-main-grid {
      grid-template-columns: 1fr !important;
    }

    .cr-executive-split {
      grid-template-columns: 1fr !important;
    }

    .cr-exec-divider {
      width: 100% !important;
      height: 1px !important;
      min-height: 1px !important;
      background: linear-gradient(90deg, transparent, #E2E8F0, transparent) !important;
    }
  }`;
















