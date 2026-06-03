// generatePdfReport.ts — Confoline PDF Export
// Génère un rapport PDF détaillé et professionnel à partir des données du rapport ?? import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// ─── Types ────────────────────────────────────────────────────────────────────
interface PdfReportData {
  name: string;
  score: number;
  label: string;
  labelText: string;
  scoreColor: string;
  country: string;
  sector: string;
  size: string;
  cluster: string;
  mainService: string;
  website: string;
  linkedin_url: string;
  computed_at: string;

  insightSummary: string;
  insightPoints: string[];
  linkedinDescription: string;

  dims: { label: string; value: number; max: number }[];

  painPoints: { title?: string; description?: string; related_service?: string; severity?: string }[];
  sourceTechnologies: { name?: string; category?: string }[];
  sourceMembers: { name?: string; title?: string; email?: string; linkedin_url?: string }[];
  evidenceCount: number;

  openingQuestion?: string;
  salesCallObjective?: string;
}

// ─── Couleurs & Constantes ────────────────────────────────────────────────────
const C = {
  primary:   [91,  53, 232] as [number, number, number],
  violet:    [124, 58, 237] as [number, number, number],
  dark:      [15,  23,  42] as [number, number, number],
  slate:     [71,  85, 105] as [number, number, number],
  gray:      [148,163, 184] as [number, number, number],
  light:     [241,245, 249] as [number, number, number],
  white:     [255,255, 255] as [number, number, number],
  hot:       [220, 38,  38] as [number, number, number],
  warm:      [217,119,   6] as [number, number, number],
  cold:      [37, 99, 235] as [number, number, number],
  green:     [22, 163,  74] as [number, number, number],
  border:    [226,232, 240] as [number, number, number],
};

function hexToRgb(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return [r,g,b];
}

function getLabelColor(label: string): [number, number, number] {
  if (label === "HOT") ?? return C.hot;
  if (label === "WARM") return C.warm;
  return C.cold;
}

// ─── Générateur principal ─────────────────────────────────────────────────────
export function generatePdfReport(data: PdfReportData): void {
  const doc = new jsPDF("p", "mm", "a4");
  const W  = doc.internal.pageSize.getWidth();   // 210
  const H  = doc.internal.pageSize.getHeight();  // 297
  const mx = 18; // margin
  let y = 0;

  // ── Helper: nouvelle page si besoin ──────────────────────────────────────
  const checkPage = (needed = 20) => {
    if (y + needed > H - 15) {
      doc.addPage();
      y = 18;
    }
  };

  // ── Helper: section title ────────────────────────────────────────────────
  const sectionTitle = (title: string, icon = "●") => {
    checkPage(16);
    doc.setFillColor(...C.light);
    doc.roundedRect(mx, y, W - mx * 2, 9, 2, 2, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...C.primary);
    doc.text(`${icon}  ${title.toUpperCase()}`, mx + 4, y + 6);
    y += 13;
  };

  // ── Helper: text block ───────────────────────────────────────────────────
  const textBlock = (text: string, size = 9, color = C.slate, bold = false, indent = 0) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, W - mx * 2 - indent);
    checkPage(lines.length * (size * 0.45 + 1));
    doc.text(lines, mx + indent, y);
    y += lines.length * (size * 0.45 + 1) + 2;
  };

  // ── Helper: key-value row ────────────────────────────────────────────────
  const kvRow = (key: string, value: string) => {
    checkPage(7);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...C.gray);
    doc.text(key, mx, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...C.dark);
    const val = doc.splitTextToSize(value || "—", W - mx * 2 - 45);
    doc.text(val, mx + 45, y);
    y += Math.max(val.length * 4.5, 5.5);
  };

  // ── Helper: badge ────────────────────────────────────────────────────────
  const badge = (text: string, x: number, yy: number, color: [number,number,number]) => {
    const tw = doc.getTextWidth(text);
    doc.setFillColor(color[0], color[1], color[2]);
    doc.roundedRect(x, yy - 4, tw + 6, 6, 1.5, 1.5, "F");
    doc.setTextColor(...C.white);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.5);
    doc.text(text, x + 3, yy);
  };

  // ══════════════════════════════════════════════════════════════════════════
  // PAGE 1 — EN-TÊTE
  // ══════════════════════════════════════════════════════════════════════════
  y = 0;

  // Bandeau violet header
  doc.setFillColor(...C.primary);
  doc.rect(0, 0, W, 48, "F");

  // Dégradé côté droit (simulation) ?? doc.setFillColor(...C.violet);
  doc.rect(W - 60, 0, 60, 48, "F");

  // Logo texte
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(...C.white);
  doc.text("CONFOLINE", mx, 16);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(200, 190, 255);
  doc.text("B2B Sales Intelligence Platform", mx, 22);

  // Date de génération
  const genDate = data.computed_at
    ? new Date(data.computed_at).toLocaleDateString("fr-FR", { day:"2-digit", month:"long", year:"numeric" })
    : new Date().toLocaleDateString("fr-FR", { day:"2-digit", month:"long", year:"numeric" });
  doc.setFontSize(8);
  doc.setTextColor(200, 190, 255);
  doc.text(`Rapport généré le ${genDate}`, W - mx, 10, { align: "right" });
  doc.text("RAPPORT D'INTELLIGENCE COMMERCIALE", W - mx, 16, { align: "right" });
  doc.text("Confidentiel — Usage interne", W - mx, 22, { align: "right" });

  // Nom de l'entreprise
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(...C.white);
  doc.text(data.name || "Entreprise", mx, 40);

  y = 58;

  // ── Score + Label ──────────────────────────────────────────────────────
  // Cercle score
  const labelColor = getLabelColor(data.label);
  doc.setDrawColor(...labelColor);
  doc.setLineWidth(3);
  doc.circle(W - mx - 20, y + 5, 14);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.setTextColor(...labelColor);
  doc.text(String(Math.round(data.score)), W - mx - 20, y + 7, { align: "center" });
  doc.setFontSize(7);
  doc.setTextColor(...C.gray);
  doc.text("SCORE GLOBAL", W - mx - 20, y + 13, { align: "center" });
  doc.text("/100", W - mx - 20, y + 17, { align: "center" });

  // Badge label
  badge(`● ${data.label}`, mx, y + 6, labelColor);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...C.slate);
  doc.text(data.labelText || "", mx, y + 14);

  y += 25;

  // ── Ligne séparatrice ─────────────────────────────────────────────────
  doc.setDrawColor(...C.border);
  doc.setLineWidth(0.3);
  doc.line(mx, y, W - mx, y);
  y += 8;

  // ── Infos clés en grille ──────────────────────────────────────────────
  sectionTitle("Informations Générales", "🏢");

  const infoItems = [
    ["Secteur",              data.sector       || "—"],
    ["Taille",               data.size         || "—"],
    ["Cluster",              data.cluster      || "—"],
    ["Pays",                 data.country      || "—"],
    ["Service recommandé",   data.mainService  || "—"],
    ["Site web",             data.website      || "—"],
    ["LinkedIn",             data.linkedin_url || "—"],
  ];
  infoItems.forEach(([k, v]) => kvRow(k, v));
  y += 4;

  // ── Score Breakdown ───────────────────────────────────────────────────
  sectionTitle("Détail du Score", "📊");

  autoTable(doc, {
    startY: y,
    margin: { left: mx, right: mx },
    head: [["Dimension", "Score", "Maximum", "Taux"]],
    body: data.dims.map(d => [
      d.label,
      String(Math.round(d.value ?? 0)),
      String(d.max),
      `${Math.round(((d.value ?? 0) / d.max) * 100)}%`,
    ]),
    headStyles: { fillColor: C.primary, textColor: C.white, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: C.dark },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: {
      0: { fontStyle: "bold" },
      2: { textColor: C.gray },
      3: { fontStyle: "bold" },
    },
    theme: "grid",
  });
  y = (doc as any).lastAutoTable.finalY + 8;

  // ══════════════════════════════════════════════════════════════════════════
  // RÉSUMÉ COMMERCIAL
  // ══════════════════════════════════════════════════════════════════════════
  sectionTitle("Résumé Commercial Exécutif", "💼");
  textBlock(data.insightSummary, 9, C.slate);
  y += 2;
  data.insightPoints.forEach(point => {
    checkPage(7);
    doc.setFillColor(...C.primary);
    doc.circle(mx + 2, y - 1.5, 1.2, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...C.dark);
    const lines = doc.splitTextToSize(point, W - mx * 2 - 8);
    doc.text(lines, mx + 6, y);
    y += lines.length * 4.5 + 2;
  });
  y += 4;

  // ══════════════════════════════════════════════════════════════════════════
  // DESCRIPTION LINKEDIN
  // ══════════════════════════════════════════════════════════════════════════
  if (data.linkedinDescription && data.linkedinDescription !== "Description LinkedIn non disponible dans les donnees scrapees.") {
    sectionTitle("Description Entreprise (LinkedIn)", "🔗");
    textBlock(data.linkedinDescription, 8.5, C.slate);
    y += 4;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SIGNAUX & PAIN POINTS
  // ══════════════════════════════════════════════════════════════════════════
  checkPage(20);
  sectionTitle(`Signaux Détectés (${data.painPoints.length})`, "⚠️");

  if (data.painPoints.length === 0) {
    textBlock("Aucun problème public confirmé détecté dans les sources analysées.", 8.5, C.gray);
  } else {
    autoTable(doc, {
      startY: y,
      margin: { left: mx, right: mx },
      head: [["Signal", "Service lié", "Sévérité"]],
      body: data.painPoints.map(p => [
        (p.title || p.description || "Signal détecté").slice(0, 80),
        p.related_service || data.mainService,
        p.severity || "MEDIUM",
      ]),
      headStyles: { fillColor: [220, 38, 38], textColor: C.white, fontStyle: "bold", fontSize: 9 },
      bodyStyles: { fontSize: 8, textColor: C.dark },
      alternateRowStyles: { fillColor: [255, 251, 251] },
      theme: "grid",
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TECHNOLOGIES
  // ══════════════════════════════════════════════════════════════════════════
  if (data.sourceTechnologies.length > 0) {
    checkPage(20);
    sectionTitle(`Stack Technologique (${data.sourceTechnologies.length} outils)`, "⚙️");

    const techRows = data.sourceTechnologies.slice(0, 30).map(t => [
      t.name || "—",
      t.category || "—",
    ]);
    autoTable(doc, {
      startY: y,
      margin: { left: mx, right: mx },
      head: [["Technologie", "Catégorie"]],
      body: techRows,
      headStyles: { fillColor: [8, 145, 178], textColor: C.white, fontStyle: "bold", fontSize: 9 },
      bodyStyles: { fontSize: 8, textColor: C.dark },
      alternateRowStyles: { fillColor: [240, 253, 255] },
      theme: "grid",
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // CONTACTS / MEMBRES
  // ══════════════════════════════════════════════════════════════════════════
  if (data.sourceMembers.length > 0) {
    checkPage(20);
    sectionTitle(`Contacts Identifiés (${data.sourceMembers.length})`, "👥");

    const memberRows = data.sourceMembers.slice(0, 20).map(m => [
      m.name  || "—",
      m.title || "—",
      m.email || "—",
    ]);
    autoTable(doc, {
      startY: y,
      margin: { left: mx, right: mx },
      head: [["Nom", "Poste", "Email"]],
      body: memberRows,
      headStyles: { fillColor: C.primary, textColor: C.white, fontStyle: "bold", fontSize: 9 },
      bodyStyles: { fontSize: 8, textColor: C.dark },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      theme: "grid",
    });
    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // STRATÉGIE D'APPEL
  // ══════════════════════════════════════════════════════════════════════════
  if (data.openingQuestion || data.salesCallObjective) {
    checkPage(25);
    sectionTitle("Stratégie d'Approche Commerciale", "📞");
    if (data.salesCallObjective) {
      textBlock("Objectif de l'appel", 8, C.gray, true);
      textBlock(data.salesCallObjective, 8.5, C.dark);
      y += 2;
    }
    if (data.openingQuestion) {
      textBlock("Question d'ouverture recommandée", 8, C.gray, true);
      doc.setFillColor(238, 242, 255);
      const qLines = doc.splitTextToSize(`"${data.openingQuestion}"`, W - mx * 2 - 8);
      const qH = qLines.length * 5 + 6;
      checkPage(qH + 4);
      doc.roundedRect(mx, y - 2, W - mx * 2, qH, 2, 2, "F");
      doc.setFont("helvetica", "italic");
      doc.setFontSize(9);
      doc.setTextColor(...C.primary);
      doc.text(qLines, mx + 4, y + 3);
      y += qH + 6;
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SOURCES ANALYSÉES
  // ══════════════════════════════════════════════════════════════════════════
  checkPage(18);
  sectionTitle("Sources Analysées", "📁");
  textBlock(
    `${data.evidenceCount} source(s) analysée(s) au total (articles, avis, commentaires, technologies, financiers).`,
    8.5, C.slate
  );

  // ══════════════════════════════════════════════════════════════════════════
  // FOOTER sur toutes les pages
  // ══════════════════════════════════════════════════════════════════════════
  const totalPages = doc.internal.pages.length - 1;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...C.border);
    doc.setLineWidth(0.3);
    doc.line(mx, H - 12, W - mx, H - 12);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...C.gray);
    doc.text("Confoline — B2B Sales Intelligence", mx, H - 7);
    doc.text(`Page ${i} / ${totalPages}`, W / 2, H - 7, { align: "center" });
    doc.text(`Confidentiel — ${data.name}`, W - mx, H - 7, { align: "right" });
  }

  // ── Téléchargement ─────────────────────────────────────────────────────
  const safeName = (data.name || "company")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "company";
  doc.save(`rapport-confoline-${safeName}.pdf`);
}
