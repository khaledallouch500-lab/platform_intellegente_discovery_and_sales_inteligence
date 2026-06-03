// @ts-nocheck
/**
 * CompanyProfile.tsx — Fiche rapide consultant
 * Route: /company?q=NomEntreprise
 * Objectif : en 10 secondes le consultant sait si la boite vaut le coup.
 */

import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { pipelineService } from "../services/pipeline.service";

function useQuery() {
  const { search } = useLocation();
  return React.useMemo(() => new URLSearchParams(search), [search]);
}

function scoreGrade(s) {
  if (s >= 85) return { label: "Tres chaud", color: "#10B981", bg: "#ECFDF5", ring: "#10B981" };
  if (s >= 70) return { label: "Chaud",      color: "#F59E0B", bg: "#FFFBEB", ring: "#F59E0B" };
  if (s >= 55) return { label: "Tiede",      color: "#6366F1", bg: "#EEF2FF", ring: "#6366F1" };
  return             { label: "A qualifier", color: "#94A3B8", bg: "#F8FAFC", ring: "#94A3B8" };
}

function fmtScore(r) {
  if (typeof r.final_score === "number") return Math.round(r.final_score);
  if (typeof r.raw_score   === "number") return Math.round(r.raw_score);
  return null;
}

function companyName(r) { return r.name || r.company_name || "—"; }

function initials(name) {
  return name.split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";
}

function ScoreRing({ score, grade }) {
  const r = 42, circ = 2 * Math.PI * r;
  const filled = (score / 100) * circ;
  return (
    <div style={{ position: "relative", width: 108, height: 108, flexShrink: 0 }}>
      <svg width="108" height="108" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="54" cy="54" r={r} fill="none" stroke="#F1F5F9" strokeWidth="9" />
        <circle cx="54" cy="54" r={r} fill="none" stroke={grade.ring} strokeWidth="9"
          strokeDasharray={`${filled} ${circ}`} strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.8s ease" }} />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 26, fontWeight: 950, lineHeight: 1, color: grade.color, letterSpacing: "-0.04em" }}>{score}</span>
        <span style={{ fontSize: 9, fontWeight: 900, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em" }}>/100</span>
      </div>
    </div>
  );
}

function DimBar({ label, val, color }) {
  return (
    <div style={{ flex: "1 1 45%", minWidth: 120 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
        <span style={{ fontSize: 10, fontWeight: 800, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.07em" }}>{label}</span>
        <span style={{ fontSize: 11, fontWeight: 900, color }}>{val}</span>
      </div>
      <div style={{ height: 5, background: "#F1F5F9", borderRadius: 99, overflow: "hidden" }}>
        <div style={{ height: "100%", borderRadius: 99, width: `${val}%`, background: color, transition: "width 0.7s ease" }} />
      </div>
    </div>
  );
}

function InfoRow({ label, value }) {
  if (!value) return null;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, padding: "8px 0", borderBottom: "1px solid #F1F5F9" }}>
      <span style={{ fontSize: 12, color: "#94A3B8", fontWeight: 700, flexShrink: 0 }}>{label}</span>
      <span style={{ fontSize: 12, fontWeight: 800, color: "#0F172A", textAlign: "right", wordBreak: "break-word" }}>{value}</span>
    </div>
  );
}

export default function CompanyProfile() {
  const q = useQuery();
  const query = q.get("q") || "";
  const navigate = useNavigate();

  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    if (!query) return;
    let cancelled = false;
    setLoading(true); setError(null); setData(null);
    pipelineService.findCompanyByName(query)
      .then(r => { if (!cancelled) setData(r); })
      .catch(() => { if (!cancelled) setError("Impossible de charger les donnees."); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [query]);

  if (loading) return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: 320, gap: 16 }}>
      <style>{`@keyframes cp-spin { to { transform: rotate(360deg); } }`}</style>
      <div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid #EEF2FF", borderTopColor: "#6254E8", animation: "cp-spin 0.7s linear infinite" }} />
      <span style={{ color: "#94A3B8", fontSize: 13, fontWeight: 700 }}>Chargement de la fiche...</span>
    </div>
  );

  if (!loading && !data && query) return (
    <div style={{ maxWidth: 480, margin: "80px auto", textAlign: "center", padding: "0 16px" }}>
      <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
      <p style={{ fontSize: 18, fontWeight: 900, color: "#0F172A", margin: "0 0 8px" }}>Aucun resultat pour "{query}"</p>
      <p style={{ fontSize: 14, color: "#64748B", margin: "0 0 24px" }}>Lance une discovery mission pour analyser cette entreprise.</p>
      <button onClick={() => navigate("/discovery")} style={{ background: "linear-gradient(135deg,#5B21B6,#7C3AED)", color: "#fff", border: "none", borderRadius: 12, padding: "12px 24px", fontWeight: 900, fontSize: 14, cursor: "pointer" }}>
        Nouvelle mission →
      </button>
    </div>
  );

  if (!query) return (
    <div style={{ maxWidth: 480, margin: "80px auto", textAlign: "center", padding: "0 16px" }}>
      <p style={{ fontSize: 18, fontWeight: 900, color: "#0F172A", margin: "0 0 8px" }}>Recherchez une entreprise</p>
      <p style={{ fontSize: 14, color: "#64748B" }}>Utilisez la barre de recherche en haut pour trouver une fiche.</p>
    </div>
  );

  if (error) return (
    <div style={{ maxWidth: 480, margin: "80px auto", textAlign: "center" }}>
      <p style={{ color: "#DC2626", fontWeight: 700 }}>{error}</p>
    </div>
  );

  if (!data) return null;

  const score = fmtScore(data);
  const grade = score !== null ? scoreGrade(score) : null;
  const name  = companyName(data);
  const reportId = data.company_id || data.id;
  const reportPath = reportId
    ? `/company/${reportId}/report`
    : `/company/report?name=${encodeURIComponent(name)}`;

  const dims = [
    data.d1_score != null && { label: "Donnees",   val: Math.round(data.d1_score), color: "#6254E8" },
    data.d2_score != null && { label: "Signaux",   val: Math.round(data.d2_score), color: "#0891B2" },
    data.d3_score != null && { label: "Reputation",val: Math.round(data.d3_score), color: "#10B981" },
    data.d4_score != null && { label: "Contexte",  val: Math.round(data.d4_score), color: "#F59E0B" },
    data.d5_score != null && { label: "Fit",       val: Math.round(data.d5_score), color: "#EC4899" },
  ].filter(Boolean);

  const keywords = Array.isArray(data.top_keywords)     ? data.top_keywords.slice(0, 6)     : [];
  const techs    = Array.isArray(data.top_technologies) ? data.top_technologies.slice(0, 6) : [];
  const summary  = data.executive_summary || data.ai_summary || data.summary || null;

  return (
    <div style={{ maxWidth: 860, margin: "0 auto", padding: "0 0 48px", animation: "cp-fadeUp 0.3s ease both" }}>
      <style>{`
        @keyframes cp-fadeUp { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes cp-spin   { to{transform:rotate(360deg)} }
        .cp-btn { cursor:pointer; border:none; font-family:inherit; transition:all 0.15s; }
        .cp-btn:hover { transform:translateY(-2px); }
      `}</style>

      {/* HERO */}
      <div style={{
        background: "linear-gradient(135deg,#FFFFFF 0%,#F8FAFC 60%,#F5F0FF 100%)",
        border: "1px solid rgba(109,40,217,0.12)", borderRadius: 24,
        padding: "28px 32px", boxShadow: "0 20px 56px rgba(109,40,217,0.10)",
        marginBottom: 16, display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap",
      }}>
        {/* Avatar */}
        <div style={{
          width: 68, height: 68, borderRadius: 20, flexShrink: 0,
          background: "linear-gradient(135deg,#5B21B6,#7C3AED)",
          display: "flex", alignItems: "center", justifyContent: "center",
          color: "#fff", fontSize: 22, fontWeight: 950,
          boxShadow: "0 14px 36px rgba(109,40,217,0.26)",
        }}>{initials(name)}</div>

        {/* Identity block */}
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
            <h1 style={{ margin: 0, fontSize: 26, fontWeight: 950, color: "#0F172A", letterSpacing: "-0.035em" }}>{name}</h1>
            {grade && (
              <span style={{ background: grade.bg, color: grade.color, border: `1px solid ${grade.color}33`, borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 900, letterSpacing: "0.04em" }}>
                {grade.label}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
            {[data.industry || data.sector, data.country, data.employee_bucket].filter(Boolean).map((v, i) => (
              <span key={i} style={{ background: "#F1F5F9", color: "#475569", borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 700 }}>{v}</span>
            ))}
            {data.website && (
              <a href={data.website} target="_blank" rel="noopener noreferrer" style={{ background: "#EEF2FF", color: "#5B21B6", border: "1px solid rgba(109,40,217,0.14)", borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 800, textDecoration: "none" }}>
                🌐 Site web
              </a>
            )}
            {data.linkedin_url && (
              <a href={data.linkedin_url} target="_blank" rel="noopener noreferrer" style={{ background: "#EAF4FF", color: "#0A66C2", border: "1px solid rgba(10,102,194,0.18)", borderRadius: 999, padding: "3px 10px", fontSize: 11, fontWeight: 800, textDecoration: "none" }}>
                in LinkedIn
              </a>
            )}
          </div>
          {summary && (
            <p style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: "#475569", fontWeight: 600, maxWidth: 520 }}>
              {String(summary).slice(0, 300)}{String(summary).length > 300 ? "…" : ""}
            </p>
          )}
        </div>

        {/* Score ring */}
        {score !== null && grade && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, flexShrink: 0 }}>
            <ScoreRing score={score} grade={grade} />
            <span style={{ fontSize: 11, fontWeight: 800, color: "#64748B" }}>Score AI</span>
            {data.recommended_service && (
              <span style={{ background: "#EEF2FF", color: "#5B21B6", border: "1px solid rgba(109,40,217,0.16)", borderRadius: 10, padding: "5px 10px", fontSize: 11, fontWeight: 900, textAlign: "center", maxWidth: 130, lineHeight: 1.3 }}>
                {data.recommended_service}
              </span>
            )}
          </div>
        )}
      </div>

      {/* GRILLE : dims + fiche */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        {dims.length > 0 && (
          <div style={{ background: "#fff", borderRadius: 18, border: "1px solid rgba(109,40,217,0.09)", boxShadow: "0 8px 24px rgba(109,40,217,0.05)", padding: "20px 22px" }}>
            <p style={{ margin: "0 0 16px", fontSize: 11, fontWeight: 900, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.09em" }}>Decomposition du score</p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
              {dims.map(d => <DimBar key={d.label} {...d} />)}
            </div>
          </div>
        )}
        <div style={{ background: "#fff", borderRadius: 18, border: "1px solid rgba(109,40,217,0.09)", boxShadow: "0 8px 24px rgba(109,40,217,0.05)", padding: "20px 22px" }}>
          <p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 900, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.09em" }}>Fiche entreprise</p>
          <InfoRow label="Secteur"          value={data.industry || data.sector} />
          <InfoRow label="Pays"             value={data.country} />
          <InfoRow label="Region"           value={data.region || data.city} />
          <InfoRow label="Taille"           value={data.employee_bucket} />
          <InfoRow label="Annee creation"   value={data.founded_year} />
          <InfoRow label="Signaux detectes" value={data.nb_signals_total ? `${data.nb_signals_total} signaux` : null} />
          <InfoRow label="Dernier signal"   value={data.latest_signal_date ? new Date(data.latest_signal_date).toLocaleDateString("fr-FR") : null} />
          <InfoRow label="Priorite"         value={data.priority_rank ? `#${data.priority_rank}` : null} />
        </div>
      </div>

      {/* KEYWORDS + TECHS */}
      {(keywords.length > 0 || techs.length > 0) && (
        <div style={{ background: "#fff", borderRadius: 18, border: "1px solid rgba(109,40,217,0.09)", boxShadow: "0 8px 24px rgba(109,40,217,0.05)", padding: "20px 22px", marginBottom: 16, display: "flex", gap: 32, flexWrap: "wrap" }}>
          {keywords.length > 0 && (
            <div>
              <p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 900, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.09em" }}>Mots-cles detectes</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {keywords.map(k => <span key={k} style={{ background: "#F5F3FF", color: "#5B21B6", border: "1px solid rgba(109,40,217,0.14)", borderRadius: 999, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>{k}</span>)}
              </div>
            </div>
          )}
          {techs.length > 0 && (
            <div>
              <p style={{ margin: "0 0 10px", fontSize: 11, fontWeight: 900, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.09em" }}>Stack technique</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {techs.map(t => <span key={t} style={{ background: "#F0FDF4", color: "#16A34A", border: "1px solid rgba(22,163,74,0.16)", borderRadius: 999, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>{t}</span>)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* CTA */}
      <div style={{
        background: "linear-gradient(135deg,#2D0B6B 0%,#4C1D95 50%,#5B21B6 100%)",
        borderRadius: 20, padding: "24px 28px",
        display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16,
        boxShadow: "0 18px 48px rgba(76,29,149,0.28)",
      }}>
        <div>
          <p style={{ margin: 0, fontSize: 16, fontWeight: 950, color: "#fff", letterSpacing: "-0.02em" }}>Rapport d'intelligence complet</p>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "rgba(255,255,255,0.70)", fontWeight: 600 }}>Opportunites, problemes, decideurs, sources analysees</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <button className="cp-btn" onClick={() => navigate(reportPath)} style={{ background: "#fff", color: "#4C1D95", borderRadius: 12, padding: "12px 22px", fontSize: 13, fontWeight: 950 }}>
            Ouvrir le rapport →
          </button>
          <button className="cp-btn" onClick={() => navigate("/discovery")} style={{ background: "rgba(255,255,255,0.12)", color: "#fff", border: "1px solid rgba(255,255,255,0.22)", borderRadius: 12, padding: "12px 22px", fontSize: 13, fontWeight: 800 }}>
            + Nouvelle mission
          </button>
        </div>
      </div>
    </div>
  );
}