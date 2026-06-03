import React, { useMemo, useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import type { ScoringDimension, ScoringRule } from "../../types/Scoring";
import { PRIMARY, formatNum, safeParamDisplay } from "./scoring-ui";

const DIM_COLORS = ["#6254E8", "#8B5CF6", "#EC4899", "#F59E0B", "#10B981"];

const DIM_LABELS: Record<string, string> = {
  d1: "Company Fit / ICP Fit",
  d2: "Business Need / Pain Detection",
  d3: "Financial Capacity",
  d4: "Timing / Buying Signals",
  d5: "Technology & Digital Maturity",
};

type RulesTab =
  | "configured"
  | "library"
  | "sources"
  | "services"
  | "confidence";

type LibraryCriterion = {
  key: string;
  title: string;
  dimension: "d1" | "d2" | "d3" | "d4" | "d5";
  source: string[];
  fields: string[];
  objective: string;
  examples?: string[];
  serviceHints?: string[];
};

type SourceMapItem = {
  source: string;
  role: string;
  entities: string[];
  fields: string[];
  scoringUse: string;
};

type ServiceRuleItem = {
  service: string;
  trigger: string;
  dimensions: string[];
  sources: string[];
  example: string;
};

type QualityRuleItem = {
  key: string;
  title: string;
  type: "confidence" | "penalty";
  sources: string[];
  fields: string[];
  purpose: string;
};

const CRITERIA_LIBRARY: LibraryCriterion[] = [
  {
    key: "geo_target_market",
    title: "Target market / geographic fit",
    dimension: "d1",
    source: ["Website", "LinkedIn", "Pappers", "Yahoo Finance"],
    fields: ["country", "region", "city", "address", "company_ref"],
    objective: "Favoriser les entreprises présentes dans les marchés commerciaux prioritaires.",
    examples: ["France", "Germany", "UK", "Belgium", "Netherlands", "Switzerland"],
  },
  {
    key: "sector_industry_fit",
    title: "Sector / industry fit",
    dimension: "d1",
    source: ["LinkedIn", "Yahoo Finance", "Website"],
    fields: ["sector", "industry", "specialites_raw", "services_raw", "description"],
    objective: "Favoriser les secteurs qui correspondent le mieux aux offres Confoline.",
    examples: ["SaaS", "Software", "Finance", "Retail", "E-commerce", "Industry", "Telecom"],
  },
  {
    key: "company_size_bucket",
    title: "Company size bucket",
    dimension: "d1",
    source: ["LinkedIn", "Yahoo Finance"],
    fields: ["taille_raw", "taille_min", "taille_max", "fullTimeEmployees", "employee_bucket"],
    objective: "Adapter le score selon la taille : PME, mid-market ou enterprise.",
    examples: ["50-500", "501-5000", ">5000"],
  },
  {
    key: "legal_identity_quality",
    title: "Legal identity quality",
    dimension: "d1",
    source: ["Pappers"],
    fields: ["siren", "siret", "vat_number", "legal_form", "capital_raw"],
    objective: "Augmenter la confiance si l'identité légale est claire et résolue.",
    examples: ["SIREN present", "legal form present", "capital available"],
  },
  {
    key: "website_contact_completeness",
    title: "Website & contact completeness",
    dimension: "d1",
    source: ["Website scraper"],
    fields: ["website_url", "email", "phone", "address", "linkedin_url"],
    objective: "Évaluer la complétude du profil entreprise et sa facilité de contact.",
  },
  {
    key: "ecosystem_presence",
    title: "Commercial ecosystem presence",
    dimension: "d1",
    source: ["Website scraper"],
    fields: ["services", "clients", "partners"],
    objective: "Détecter maturité commerciale, références, partenaires et clients importants.",
  },

  {
    key: "reviews_pain_signals",
    title: "Reviews pain signals",
    dimension: "d2",
    source: ["Trustpilot Reviews", "NLP Reviews"],
    fields: ["global_note", "total_reviews", "comment_note", "comment_content", "summary_ia"],
    objective: "Détecter les problèmes clients : support, satisfaction, qualité, performance.",
    serviceHints: ["IT Service Management", "Observability", "Support improvement"],
  },
  {
    key: "negative_reviews",
    title: "Negative reviews intensity",
    dimension: "d2",
    source: ["Trustpilot Reviews"],
    fields: ["pct_1star", "pct_2stars", "has_negative_signals", "negative_themes"],
    objective: "Identifier les défaillances récurrentes et les opportunités commerciales.",
    examples: ["global_note < 3.5", "1-star + 2-star > 30%"],
  },
  {
    key: "support_monitoring_need",
    title: "Support / monitoring need",
    dimension: "d2",
    source: ["Reviews", "Website", "News"],
    fields: ["negative_themes", "summary_ia", "services", "news_signals"],
    objective: "Détecter un besoin potentiel de support, monitoring ou observability.",
    serviceHints: ["IT Service Management", "Observability"],
  },
  {
    key: "security_performance_need",
    title: "Security / performance need",
    dimension: "d2",
    source: ["Reviews", "Website", "News", "Stack extractor"],
    fields: ["security_terms", "performance_terms", "stack_complexity", "incident_terms"],
    objective: "Détecter des opportunités liées à sécurité, stabilité ou performance.",
    serviceHints: ["Cybersecurity", "Performance Monitoring", "Observability"],
  },
  {
    key: "business_activity_signals",
    title: "Business activity signals",
    dimension: "d2",
    source: ["Website", "Services", "News"],
    fields: ["description", "services", "articles", "business_keywords"],
    objective: "Comprendre l'activité réelle et les besoins opérationnels de l'entreprise.",
  },

  {
    key: "revenue_bucket",
    title: "Revenue bucket",
    dimension: "d3",
    source: ["Pappers", "Yahoo Finance"],
    fields: ["revenue", "ca", "financials_yearly", "totalRevenue"],
    objective: "Favoriser les entreprises ayant une capacité financière suffisante.",
    examples: ["1-10M", "10-50M", "50-100M", ">100M"],
  },
  {
    key: "profitability",
    title: "Profitability & financial health",
    dimension: "d3",
    source: ["Pappers", "Yahoo Finance"],
    fields: ["ebitda", "net_income", "capitaux_propres", "profitMargins"],
    objective: "Évaluer la capacité d'achat et la santé financière.",
  },
  {
    key: "debt_risk",
    title: "Debt / financial risk",
    dimension: "d3",
    source: ["Pappers", "Yahoo Finance"],
    fields: ["total_debt", "total_cash", "dettes_financieres"],
    objective: "Identifier les risques financiers qui peuvent réduire la priorité commerciale.",
  },
  {
    key: "market_cap",
    title: "Market cap",
    dimension: "d3",
    source: ["Yahoo Finance"],
    fields: ["marketCap", "enterpriseValue"],
    objective: "Mesurer la taille financière des entreprises cotées.",
  },
  {
    key: "financial_events",
    title: "Fundraising / financial events",
    dimension: "d3",
    source: ["News", "Finance"],
    fields: ["fundraising", "growth", "crisis", "financial_news"],
    objective: "Détecter levées de fonds, croissance ou crise financière.",
  },

  {
    key: "recent_news",
    title: "Recent news",
    dimension: "d4",
    source: ["News scraper", "NLP News"],
    fields: ["date_publication", "titre", "extrait", "texte_complet", "nlp_signals"],
    objective: "Identifier les signaux récents qui rendent une action commerciale pertinente maintenant.",
  },
  {
    key: "growth_signals",
    title: "Growth signals",
    dimension: "d4",
    source: ["News", "LinkedIn", "Finance"],
    fields: ["expansion", "recruitment", "new market", "revenue_growth"],
    objective: "Détecter expansion, recrutement, croissance ou lancement de nouveaux marchés.",
  },
  {
    key: "crisis_signals",
    title: "Crisis signals",
    dimension: "d4",
    source: ["News", "Reviews", "Finance"],
    fields: ["crisis", "negative_news", "bad_reviews", "debt", "financial_risk"],
    objective: "Détecter crise, réputation négative ou risque financier.",
  },
  {
    key: "innovation_signals",
    title: "Innovation signals",
    dimension: "d4",
    source: ["News", "Website", "Technologies"],
    fields: ["AI", "cloud", "digitalization", "new products", "innovation"],
    objective: "Identifier adoption technologique, transformation digitale ou innovation.",
  },
  {
    key: "freshness",
    title: "Freshness of data",
    dimension: "d4",
    source: ["Metadata", "News", "Reviews", "Finance"],
    fields: ["computed_at", "latest_signal_date", "date_publication", "elapsed_s"],
    objective: "Favoriser les signaux récents et réduire l'importance des données anciennes.",
  },

  {
    key: "ecommerce_detection",
    title: "E-commerce detection",
    dimension: "d5",
    source: ["Stack extractor"],
    fields: ["is_ecommerce", "ecommerce_confidence"],
    objective: "Activer ou renforcer D5 quand l'entreprise possède une activité e-commerce.",
    examples: ["Shopify detected", "WooCommerce detected", "Magento detected"],
  },
  {
    key: "platform_detection",
    title: "Platform detection",
    dimension: "d5",
    source: ["Stack extractor"],
    fields: ["platform", "cms", "shopify", "woocommerce", "magento"],
    objective: "Identifier la plateforme technique et la maturité e-commerce.",
  },
  {
    key: "frontend_stack",
    title: "CMS / frontend stack",
    dimension: "d5",
    source: ["Stack extractor", "Website"],
    fields: ["cms", "frontend_framework", "js_libraries"],
    objective: "Mesurer complexité technique et maturité digitale.",
  },
  {
    key: "analytics_tag_management",
    title: "Analytics / tag management",
    dimension: "d5",
    source: ["Stack extractor"],
    fields: ["analytics", "tag_managers", "tracking_pixels"],
    objective: "Détecter maturité data, marketing et tracking.",
    serviceHints: ["Data / BI", "Marketing analytics"],
  },
  {
    key: "cloud_devops_indicators",
    title: "Cloud / DevOps indicators",
    dimension: "d5",
    source: ["Website", "Stack extractor", "Technologies"],
    fields: ["cloud_terms", "devops_terms", "hosting", "cdn", "api"],
    objective: "Détecter opportunités Cloud, DevOps ou architecture technique.",
    serviceHints: ["Cloud / DevOps", "Observability"],
  },
];

const SOURCE_MAPPING: SourceMapItem[] = [
  {
    source: "Website scraper",
    role: "Identity, activity and commercial ecosystem",
    entities: ["company", "company_services", "company_partners", "company_clients"],
    fields: ["name", "website_url", "email", "phone", "address", "services", "clients", "partners"],
    scoringUse: "D1 profile completeness, D2 business activity, D5 technology hints.",
  },
  {
    source: "LinkedIn scraper",
    role: "Professional profile and organization size",
    entities: ["company", "members"],
    fields: ["sector", "taille_raw", "taille_min", "taille_max", "specialites_raw", "membres_json"],
    scoringUse: "D1 ICP fit, company size, sector relevance and decision-maker discovery.",
  },
  {
    source: "Finance scraper - Pappers / Yahoo",
    role: "Financial capacity and legal identity",
    entities: ["financials", "company"],
    fields: ["siren", "legal_form", "capital_raw", "revenue", "ebitda", "debt", "marketCap"],
    scoringUse: "D3 financial capacity with controlled weight, confidence and legal identity quality.",
  },
  {
    source: "News scraper",
    role: "Timing, growth and crisis events",
    entities: ["news"],
    fields: ["date_publication", "titre", "extrait", "texte_complet", "nlp_signals"],
    scoringUse: "D4 timing signals, growth, fundraising, innovation and crisis detection.",
  },
  {
    source: "Reviews scraper - Trustpilot",
    role: "Customer satisfaction and pain detection",
    entities: ["reviews", "review_comments"],
    fields: ["global_note", "total_reviews", "comment_note", "comment_content", "negative_themes"],
    scoringUse: "D2 pain detection, D4 risk/crisis, confidence from review freshness.",
  },
  {
    source: "Stack extractor",
    role: "E-commerce and digital maturity",
    entities: ["technologies"],
    fields: ["is_ecommerce", "ecommerce_confidence", "platform", "cms", "analytics", "tag_managers"],
    scoringUse: "D5 technology maturity, e-commerce opportunity and recommended service rules.",
  },
];

const SERVICE_RULES: ServiceRuleItem[] = [
  {
    service: "E-commerce Observability",
    trigger: "E-commerce detected + performance or review issues",
    dimensions: ["D2", "D5"],
    sources: ["Stack extractor", "Reviews", "Website"],
    example: "Shopify/Magento + negative themes about performance, delivery, bugs or checkout.",
  },
  {
    service: "Cloud / DevOps",
    trigger: "Complex technical stack + cloud/devops indicators",
    dimensions: ["D5"],
    sources: ["Stack extractor", "Website", "Technologies"],
    example: "Cloud, API, CDN, DevOps or infrastructure terms detected.",
  },
  {
    service: "IT Service Management",
    trigger: "Negative reviews mention support, tickets, incidents or service delays",
    dimensions: ["D2"],
    sources: ["Reviews", "NLP Reviews"],
    example: "Support complaints, ticket delays, incidents or service interruptions.",
  },
  {
    service: "Data / BI",
    trigger: "Analytics, tag managers or data maturity signals",
    dimensions: ["D5"],
    sources: ["Stack extractor", "Website"],
    example: "Google Analytics, Tag Manager, data platform, dashboards or BI terms.",
  },
  {
    service: "Cybersecurity",
    trigger: "Security terms or risk signals",
    dimensions: ["D2", "D4", "D5"],
    sources: ["News", "Reviews", "Website"],
    example: "Security incident, compliance, vulnerability, access control or risk keywords.",
  },
  {
    service: "Observability",
    trigger: "Monitoring, logs, incidents, performance or reliability signals",
    dimensions: ["D2", "D5"],
    sources: ["Reviews", "Stack extractor", "News"],
    example: "Downtime, logs, tracing, monitoring, latency or reliability issues.",
  },
];

const QUALITY_RULES: QualityRuleItem[] = [
  {
    key: "website_data_available",
    title: "Website data available",
    type: "confidence",
    sources: ["Website"],
    fields: ["website_url", "description", "services", "contacts"],
    purpose: "Increase confidence when the official website gives usable identity and activity data.",
  },
  {
    key: "linkedin_data_available",
    title: "LinkedIn data available",
    type: "confidence",
    sources: ["LinkedIn"],
    fields: ["sector", "size", "members", "specialities"],
    purpose: "Increase confidence for organization size, sector and decision-maker context.",
  },
  {
    key: "financial_data_available",
    title: "Financial data available",
    type: "confidence",
    sources: ["Pappers", "Yahoo Finance"],
    fields: ["revenue", "ebitda", "debt", "marketCap", "match_score"],
    purpose: "Increase confidence when financial and legal identity signals are matched.",
  },
  {
    key: "reviews_data_available",
    title: "Reviews data available",
    type: "confidence",
    sources: ["Trustpilot"],
    fields: ["global_note", "total_reviews", "comment_content", "negative_themes"],
    purpose: "Increase confidence in pain detection and customer satisfaction analysis.",
  },
  {
    key: "news_data_available",
    title: "News data available",
    type: "confidence",
    sources: ["News"],
    fields: ["date_publication", "nlp_signals", "entities"],
    purpose: "Increase confidence in timing, growth, crisis and innovation signals.",
  },
  {
    key: "stack_data_available",
    title: "Stack data available",
    type: "confidence",
    sources: ["Stack extractor"],
    fields: ["is_ecommerce", "platform", "cms", "analytics"],
    purpose: "Increase confidence in D5 technology and digital maturity.",
  },
  {
    key: "missing_contact_info",
    title: "Missing contact information",
    type: "penalty",
    sources: ["Website", "LinkedIn"],
    fields: ["email", "phone", "linkedin_url"],
    purpose: "Penalize low actionability when no useful contact information exists.",
  },
  {
    key: "low_confidence_identity",
    title: "Weak identity resolution",
    type: "penalty",
    sources: ["Metadata", "Entity Resolution"],
    fields: ["match_score", "match_level", "company_ref"],
    purpose: "Penalize uncertain matching across sources.",
  },
  {
    key: "outdated_data",
    title: "Outdated data",
    type: "penalty",
    sources: ["Metadata", "News", "Reviews", "Finance"],
    fields: ["computed_at", "latest_signal_date", "date_publication"],
    purpose: "Reduce confidence when data is old or not recently refreshed.",
  },
  {
    key: "crisis_negative_signals",
    title: "Crisis and negative signals",
    type: "penalty",
    sources: ["News", "Reviews", "Finance"],
    fields: ["crisis_news", "negative_reviews", "debt_risk"],
    purpose: "Apply risk penalty when reputation or financial signals are negative.",
  },
];

function dimLabel(key: string) {
  return DIM_LABELS[key] ?? key.toUpperCase();
}

function suggestedStatus(
  criterion: LibraryCriterion,
  configuredKeys: Set<string>
): "configured" | "suggested" {
  return configuredKeys.has(criterion.key) || configuredKeys.has(criterion.key.replace(/_/g, "-"))
    ? "configured"
    : "suggested";
}

function RuleRow({
  rule,
  onPointsChange,
}: {
  rule: ScoringRule;
  onPointsChange: (key: string, pts: number) => void;
}) {
  const paramEntries = Object.entries(rule.params ?? {});

  return (
    <Box
      sx={{
        p: 1.8,
        borderRadius: 3,
        background: "#FAFBFF",
        border: "1px solid #F0F0F7",
        mb: 1,
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={2}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.8 }}>
            <Typography
      sx={{
                fontSize: 12,
                fontWeight: 800,
                color: PRIMARY,
                fontFamily: "monospace",
                background: "#EEF2FF",
                px: 1,
                py: 0.3,
                borderRadius: 1,
                whiteSpace: "nowrap",
              }}
            >
              {rule.key}
            </Typography>

            {rule.priority !== null && rule.priority !== undefined && (
              <Chip
      label={`P${rule.priority}`}
                size="small"
                sx={{
                  fontSize: 10,
                  height: 18,
                  background: "#FEF3C7",
                  color: "#92400E",
                  fontWeight: 800,
                }}
              />
            )}
          </Stack>

          {paramEntries.length > 0 && (
            <Stack spacing={0.5}>
              {paramEntries.map(([k, v]) => (
                <Stack key={k} direction="row" spacing={1} alignItems="flex-start">
                  <Typography
      sx={{
                      fontSize: 11,
                      color: "#9CA3AF",
                      fontWeight: 700,
                      minWidth: 90,
                      flexShrink: 0,
                    }}
                  >
                    {k}:
                  </Typography>
                  <Box sx={{ flex: 1, minWidth: 0 }}>{safeParamDisplay(v)}</Box>
                </Stack>
              ))}
            </Stack>
          )}
        </Box>

        <Box sx={{ flexShrink: 0, textAlign: "right" }}>
          <Typography sx={{ fontSize: 10, color: "#9CA3AF", fontWeight: 700, mb: 0.5 }}>
            PTS
          </Typography>
          <TextField
      type="number"
            size="small"
            value={rule.points ?? 0}
            onChange={(e) => onPointsChange(rule.key, Number(e.target.value))}
            inputProps={{
              min: 0,
              max: 100,
              step: 1,
              style: { textAlign: "center", fontSize: 14, fontWeight: 900 },
            }}
            sx={{
              width: 70,
              "& .MuiOutlinedInput-root": {
                borderRadius: 2,
                "& fieldset": { borderColor: "#E5E7EB" },
              },
            }}
          />
        </Box>
      </Stack>
    </Box>
  );
}

function CriterionLibraryCard({
  item,
  configuredKeys,
}: {
  item: LibraryCriterion;
  configuredKeys: Set<string>;
}) {
  const status = suggestedStatus(item, configuredKeys);

  return (
    <Paper
      sx={{
        p: 2,
        borderRadius: 3.5,
        border: "1px solid rgba(15,23,42,0.06)",
        background: "#FFFFFF",
        boxShadow: "0 2px 12px rgba(15,23,42,0.045)",
        height: "100%",
      }}
    >
      <Stack direction="row" justifyContent="space-between" spacing={1.5} alignItems="flex-start">
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.8} alignItems="center" sx={{ mb: 0.8 }}>
            <Chip
      label={item.dimension.toUpperCase()}
              size="small"
              sx={{
                height: 20,
                fontSize: 10,
                fontWeight: 900,
                background: "#EEF2FF",
                color: PRIMARY,
              }}
            />
            <Chip
      label={status === "configured" ? "Already configured" : "Suggested · backend seed required"}
              size="small"
              sx={{
                height: 20,
                fontSize: 10,
                fontWeight: 800,
                background: status === "configured" ? "#ECFDF5" : "#FFF7ED",
                color: status === "configured" ? "#166534" : "#9A3412",
              }}
            />
          </Stack>

          <Typography sx={{ fontSize: 15, fontWeight: 900, color: "#111827" }}>
            {item.title}
          </Typography>
          <Typography sx={{ fontSize: 12.5, color: "#6B7280", mt: 0.5, lineHeight: 1.55 }}>
            {item.objective}
          </Typography>
        </Box>
      </Stack>

      <Divider sx={{ my: 1.4 }} />

      <Typography sx={{ fontSize: 11, fontWeight: 900, color: "#9CA3AF", mb: 0.8 }}>
        SOURCES
      </Typography>
      <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.7} sx={{ mb: 1.3 }}>
        {item.source.map((s) => (
          <Chip
      key={s}
            label={s}
            size="small"
            sx={{ height: 22, fontSize: 11, background: "#F3F4F6", fontWeight: 700 }}
          />
        ))}
      </Stack>

      <Typography sx={{ fontSize: 11, fontWeight: 900, color: "#9CA3AF", mb: 0.8 }}>
        FIELDS
      </Typography>
      <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.7}>
        {item.fields.slice(0, 7).map((f) => (
          <Chip
      key={f}
            label={f}
            size="small"
            sx={{ height: 22, fontSize: 11, background: "#F8FAFC", color: "#475569" }}
          />
        ))}
        {item.fields.length > 7 && (
          <Chip
      label={`+${item.fields.length - 7}`}
            size="small"
            sx={{ height: 22, fontSize: 11, background: "#F8FAFC", color: "#475569" }}
          />
        )}
      </Stack>

      {item.serviceHints && item.serviceHints.length > 0 && (
        <>
          <Divider sx={{ my: 1.4 }} />
          <Typography sx={{ fontSize: 11, fontWeight: 900, color: "#9CA3AF", mb: 0.8 }}>
            SERVICE HINTS
          </Typography>
          <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.7}>
            {item.serviceHints.map((s) => (
              <Chip
      key={s}
                label={s}
                size="small"
                sx={{ height: 22, fontSize: 11, background: "#EEF2FF", color: PRIMARY, fontWeight: 700 }}
              />
            ))}
          </Stack>
        </>
      )}
    </Paper>
  );
}

interface Props {
  dimensions: ScoringDimension[];
  onDimensionChange: (d: ScoringDimension) => void;
}

export default function ScoringRules({ dimensions, onDimensionChange }: Props) {
  const [tab, setTab] = useState<RulesTab>("configured");
  const [selectedDim, setSelectedDim] = useState<string>(dimensions[0]?.key ?? "d1");
  const [selectedLibraryDim, setSelectedLibraryDim] = useState<string>("all");
  const [expandedCriteria, setExpandedCriteria] = useState<string | false>(false);

  const activeDim = dimensions.find((d) => d.key === selectedDim) ?? dimensions[0];

  const configuredKeys = useMemo(() => {
    const keys = new Set<string>();
    dimensions.forEach((dim) => {
      dim.criteria.forEach((criterion) => {
        keys.add(criterion.key);
        criterion.rules.forEach((rule) => keys.add(rule.key));
      });
    });
    return keys;
  }, [dimensions]);

  const libraryItems = useMemo(() => {
    if (selectedLibraryDim === "all") return CRITERIA_LIBRARY;
    return CRITERIA_LIBRARY.filter((item) => item.dimension === selectedLibraryDim);
  }, [selectedLibraryDim]);

  function handleRulePointsChange(criterionKey: string, ruleKey: string, pts: number) {
    if (!activeDim) return;

    const newCriteria = activeDim.criteria.map((c) => {
      if (c.key !== criterionKey) return c;

      return {
        ...c,
        rules: c.rules.map((r) =>
          r.key === ruleKey
            ? {
                ...r,
                points: pts,
                params: { ...(r.params ?? {}), pts },
              }
            : r
        ),
      };
    });

    onDimensionChange({ ...activeDim, criteria: newCriteria });
  }

  function renderConfiguredRules() {
    return (
      <Box sx={{ display: "flex", gap: 2.5, height: "100%" }}>
        <Box sx={{ width: 210, flexShrink: 0 }}>
          <Typography
      sx={{
              fontSize: 11,
              fontWeight: 800,
              color: "#9CA3AF",
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              mb: 1.5,
            }}
          >
            Backend dimensions
          </Typography>

          <Stack spacing={1}>
            {dimensions.map((dim, idx) => {
              const color = DIM_COLORS[idx % DIM_COLORS.length];
              const isActive = dim.key === selectedDim;

              return (
                <Box
      key={dim.key}
                  onClick={() => {
                    setSelectedDim(dim.key);
                    setExpandedCriteria(false);
                  }}
                  sx={{
                    p: 1.5,
                    borderRadius: 3,
                    cursor: "pointer",
                    background: isActive ? `${color}12` : "transparent",
                    border: isActive ? `1.5px solid ${color}44` : "1.5px solid transparent",
                    transition: "all 0.15s",
                    "&:hover": { background: `${color}08`, border: `1.5px solid ${color}22` },
                  }}
                >
                  <Typography
      sx={{
                      fontSize: 11,
                      fontWeight: 900,
                      color: isActive ? color : "#9CA3AF",
                      textTransform: "uppercase",
                      letterSpacing: "0.3px",
                    }}
                  >
                    {dim.key.toUpperCase()}
                  </Typography>
                  <Typography
      sx={{
                      fontSize: 12,
                      fontWeight: 700,
                      color: isActive ? "#111827" : "#6B7280",
                      lineHeight: 1.3,
                      mt: 0.2,
                    }}
                  >
                    {dimLabel(dim.key)}
                  </Typography>
                  <Typography sx={{ fontSize: 11, color: "#9CA3AF", mt: 0.3 }}>
                    {dim.criteria.length} criteria ·{" "}
                    {dim.criteria.reduce((s, c) => s + c.rules.length, 0)} rules
                  </Typography>
                </Box>
              );
            })}
          </Stack>
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          {activeDim ? (
            <>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Box>
                  <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827" }}>
                    {activeDim.key.toUpperCase()} - {dimLabel(activeDim.key)}
                  </Typography>
                  <Typography sx={{ color: "#6B7280", fontSize: 13 }}>
                    {activeDim.criteria.length} backend criteria ·{" "}
                    {activeDim.criteria.reduce((s, c) => s + c.rules.length, 0)} rules · weight{" "}
                    {formatNum(activeDim.weight_pct, 0)}%
                  </Typography>
                </Box>

                <Chip
      label="Configured backend rules"
                  sx={{ background: "#ECFDF5", color: "#166534", fontWeight: 900 }}
                />
              </Stack>

              <Stack spacing={1.5}>
                {activeDim.criteria.map((criterion) => (
                  <Card
      key={criterion.key}
                    sx={{
                      borderRadius: 3.5,
                      boxShadow: "0 2px 12px rgba(15,23,42,0.05)",
                      border: "1px solid rgba(15,23,42,0.06)",
                      overflow: "hidden",
                    }}
                  >
                    <Accordion
      expanded={expandedCriteria === criterion.key}
                      onChange={(_, isOpen) => setExpandedCriteria(isOpen ? criterion.key : false)}
                      disableGutters ?? elevation={0}
                      sx={{ background: "transparent" }}
                    >
                      <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 2.5 }}>
                        <Stack direction="row" spacing={2} alignItems="center" sx={{ flex: 1, mr: 1 }}>
                          <Typography
      sx={{
                              fontSize: 12,
                              fontWeight: 900,
                              color: PRIMARY,
                              fontFamily: "monospace",
                              background: "#EEF2FF",
                              px: 1.2,
                              py: 0.4,
                              borderRadius: 1.5,
                            }}
                          >
                            {criterion.key}
                          </Typography>
                          <Chip
      label={`${criterion.max_pts} pts max`}
                            size="small"
                            sx={{ background: "#F3F4F6", color: "#374151", fontWeight: 700 }}
                          />
                          <Chip
      label={`${criterion.rules.length} rules`}
                            size="small"
                            sx={{ background: "#EEF2FF", color: PRIMARY, fontWeight: 700 }}
                          />
                        </Stack>
                      </AccordionSummary>

                      <AccordionDetails sx={{ px: 2.5, pb: 2 }}>
                        {criterion.rules.length === 0 ? (
                          <Box
      sx={{
                              p: 2,
                              borderRadius: 3,
                              background: "#FFF7ED",
                              border: "1px solid #FED7AA",
                            }}
                          >
                            <Typography sx={{ color: "#9A3412", fontSize: 13, fontWeight: 700 }}>
                              No detailed backend rules defined yet.
                            </Typography>
                            <Typography sx={{ color: "#9A3412", fontSize: 12, mt: 0.4 }}>
                              Check the Criteria Library tab for recommended rules based on the data architecture.
                            </Typography>
                          </Box>
                        ) : (
                          criterion.rules.map((rule) => (
                            <RuleRow
      key={rule.key}
                              rule={rule}
                              onPointsChange={(ruleKey, pts) =>
                                handleRulePointsChange(criterion.key, ruleKey, pts)
                              }
                            />
                          ))
                        )}
                      </AccordionDetails>
                    </Accordion>
                  </Card>
                ))}
              </Stack>
            </>
          ) : (
            <Typography sx={{ color: "#9CA3AF" }}>No dimension selected.</Typography>
          )}
        </Box>
      </Box>
    );
  }

  function renderCriteriaLibrary() {
    return (
      <Box>
        <Stack direction={{ xs: "column", md: "row" }} justifyContent="space-between" spacing={2} sx={{ mb: 2.5 }}>
          <Box>
            <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827" }}>
              Recommended Criteria Library
            </Typography>
            <Typography sx={{ color: "#6B7280", fontSize: 13, maxWidth: 760 }}>
              Suggested criteria derived from DataBase Process.docx. They are not active backend rules until ?? they are added to gold_scoring_config.
            </Typography>
          </Box>

          <Stack direction="row" flexWrap="wrap" useFlexGap gap={1}>
            {["all", "d1", "d2", "d3", "d4", "d5"].map((key) => (
              <Button
      key={key}
                onClick={() => setSelectedLibraryDim(key)}
                variant={selectedLibraryDim === key ? "contained" : "outlined"}
                size="small"
                sx={{
                  borderRadius: 999,
                  textTransform: "none",
                  fontWeight: 900,
                  background: selectedLibraryDim === key ? PRIMARY : "#fff",
                  color: selectedLibraryDim === key ? "#fff" : "#374151",
                  borderColor: selectedLibraryDim === key ? PRIMARY : "#E5E7EB",
                }}
              >
                {key === "all" ? "All" : key.toUpperCase()}
              </Button>
            ))}
          </Stack>
        </Stack>

        <Box
      sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
            gap: 1.8,
          }}
        >
          {libraryItems.map((item) => (
            <CriterionLibraryCard key={item.key} item={item} configuredKeys={configuredKeys} />
          ))}
        </Box>
      </Box>
    );
  }

  function renderSourceMapping() {
    return (
      <Box>
        <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827" }}>
          Source Mapping
        </Typography>
        <Typography sx={{ color: "#6B7280", fontSize: 13, maxWidth: 780, mt: 0.5, mb: 2.5 }}>
          Mapping between the six data sources, target entities and scoring usage.
        </Typography>

        <Stack spacing={1.5}>
          {SOURCE_MAPPING.map((item) => (
            <Paper
      key={item.source}
              sx={{
                p: 2.2,
                borderRadius: 3.5,
                background: "#FFFFFF",
                border: "1px solid rgba(15,23,42,0.06)",
                boxShadow: "0 2px 12px rgba(15,23,42,0.045)",
              }}
            >
              <Stack direction={{ xs: "column", md: "row" }} spacing={2} justifyContent="space-between">
                <Box sx={{ flex: 1.2 }}>
                  <Typography sx={{ fontSize: 15, fontWeight: 950, color: "#111827" }}>
                    {item.source}
                  </Typography>
                  <Typography sx={{ fontSize: 12.5, color: "#6B7280", mt: 0.4 }}>
                    {item.role}
                  </Typography>
                  <Typography sx={{ fontSize: 12.5, color: "#475569", mt: 1.2 }}>
                    {item.scoringUse}
                  </Typography>
                </Box>

                <Box sx={{ flex: 1 }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 900, color: "#9CA3AF", mb: 0.8 }}>
                    ENTITIES
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.6}>
                    {item.entities.map((entity) => (
                      <Chip key={entity} label={entity} size="small" sx={{ height: 22, fontSize: 11 }} />
                    ))}
                  </Stack>
                </Box>

                <Box sx={{ flex: 1.4 }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 900, color: "#9CA3AF", mb: 0.8 }}>
                    FIELDS
                  </Typography>
                  <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.6}>
                    {item.fields.map((field) => (
                      <Chip
      key={field}
                        label={field}
                        size="small"
                        sx={{ height: 22, fontSize: 11, background: "#EEF2FF", color: PRIMARY }}
                      />
                    ))}
                  </Stack>
                </Box>
              </Stack>
            </Paper>
          ))}
        </Stack>
      </Box>
    );
  }

  function renderServiceRules() {
    return (
      <Box>
        <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827" }}>
          Recommended Service Rule Library
        </Typography>
        <Typography sx={{ color: "#6B7280", fontSize: 13, maxWidth: 780, mt: 0.5, mb: 2.5 }}>
          Suggested business rules for recommended_service. These are guidance rules until seeded into ?? the backend configuration.
        </Typography>

        <Box
      sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "repeat(2, minmax(0, 1fr))" },
            gap: 1.8,
          }}
        >
          {SERVICE_RULES.map((rule) => (
            <Paper
      key={rule.service}
              sx={{
                p: 2.2,
                borderRadius: 3.5,
                background: "#FFFFFF",
                border: "1px solid rgba(15,23,42,0.06)",
                boxShadow: "0 2px 12px rgba(15,23,42,0.045)",
              }}
            >
              <Stack direction="row" justifyContent="space-between" spacing={1.5} alignItems="flex-start">
                <Box>
                  <Typography sx={{ fontSize: 16, fontWeight: 950, color: "#111827" }}>
                    {rule.service}
                  </Typography>
                  <Typography sx={{ color: "#6B7280", fontSize: 12.5, mt: 0.5 }}>
                    {rule.trigger}
                  </Typography>
                </Box>
                <Chip
      label="Suggested"
                  size="small"
                  sx={{ background: "#FFF7ED", color: "#9A3412", fontWeight: 900 }}
                />
              </Stack>

              <Divider sx={{ my: 1.5 }} />

              <Typography sx={{ fontSize: 12.5, color: "#475569", mb: 1.2 }}>
                {rule.example}
              </Typography>

              <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.7}>
                {rule.dimensions.map((d) => (
                  <Chip
      key={d}
                    label={d}
                    size="small"
                    sx={{ background: "#EEF2FF", color: PRIMARY, fontWeight: 800 }}
                  />
                ))}
                {rule.sources.map((s) => (
                  <Chip key={s} label={s} size="small" sx={{ background: "#F3F4F6", fontWeight: 700 }} />
                ))}
              </Stack>
            </Paper>
          ))}
        </Box>
      </Box>
    );
  }

  function renderConfidencePenalties() {
    const confidence = QUALITY_RULES.filter((item) => item.type === "confidence");
    const penalties = QUALITY_RULES.filter((item) => item.type === "penalty");

    const renderList = (items: QualityRuleItem[], title: string, tone: "green" | "red") => (
      <Card
      sx={{
          borderRadius: 4,
          border: "1px solid rgba(15,23,42,0.06)",
          boxShadow: "0 2px 12px rgba(15,23,42,0.045)",
          height: "100%",
        }}
      >
        <CardContent>
          <Typography sx={{ fontSize: 18, fontWeight: 950, color: "#111827", mb: 1.5 }}>
            {title}
          </Typography>

          <Stack spacing={1.2}>
            {items.map((item) => (
              <Paper
      key={item.key}
                sx={{
                  p: 1.6,
                  borderRadius: 3,
                  background: tone === "green" ? "#F0FDF4" : "#FEF2F2",
                  border: `1px solid ${tone === "green" ? "#BBF7D0" : "#FECACA"}`,
                }}
              >
                <Typography
      sx={{
                    fontSize: 14,
                    fontWeight: 900,
                    color: tone === "green" ? "#166534" : "#991B1B",
                  }}
                >
                  {item.title}
                </Typography>
                <Typography sx={{ fontSize: 12.5, color: "#475569", mt: 0.4 }}>
                  {item.purpose}
                </Typography>

                <Stack direction="row" flexWrap="wrap" useFlexGap gap={0.6} sx={{ mt: 1 }}>
                  {item.sources.map((s) => (
                    <Chip key={s} label={s} size="small" sx={{ height: 21, fontSize: 10.5 }} />
                  ))}
                </Stack>
              </Paper>
            ))}
          </Stack>
        </CardContent>
      </Card>
    );

    return (
      <Box>
        <Typography sx={{ fontSize: 20, fontWeight: 950, color: "#111827" }}>
          Confidence & Penalties
        </Typography>
        <Typography sx={{ color: "#6B7280", fontSize: 13, maxWidth: 780, mt: 0.5, mb: 2.5 }}>
          Data quality and risk criteria that explain confidence_factor and crisis/risk penalties.
        </Typography>

        <Box
      sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "1fr 1fr" },
            gap: 2,
          }}
        >
          {renderList(confidence, "Confidence criteria", "green")}
          {renderList(penalties, "Penalty / risk criteria", "red")}
        </Box>
      </Box>
    );
  }

  function renderActiveTab() {
    if (tab === "configured") return renderConfiguredRules();
    if (tab === "library") return renderCriteriaLibrary();
    if (tab === "sources") return renderSourceMapping();
    if (tab === "services") return renderServiceRules();
    return renderConfidencePenalties();
  }

  return (
    <Box>
      <Stack
      direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        spacing={2}
        sx={{ mb: 2.5 }}
      >
        <Box>
          <Typography sx={{ fontSize: 24, fontWeight: 950, color: "#111827" }}>
            Criteria & Rules
          </Typography>
          <Typography sx={{ color: "#6B7280", fontSize: 13, maxWidth: 850, mt: 0.5 }}>
            Backend-configured scoring rules plus a richer criteria library based on the data ?? architecture: Website, LinkedIn, Finance, News, Reviews and Stack extractor.
          </Typography>
        </Box>

        <Chip
      label="Configured vs Recommended separated"
          sx={{ background: "#EEF2FF", color: PRIMARY, fontWeight: 900, alignSelf: "flex-start" }}
        />
      </Stack>

      <Card
      sx={{
          borderRadius: 4,
          boxShadow: "0 18px 45px rgba(15,23,42,0.08)",
          border: "1px solid rgba(15,23,42,0.06)",
          overflow: "hidden",
        }}
      >
        <Box sx={{ px: 2.2, pt: 1.5, borderBottom: "1px solid #EEF2F7" }}>
          <Tabs
      value={tab}
            onChange={(_, v: RulesTab) => setTab(v)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              minHeight: 44,
              "& .MuiTab-root": {
                textTransform: "none",
                fontWeight: 900,
                fontSize: 13,
                minHeight: 44,
              },
              "& .MuiTabs-indicator": {
                background: PRIMARY,
                height: 3,
                borderRadius: 999,
              },
            }}
          >
            <Tab value="configured" label="Configured Rules" />
            <Tab value="library" label="Criteria Library" />
            <Tab value="sources" label="Source Mapping" />
            <Tab value="services" label="Service Rules" />
            <Tab value="confidence" label="Confidence & Penalties" />
          </Tabs>
        </Box>

        <CardContent sx={{ p: { xs: 2, md: 2.5 } }}>{renderActiveTab()}</CardContent>
      </Card>
    </Box>
  );
}
