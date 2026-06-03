// src/pages/Reports.tsx — BI Command Center v2 — Confoline
// Tabbed navigation: Overview | Scoring | Services | Clusters | Markets | Pipeline | Recent ?? import React, { useMemo, useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis,
} from "recharts";
import useProspects from "../hooks/useProspects";
import { discoveryService } from "../services/discovery.service";
import type { Job } from "../types/Job";
import type { Prospect } from "../types/Prospect";

// ─── Design tokens ────────────────────────────────────────────────────────────
const C = {
  primary:     "#6254E8",
  primaryDark: "#4F43C8",
  primaryLight:"#ECEAFD",
  violet:      "#7C3AED",
  hot:         "#EF4444",
  hotBg:       "#FEF2F2",
  warm:        "#F59E0B",
  warmBg:      "#FFFBEB",
  cold:        "#64748B",
  coldBg:      "#F8FAFC",
  green:       "#10B981",
  greenBg:     "#ECFDF5",
  blue:        "#0EA5E9",
  bg:          "#F4F6FB",
  card:        "#FFFFFF",
  border:      "#E8ECEF",
  text:        "#0F172A",
  textSub:     "#64748B",
  textMuted:   "#94A3B8",
};

type TabId = "overview" | "scoring" | "services" | "clusters" | "markets" | "pipeline" | "recent";

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "overview",  label: "Overview",   icon: "📊" },
  { id: "scoring",   label: "Scoring",    icon: "🎯" },
  { id: "services",  label: "Services",   icon: "⚙️"  },
  { id: "clusters",  label: "Clusters",   icon: "🧩" },
  { id: "markets",   label: "Markets",    icon: "🌍" },
  { id: "pipeline",  label: "Pipeline",   icon: "⚡" },
  { id: "recent",    label: "Reports",    icon: "📄" },
];

// ─── Utils ────────────────────────────────────────────────────────────────────
function avg(arr: number[]) { return arr.length ? Math.round(arr.reduce((s,v)=>s+v,0)/arr.length) : 0; }
function median(arr: number[]) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a,b)=>a-b);
  const m = Math.floor(s.length/2);
  return s.length%2 ? s[m] : Math.round((s[m-1]+s[m])/2);
}
function pct(n: number, total: number) { return total ? `${Math.round((n/total)*100)}%` : "0%"; }
function pctN(n: number, total: number) { return total ? Math.round((n/total)*100) : 0; }
function fmt(n: number) { return n>=1000 ? `${(n/1000).toFixed(1)}k` : String(n); }
function fmtDate(d?: string) {
  if (!d) return "—";
  try { return new Date(d).toLocaleDateString("en-GB", { day:"2-digit", month:"short", year:"numeric" }); }
  catch { return "—"; }
}
function labelColor(l?: string) { return l==="HOT"?C.hot:l==="WARM"?C.warm:C.cold; }
function labelBg(l?: string)    { return l==="HOT"?C.hotBg:l==="WARM"?C.warmBg:C.coldBg; }
function scoreColor(s: number)  { return s>=75?C.hot:s>=45?C.warm:C.cold; }

// ─── Reusable primitives ──────────────────────────────────────────────────────
function Skeleton({ h=20, w="100%", r=8 }: { h?:number; w?:number|string; r?:number }) {
  return <div style={{ height:h, width:w, borderRadius:r, background:"linear-gradient(90deg,#E8ECF0 25%,#F3F4F6 50%,#E8ECF0 75%)", backgroundSize:"200% 100%", animation:"shimmer 1.5s infinite" }} />;
}

function Card({ children, style }: { children:React.ReactNode; style?:React.CSSProperties }) {
  return <div style={{ background:C.card, borderRadius:18, padding:24, boxShadow:"0 1px 3px rgba(0,0,0,.06),0 4px 20px rgba(0,0,0,.04)", border:`1px solid ${C.border}`, ...style }}>{children}</div>;
}

function SectionTitle({ title, sub, badge }: { title:string; sub?:string; badge?:string }) {
  return (
    <div style={{ marginBottom:20 }}>
      <div style={{ display:"flex", alignItems:"center", gap:10 }}>
        <h2 style={{ fontSize:18, fontWeight:800, color:C.text, margin:0 }}>{title}</h2>
        {badge && <span style={{ fontSize:11, fontWeight:700, color:C.primary, background:C.primaryLight, borderRadius:20, padding:"2px 10px" }}>{badge}</span>}
      </div>
      {sub && <p style={{ margin:"4px 0 0", fontSize:13, color:C.textSub }}>{sub}</p>}
    </div>
  );
}

function EmptyMini({ icon="📭", text="No data available" }: { icon?:string; text?:string }) {
  return <div style={{ textAlign:"center", padding:"32px 0", color:C.textMuted, fontSize:13 }}><div style={{ fontSize:28, marginBottom:8 }}>{icon}</div>{text}</div>;
}

function ProgressBar({ value, color, height=5 }: { value:number; color:string; height?:number }) {
  return (
    <div style={{ height, background:"#F1F5F9", borderRadius:height, overflow:"hidden" }}>
      <div style={{ height:"100%", width:`${Math.min(100,value)}%`, background:color, borderRadius:height, transition:"width .8s ease" }} />
    </div>
  );
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active||!payload?.length) return null;
  return (
    <div style={{ background:"#1E293B", borderRadius:10, padding:"8px 14px", boxShadow:"0 8px 32px rgba(0,0,0,.25)" }}>
      {label && <p style={{ margin:"0 0 2px", fontSize:11, color:"#94A3B8" }}>{label}</p>}
      {payload.map((p:any,i:number)=>(
        <p key={i} style={{ margin:0, fontSize:13, fontWeight:700, color:"#F1F5F9" }}>{p.value}</p>
      ))}
    </div>
  );
}

// ─── KPI Card ─────────────────────────────────────────────────────────────────
function KpiCard({ icon, label, value, sub, color, progress, loading }:{
  icon:string; label:string; value:string|number; sub?:string;
  color:string; progress?:number; loading?:boolean;
}) {
  return (
    <div style={{ background:C.card, borderRadius:16, padding:"18px 20px", boxShadow:"0 1px 3px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.04)", border:`1px solid ${C.border}`, display:"flex", flexDirection:"column", gap:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
          <span style={{ fontSize:10, fontWeight:700, color:C.textMuted, textTransform:"uppercase", letterSpacing:".08em" }}>{label}</span>
          {loading ? <Skeleton h={28} w={60} /> : <span style={{ fontSize:26, fontWeight:800, color:C.text, lineHeight:1 }}>{value}</span>}
          {sub && !loading && <span style={{ fontSize:11, color:C.textSub }}>{sub}</span>}
        </div>
        <div style={{ width:40, height:40, borderRadius:12, background:`${color}18`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, flexShrink:0 }}>{icon}</div>
      </div>
      {progress!==undefined && <ProgressBar value={progress} color={color} />}
    </div>
  );
}

// ─── Tab: Overview ────────────────────────────────────────────────────────────
function TabOverview({ prospects, jobs, loading, navigate }:{
  prospects:Prospect[]; jobs:Job[]; loading:boolean; navigate:(p:string)=>void;
}) {
  const total   = prospects.length;
  const hot     = prospects.filter(p=>p.label==="HOT"||p.stage==="HOT").length;
  const warm    = prospects.filter(p=>p.label==="WARM"||p.stage==="WARM").length;
  const cold    = total-hot-warm;
  const scores  = prospects.map(p=>p.final_scorep.score0);
  const avgSc   = avg(scores);
  const totalSig = prospects.reduce((s,p)=>s+(p.nb_signals_total0),0);
  const confArr = prospects.filter(p=>p.confidence_factor!=null).map(p=>Math.round((p.confidence_factor0)*100));
  const avgConf = avg(confArr);
  const latest  = prospects.map(p=>p.computed_atp.updatedAt).filter(Boolean).sort().at(-1);

  // Commercial Insights
  const insights = useMemo(()=>{
    const list:{type:"success"|"info"|"warning";text:string}[]=[];
    if(!total) return list;
    const topSvcMap:Record<string,number>={};
    prospects.forEach(p=>{ if(p.recommended_service) topSvcMap[p.recommended_service]=(topSvcMap[p.recommended_service]||0)+1; });
    const topSvc = Object.entries(topSvcMap).sort((a,b)=>b[1]-a[1])[0];
    const failedJobs = jobs.filter(j=>j.status==="FAILED").length;
    const warmHighSig = prospects.filter(p=>p.label==="WARM"&&(p.nb_signals_total0)>=5).length;
    if(hot>warm&&hot>cold) list.push({type:"success",text:`HOT pipeline is strong with ${hot} accounts — start immediate outreach on top-ranked accounts.`});
    if(warmHighSig>0) list.push({type:"info",text:`${warmHighSig} WARM account${warmHighSig>1?"s have":" has"} high signal volume. Ideal candidates to push toward HOT.`});
    if(topSvc) list.push({type:"info",text:`Most recommended service this period: "${topSvc[0]}" (${topSvc[1]} prospects).`});
    if(avgSc<40) list.push({type:"warning",text:`Average score is ${avgSc}/100. Prospect quality can be improved by enriching data sources.`});
    if(cold>total*0.5) list.push({type:"warning",text:`${pct(cold,total)} of prospects are COLD. Consider filtering or enriching these accounts.`});
    if(failedJobs>0) list.push({type:"warning",text:`${failedJobs} discovery job${failedJobs>1?"s":""} failed. Review Pipeline tab for errors.`});
    if(warm>hot*2) list.push({type:"info",text:`Several WARM accounts are close to HOT. Prioritize accounts with high signal volume.`});
    return list;
  },[prospects,jobs,total,hot,warm,cold,avgSc]);

  const ISTYLE={
    success:{ bg:"#ECFDF5", border:C.green,   icon:"✅" },
    info:   { bg:C.primaryLight, border:C.primary, icon:"💡" },
    warning:{ bg:C.warmBg, border:C.warm,   icon:"⚠️" },
  };

  const donutData=[
    {name:"HOT", value:hot, color:C.hot},
    {name:"WARM",value:warm,color:C.warm},
    {name:"COLD",value:cold,color:C.cold},
  ].filter(d=>d.value>0);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {/* KPI strip */}
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
        <KpiCard icon="📋" label="Total Prospects" value={total} sub={`${jobs.length} jobs run`} color={C.primary} progress={100} loading={loading} />
        <KpiCard icon="🔥" label="HOT" value={hot} sub={pct(hot,total)} color={C.hot} progress={pctN(hot,total)} loading={loading} />
        <KpiCard icon="🌡️" label="WARM" value={warm} sub={pct(warm,total)} color={C.warm} progress={pctN(warm,total)} loading={loading} />
        <KpiCard icon="❄️" label="COLD" value={cold} sub={pct(cold,total)} color={C.cold} progress={pctN(cold,total)} loading={loading} />
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
        <KpiCard icon="⚡" label="Avg Score" value={avgSc} sub="out of 100" color={scoreColor(avgSc)} progress={avgSc} loading={loading} />
        <KpiCard icon="📡" label="Total Signals" value={fmt(totalSig)} sub="all prospects" color={C.blue} loading={loading} />
        <KpiCard icon="🎯" label="Avg Confidence" value={avgConf>0?`${avgConf}%`:"—"} sub="data quality" color={C.violet} progress={avgConf} loading={loading} />
        <KpiCard icon="📅" label="Latest Report" value={fmtDate(latest)} sub="last generated" color={C.green} loading={loading} />
      </div>

      {/* Overview grid: donut + insights */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1.6fr",gap:16}}>
        {/* Label donut */}
        <Card>
          <SectionTitle title="Label Distribution" />
          {loading ? <Skeleton h={200} /> : total===0 ? <EmptyMini /> : (
            <>
              <div style={{display:"flex",justifyContent:"center"}}>
                <PieChart width={160} height={160}>
                  <Pie data={donutData} cx={75} cy={75} innerRadius={48} outerRadius={75} dataKey="value" paddingAngle={3} strokeWidth={0}>
                    {donutData.map((d,i)=><Cell key={i} fill={d.color}/>)}
                  </Pie>
                </PieChart>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:8,marginTop:8}}>
                {[{label:"HOT",count:hot,color:C.hot,bg:C.hotBg},{label:"WARM",count:warm,color:C.warm,bg:C.warmBg},{label:"COLD",count:cold,color:C.cold,bg:C.coldBg}].map(item=>(
                  <div key={item.label} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",borderRadius:10,background:item.bg}}>
                    <div style={{width:8,height:8,borderRadius:"50%",background:item.color,flexShrink:0}}/>
                    <span style={{fontSize:12,fontWeight:700,color:item.color,width:40}}>{item.label}</span>
                    <div style={{flex:1}}><ProgressBar value={pctN(item.count,total)} color={item.color} height={4}/></div>
                    <span style={{fontSize:13,fontWeight:800,color:C.text,minWidth:22,textAlign:"right"}}>{item.count}</span>
                    <span style={{fontSize:11,color:C.textSub,minWidth:34,textAlign:"right"}}>{pct(item.count,total)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>

        {/* Commercial Insights */}
        <Card>
          <SectionTitle title="Commercial Insights" badge={insights.length>0?`${insights.length} insights`:undefined} />
          {loading ? (
            <div style={{display:"flex",flexDirection:"column",gap:8}}>{[1,2,3].map(i=><Skeleton key={i} h={48}/>)}</div>
          ) : insights.length===0 ? (
            <EmptyMini icon="🧠" text="No insights yet. Launch a discovery to generate intelligence." />
          ) : (
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {insights.map((ins,i)=>{
                const s=ISTYLE[ins.type];
                return (
                  <div key={i} style={{display:"flex",gap:10,alignItems:"flex-start",padding:"12px 14px",borderRadius:12,background:s.bg,border:`1px solid ${s.border}30`}}>
                    <span style={{fontSize:15,flexShrink:0}}>{s.icon}</span>
                    <span style={{fontSize:13,color:C.text,lineHeight:1.55}}>{ins.text}</span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Opportunity matrix quick view */}
      <OpportunityMatrix prospects={prospects} loading={loading} navigate={navigate} />
    </div>
  );
}

// ─── Tab: Scoring ─────────────────────────────────────────────────────────────
function TabScoring({ prospects, loading }:{ prospects:Prospect[]; loading:boolean }) {
  const scores  = prospects.map(p=>p.final_scorep.score0);
  const total   = prospects.length;
  const avgSc   = avg(scores);
  const maxSc   = scores.length ? Math.max(...scores) : 0;
  const minSc   = scores.length ? Math.min(...scores) : 0;
  const medSc   = median(scores);
  const nearHot = prospects.filter(p=>{ const s=p.final_scorep.score0; return s>=60&&s<75; }).length;

  const BUCKETS=[
    {label:"0–25",  min:0, max:25, color:C.cold},
    {label:"26–45", min:26,max:45, color:"#F97316"},
    {label:"46–74", min:46,max:74, color:C.warm},
    {label:"75–100",min:75,max:100,color:C.hot},
  ];
  const buckets=BUCKETS.map(b=>{
    const items=prospects.filter(p=>{ const s=p.final_scorep.score0; return s>=b.min&&s<=b.max; });
    return {...b, count:items.length, pct:pctN(items.length,total)};
  });
  const chartData=buckets.map(b=>({name:b.label,count:b.count}));
  const peak=buckets.reduce((a,b)=>b.count>a.count?b:a,buckets[0]);

  const insight = avgSc>=65
    ? "Strong portfolio — most prospects are in the WARM to HOT range."
    : nearHot>0
    ? `${nearHot} prospect${nearHot>1?"s are":" is"} close to HOT (score 60–74). Prioritize enrichment.`
    : avgSc<35
    ? "Portfolio needs enrichment. Consider adding more data sources."
    : `Most prospects concentrated in the ${peak.label} range.`;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
        {[
          {label:"Average Score", value:avgSc, color:scoreColor(avgSc), progress:avgSc},
          {label:"Highest Score", value:maxSc, color:C.hot,   progress:maxSc},
          {label:"Median Score",  value:medSc, color:C.primary,progress:medSc},
          {label:"Near HOT",      value:nearHot,color:C.warm, progress:pctN(nearHot,total)},
        ].map(k=>(
          <div key={k.label} style={{background:C.card,borderRadius:16,padding:"18px 20px",boxShadow:"0 1px 3px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.04)",border:`1px solid ${C.border}`}}>
            <span style={{fontSize:10,fontWeight:700,color:C.textMuted,textTransform:"uppercase",letterSpacing:".08em",display:"block",marginBottom:6}}>{k.label}</span>
            {loading?<Skeleton h={28} w={60}/>:<span style={{fontSize:26,fontWeight:800,color:C.text,lineHeight:1,display:"block",marginBottom:8}}>{k.value}</span>}
            <ProgressBar value={k.progress} color={k.color}/>
          </div>
        ))}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        {/* Bucket cards */}
        <Card>
          <SectionTitle title="Score Buckets" />
          {loading?<div style={{display:"flex",flexDirection:"column",gap:10}}>{[1,2,3,4].map(i=><Skeleton key={i} h={56}/>)}</div>:total===0?<EmptyMini/>:(
            <div style={{display:"flex",flexDirection:"column",gap:10}}>
              {buckets.map(b=>(
                <div key={b.label} style={{padding:"14px 16px",borderRadius:12,background:`${b.color}08`,border:`1.5px solid ${b.color}25`,position:"relative",overflow:"hidden"}}>
                  <div style={{position:"absolute",top:0,left:0,height:"100%",width:`${b.pct}%`,background:`${b.color}0E`,transition:"width .8s ease"}}/>
                  <div style={{position:"relative",display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
                    <span style={{fontSize:13,fontWeight:700,color:b.color}}>{b.label}</span>
                    <span style={{fontSize:20,fontWeight:800,color:C.text}}>{b.count}</span>
                  </div>
                  <ProgressBar value={b.pct} color={b.color} height={4}/>
                  <span style={{fontSize:11,color:C.textSub,marginTop:4,display:"block"}}>{b.pct}% of total</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Histogram */}
        <Card>
          <SectionTitle title="Score Distribution Chart" />
          {loading?<Skeleton h={240}/>:total===0?<EmptyMini/>:(
            <>
              <ResponsiveContainer width="100%" height={210}>
                <BarChart data={chartData} margin={{top:4,right:0,left:-24,bottom:0}} barCategoryGap="28%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false}/>
                  <XAxis dataKey="name" tick={{fontSize:11,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                  <YAxis tick={{fontSize:11,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                  <Tooltip content={<ChartTooltip/>}/>
                  <Bar dataKey="count" radius={[6,6,0,0]}>
                    {chartData.map((_,i)=><Cell key={i} fill={BUCKETS[i].color}/>)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div style={{marginTop:12,padding:"10px 14px",borderRadius:10,background:C.primaryLight,border:`1px solid ${C.primary}25`,fontSize:12,color:C.primary,fontWeight:600,lineHeight:1.5}}>
                💡 {insight}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

// ─── Tab: Services ────────────────────────────────────────────────────────────
function TabServices({ prospects, loading }:{ prospects:Prospect[]; loading:boolean }) {
  const services = useMemo(()=>{
    const map:Record<string,{count:number;scores:number[];signals:number}>={};
    prospects.forEach(p=>{
      const svc=p.recommended_service; if(!svc) return;
      if(!map[svc]) map[svc]={count:0,scores:[],signals:0};
      map[svc].count++;
      map[svc].scores.push(p.final_scorep.score0);
      map[svc].signals+=p.nb_signals_total0;
    });
    return Object.entries(map)
      .map(([name,v])=>({name,count:v.count,avgScore:avg(v.scores),signals:v.signals}))
      .sort((a,b)=>b.count-a.count).slice(0,10);
  },[prospects]);

  const maxCount = services[0]?.count1;
  const chartData = services.map(s=>({name:s.name.length>16?s.name.slice(0,14)+"…":s.name, count:s.count, avgScore:s.avgScore}));

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {services.length===0&&!loading ? (
        <Card><EmptyMini icon="⚙️" text="No service recommendations in current data."/></Card>
      ):(
        <>
          <div style={{display:"grid",gridTemplateColumns:"1.2fr 1fr",gap:16}}>
            {/* Ranking list */}
            <Card>
              <SectionTitle title="Service Ranking" badge={`${services.length} services`}/>
              {loading?<div style={{display:"flex",flexDirection:"column",gap:8}}>{[1,2,3,4].map(i=><Skeleton key={i} h={60}/>)}</div>:(
                <div style={{display:"flex",flexDirection:"column",gap:10}}>
                  {services.map((svc,idx)=>(
                    <div key={svc.name} style={{padding:"12px 16px",borderRadius:12,border:`1px solid ${C.border}`,background:idx===0?C.primaryLight:C.card,display:"flex",flexDirection:"column",gap:6}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <div style={{display:"flex",alignItems:"center",gap:8}}>
                          <span style={{width:22,height:22,borderRadius:6,background:idx===0?C.primary:"#E2E8F0",color:idx===0?"#fff":C.textSub,display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:800,flexShrink:0}}>{idx+1}</span>
                          <span style={{fontSize:13,fontWeight:700,color:idx===0?C.primary:C.text}}>{svc.name}</span>
                        </div>
                        <div style={{display:"flex",gap:8}}>
                          <span style={{fontSize:11,fontWeight:600,color:C.textSub,background:"#F1F5F9",borderRadius:6,padding:"2px 7px"}}>avg {svc.avgScore}</span>
                          <span style={{fontSize:12,fontWeight:800,color:idx===0?C.primary:C.textSub}}>{svc.count} co.</span>
                        </div>
                      </div>
                      <ProgressBar value={(svc.count/maxCount)*100} color={idx===0?C.primary:`${C.primary}55`}/>
                      {svc.signals>0&&<span style={{fontSize:11,color:C.textSub}}>⚡ {fmt(svc.signals)} total signals</span>}
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* Chart */}
            <Card>
              <SectionTitle title="Prospects per Service"/>
              {loading?<Skeleton h={300}/>:(
                <ResponsiveContainer width="100%" height={320}>
                  <BarChart data={chartData} layout="vertical" margin={{top:4,right:16,left:4,bottom:0}} barCategoryGap="25%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" horizontal={false}/>
                    <XAxis type="number" tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                    <YAxis type="category" dataKey="name" tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false} width={100}/>
                    <Tooltip content={<ChartTooltip/>}/>
                    <Bar dataKey="count" fill={C.primary} radius={[0,6,6,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab: Clusters ────────────────────────────────────────────────────────────
function TabClusters({ prospects, loading }:{ prospects:Prospect[]; loading:boolean }) {
  const clusters = useMemo(()=>{
    const map:Record<string,{count:number;scores:number[];hot:number;warm:number}>={};
    prospects.forEach(p=>{
      const cl=p.cluster_label"Uncategorized";
      if(!map[cl]) map[cl]={count:0,scores:[],hot:0,warm:0};
      map[cl].count++;
      map[cl].scores.push(p.final_scorep.score0);
      if(p.label==="HOT") map[cl].hot++;
      if(p.label==="WARM") map[cl].warm++;
    });
    return Object.entries(map)
      .map(([name,v])=>({name,count:v.count,avgScore:avg(v.scores),hot:v.hot,warm:v.warm}))
      .sort((a,b)=>b.avgScore-a.avgScore).slice(0,10);
  },[prospects]);

  const PALETTE=["#6254E8","#7C3AED","#0EA5E9","#10B981","#F59E0B","#EF4444","#8B5CF6","#06B6D4","#EC4899","#14B8A6"];
  const chartData=clusters.map(c=>({name:c.name.length>14?c.name.slice(0,12)+"…":c.name,count:c.count,avgScore:c.avgScore}));
  const maxCount=clusters[0]?.count1;

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {clusters.length===0&&!loading?(
        <Card><EmptyMini icon="🧩" text="No cluster data available."/></Card>
      ):(
        <>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:12}}>
            {loading?[1,2,3,4,5,6].map(i=><Skeleton key={i} h={100} r={16}/>):
            clusters.slice(0,6).map((cl,idx)=>(
              <div key={cl.name} style={{padding:"16px 18px",borderRadius:14,border:`1.5px solid ${PALETTE[idx%PALETTE.length]}20`,background:`${PALETTE[idx%PALETTE.length]}07`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                  <span style={{fontSize:12,fontWeight:700,color:PALETTE[idx%PALETTE.length],maxWidth:"75%",lineHeight:1.3}}>{cl.name}</span>
                  <span style={{fontSize:22,fontWeight:800,color:C.text}}>{cl.count}</span>
                </div>
                <ProgressBar value={(cl.count/maxCount)*100} color={PALETTE[idx%PALETTE.length]} height={4}/>
                <div style={{display:"flex",justifyContent:"space-between",marginTop:8}}>
                  <span style={{fontSize:11,color:C.textSub}}>Avg <strong style={{color:C.text}}>{cl.avgScore}</strong></span>
                  <div style={{display:"flex",gap:6}}>
                    {cl.hot>0&&<span style={{fontSize:10,fontWeight:700,color:C.hot}}>🔥{cl.hot}</span>}
                    {cl.warm>0&&<span style={{fontSize:10,fontWeight:700,color:C.warm}}>🌡{cl.warm}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
            <Card>
              <SectionTitle title="Cluster Score Ranking"/>
              {loading?<Skeleton h={260}/>:(
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData} margin={{top:4,right:0,left:-24,bottom:0}} barCategoryGap="25%">
                    <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false}/>
                    <XAxis dataKey="name" tick={{fontSize:9,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                    <YAxis tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                    <Tooltip content={<ChartTooltip/>}/>
                    <Bar dataKey="avgScore" radius={[6,6,0,0]}>
                      {chartData.map((_,i)=><Cell key={i} fill={PALETTE[i%PALETTE.length]}/>)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </Card>

            <Card>
              <SectionTitle title="Cluster Size"/>
              {loading?<Skeleton h={260}/>:(
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {clusters.map((cl,idx)=>(
                    <div key={cl.name} style={{display:"flex",alignItems:"center",gap:10}}>
                      <span style={{fontSize:11,fontWeight:700,color:C.textMuted,width:16}}>#{idx+1}</span>
                      <span style={{fontSize:12,fontWeight:600,color:C.text,flex:1,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{cl.name}</span>
                      <div style={{width:120}}><ProgressBar value={(cl.count/maxCount)*100} color={PALETTE[idx%PALETTE.length]} height={5}/></div>
                      <span style={{fontSize:12,fontWeight:700,color:C.text,minWidth:20,textAlign:"right"}}>{cl.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab: Markets ─────────────────────────────────────────────────────────────
function TabMarkets({ prospects, loading }:{ prospects:Prospect[]; loading:boolean }) {
  function buildRank(key:(p:Prospect)=>string) {
    const map:Record<string,{count:number;scores:number[]}>={};
    prospects.forEach(p=>{ const k=key(p)||"Unknown"; if(!map[k]) map[k]={count:0,scores:[]}; map[k].count++; map[k].scores.push(p.final_scorep.score0); });
    return Object.entries(map).map(([name,v])=>({name,count:v.count,avgScore:avg(v.scores)})).sort((a,b)=>b.count-a.count).slice(0,8);
  }
  const countries = useMemo(()=>buildRank(p=>p.country),[prospects]);
  const sectors   = useMemo(()=>buildRank(p=>p.industry||p.sector||"Other"),[prospects]);
  const maxC=countries[0]?.count1;
  const maxS=sectors[0]?.count1;

  function RankCol({data,max,color,title}:{data:typeof countries;max:number;color:string;title:string}) {
    return (
      <Card>
        <SectionTitle title={title} badge={`${data.length} entries`}/>
        {loading?<Skeleton h={280}/>:data.length===0?<EmptyMini/>:(
          <>
            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              {data.map((item,idx)=>(
                <div key={item.name}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:5}}>
                    <div style={{display:"flex",alignItems:"center",gap:8}}>
                      <span style={{fontSize:11,fontWeight:700,color:C.textMuted,width:18}}>#{idx+1}</span>
                      <span style={{fontSize:13,fontWeight:600,color:C.text}}>{item.name}</span>
                    </div>
                    <div style={{display:"flex",gap:10}}>
                      <span style={{fontSize:11,color:C.textSub}}>avg {item.avgScore}</span>
                      <span style={{fontSize:13,fontWeight:800,color:C.text}}>{item.count}</span>
                    </div>
                  </div>
                  <ProgressBar value={(item.count/max)*100} color={color} height={5}/>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>
    );
  }

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
        <RankCol data={countries} max={maxC} color={C.primary} title="Top Countries"/>
        <RankCol data={sectors}   max={maxS} color={C.blue}    title="Top Sectors"/>
      </div>

      {/* Combined chart */}
      {!loading&&(countries.length>0||sectors.length>0)&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
          <Card>
            <SectionTitle title="Prospects by Country"/>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={countries.slice(0,7).map(c=>({name:c.name,count:c.count}))} margin={{top:4,right:0,left:-24,bottom:0}} barCategoryGap="25%">
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false}/>
                <XAxis dataKey="name" tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                <Tooltip content={<ChartTooltip/>}/>
                <Bar dataKey="count" fill={C.primary} radius={[6,6,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </Card>
          <Card>
            <SectionTitle title="Prospects by Sector"/>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={sectors.slice(0,7).map(s=>({name:s.name.length>10?s.name.slice(0,9)+"…":s.name,count:s.count}))} margin={{top:4,right:0,left:-24,bottom:0}} barCategoryGap="25%">
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false}/>
                <XAxis dataKey="name" tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false}/>
                <Tooltip content={<ChartTooltip/>}/>
                <Bar dataKey="count" fill={C.blue} radius={[6,6,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      )}
    </div>
  );
}

// ─── Opportunity Matrix (shared) ──────────────────────────────────────────────
function OpportunityMatrix({ prospects, loading, navigate }:{
  prospects:Prospect[]; loading:boolean; navigate:(p:string)=>void;
}) {
  const hasConf = prospects.some(p=>p.confidence_factor!=null);
  const avgSigThreshold = useMemo(()=>Math.max(1,Math.round(prospects.reduce((s,p)=>s+(p.nb_signals_total0),0)/(prospects.length||1))),[prospects]);

  const scatterData = useMemo(()=>prospects.map(p=>({
    name:p.company, id:p.company_id,
    x:Math.round((p.confidence_factor0.5)*100),
    y:p.final_scorep.score0,
    z:Math.max(4,(p.nb_signals_total1)*2),
    label:p.label,
  })),[prospects]);

  const quadrants = useMemo(()=>{
    const HIGH=75, SIG=avgSigThreshold;
    const hi  = prospects.filter(p=>(p.final_scorep.score0)>=HIGH&&(p.nb_signals_total0)>=SIG);
    const near= prospects.filter(p=>{ const s=p.final_scorep.score0; return s>=55&&s<HIGH&&(p.nb_signals_total0)>=SIG; });
    const enr = prospects.filter(p=>(p.final_scorep.score0)>=50&&(p.nb_signals_total0)<SIG);
    const mon = prospects.filter(p=>(p.final_scorep.score0)<50);
    return {hi,near,enr,mon};
  },[prospects,avgSigThreshold]);

  const QUADS=[
    {key:"hi"  as const, label:"🚀 High Priority", desc:"Close now",  color:C.hot,  bg:C.hotBg},
    {key:"near"as const, label:"🌡 Near HOT",      desc:"Push hard",  color:C.warm, bg:C.warmBg},
    {key:"enr" as const, label:"⚡ Needs Enrichment",desc:"Add data", color:C.blue, bg:"#EFF9FF"},
    {key:"mon" as const, label:"💤 Monitor Later",  desc:"Low priority",color:C.cold,bg:C.coldBg},
  ];

  return (
    <Card>
      <SectionTitle title="Opportunity Matrix" sub="Prioritize your commercial actions"/>
      {loading?<Skeleton h={260}/>:prospects.length===0?<EmptyMini/>:(
        <>
          {hasConf&&scatterData.length>0?(
            <ResponsiveContainer width="100%" height={260}>
              <ScatterChart margin={{top:10,right:10,bottom:20,left:0}}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9"/>
                <XAxis type="number" dataKey="x" name="Confidence" domain={[0,100]} tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false} label={{value:"Confidence (%)",position:"insideBottom",offset:-10,fill:C.textSub,fontSize:11}}/>
                <YAxis type="number" dataKey="y" name="Score" domain={[0,100]} tick={{fontSize:10,fill:C.textMuted}} axisLine={false} tickLine={false} label={{value:"Score",angle:-90,position:"insideLeft",fill:C.textSub,fontSize:11}}/>
                <ZAxis type="number" dataKey="z" range={[30,200]}/>
                <Tooltip cursor={{strokeDasharray:"3 3"}} content={({active,payload})=>{
                  if(!active||!payload?.length) return null;
                  const d=payload[0].payload;
                  return <div style={{background:"#1E293B",borderRadius:8,padding:"8px 12px"}}><p style={{margin:0,fontSize:12,fontWeight:700,color:"#F1F5F9"}}>{d.name}</p><p style={{margin:0,fontSize:11,color:labelColor(d.label)}}>Score:{d.y} | Conf:{d.x}%</p></div>;
                }}/>
                <Scatter data={scatterData} fill={C.primary}>
                  {scatterData.map((d,i)=><Cell key={i} fill={labelColor(d.label)} fillOpacity={.7}/>)}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
          ):(
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
              {QUADS.map(q=>{
                const items=quadrants[q.key].slice(0,3);
                return (
                  <div key={q.key} style={{padding:"16px 18px",borderRadius:14,background:q.bg,border:`1.5px solid ${q.color}25`}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:8}}>
                      <div>
                        <div style={{fontSize:13,fontWeight:800,color:q.color,marginBottom:2}}>{q.label}</div>
                        <div style={{fontSize:11,color:C.textSub}}>{q.desc}</div>
                      </div>
                      <span style={{fontSize:26,fontWeight:800,color:C.text}}>{quadrants[q.key].length}</span>
                    </div>
                    {items.map(p=>(
                      <div key={p.id} onClick={()=>navigate(`/company/${p.company_id}/report`)} style={{fontSize:11,color:C.primary,fontWeight:600,cursor:"pointer",padding:"3px 0",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>
                        → {p.company}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </Card>
  );
}

// ─── Tab: Pipeline ────────────────────────────────────────────────────────────
function TabPipeline({ jobs, loading }:{ jobs:Job[]; loading:boolean }) {
  const total   = jobs.length;
  const done    = jobs.filter(j=>j.status==="DONE").length;
  const failed  = jobs.filter(j=>j.status==="FAILED").length;
  const running = jobs.filter(j=>j.status==="RUNNING").length;
  const pending = jobs.filter(j=>j.status==="PENDING").length;
  const rate    = total?Math.round((done/total)*100):0;
  const durations=jobs.filter(j=>j.duration_s).map(j=>j.duration_s!);
  const avgDur  = durations.length?Math.round(durations.reduce((s,v)=>s+v,0)/durations.length):null;
  const recentFailed=jobs.filter(j=>j.status==="FAILED").slice(0,5);

  const STATUS_COLORS:Record<string,string>={DONE:C.green,FAILED:C.hot,RUNNING:C.warm,PENDING:C.blue};

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      {!loading&&total===0?(
        <Card><EmptyMini icon="⚡" text="No discovery jobs found. Launch a discovery to see pipeline health."/></Card>
      ):(
        <>
          {/* Status KPIs */}
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12}}>
            {[
              {label:"Total Jobs",value:total, color:C.primary},
              {label:"Completed", value:done,  color:C.green},
              {label:"Failed",    value:failed, color:C.hot},
              {label:"Running",   value:running+pending, color:C.warm},
            ].map(k=>(
              <div key={k.label} style={{background:C.card,borderRadius:16,padding:"18px 20px",boxShadow:"0 1px 3px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.04)",border:`1px solid ${C.border}`,textAlign:"center"}}>
                {loading?<Skeleton h={24} w={40} r={8}/>:<span style={{fontSize:28,fontWeight:800,color:k.color,display:"block"}}>{k.value}</span>}
                <span style={{fontSize:11,fontWeight:700,color:C.textSub,textTransform:"uppercase",letterSpacing:".06em"}}>{k.label}</span>
              </div>
            ))}
          </div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
            {/* Health card */}
            <Card>
              <SectionTitle title="Pipeline Health"/>
              {loading?<Skeleton h={160}/>:(
                <>
                  <div style={{marginBottom:16}}>
                    <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                      <span style={{fontSize:13,fontWeight:600,color:C.textSub}}>Success Rate</span>
                      <span style={{fontSize:20,fontWeight:800,color:rate>=80?C.green:rate>=50?C.warm:C.hot}}>{rate}%</span>
                    </div>
                    <ProgressBar value={rate} color={rate>=80?C.green:rate>=50?C.warm:C.hot} height={8}/>
                  </div>
                  {avgDur!==null&&(
                    <div style={{padding:"10px 14px",borderRadius:10,background:"#F8FAFC",border:`1px solid ${C.border}`,display:"flex",justifyContent:"space-between"}}>
                      <span style={{fontSize:13,color:C.textSub}}>Avg Duration</span>
                      <span style={{fontSize:14,fontWeight:700,color:C.text}}>{avgDur}s</span>
                    </div>
                  )}
                  <div style={{marginTop:16,display:"flex",flexDirection:"column",gap:8}}>
                    {[
                      {status:"DONE",   count:done,    pct:pctN(done,total)},
                      {status:"FAILED", count:failed,  pct:pctN(failed,total)},
                      {status:"RUNNING",count:running, pct:pctN(running,total)},
                      {status:"PENDING",count:pending, pct:pctN(pending,total)},
                    ].filter(s=>s.count>0).map(s=>(
                      <div key={s.status} style={{display:"flex",alignItems:"center",gap:10}}>
                        <div style={{width:8,height:8,borderRadius:"50%",background:STATUS_COLORS[s.status]C.textMuted,flexShrink:0}}/>
                        <span style={{fontSize:12,fontWeight:600,color:C.textSub,width:72}}>{s.status}</span>
                        <div style={{flex:1}}><ProgressBar value={s.pct} color={STATUS_COLORS[s.status]C.textMuted} height={4}/></div>
                        <span style={{fontSize:12,fontWeight:700,color:C.text,minWidth:22,textAlign:"right"}}>{s.count}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>

            {/* Recent failures */}
            <Card>
              <SectionTitle title="Recent Failures" badge={recentFailed.length>0?`${recentFailed.length}`:undefined}/>
              {loading?<Skeleton h={160}/>:recentFailed.length===0?(
                <div style={{textAlign:"center",padding:"32px 0"}}>
                  <div style={{fontSize:28,marginBottom:8}}>✅</div>
                  <span style={{fontSize:13,color:C.textSub}}>No failures — pipeline is healthy.</span>
                </div>
              ):(
                <div style={{display:"flex",flexDirection:"column",gap:8}}>
                  {recentFailed.map(j=>(
                    <div key={j.id} style={{padding:"10px 14px",borderRadius:10,background:C.hotBg,border:`1px solid ${C.hot}20`}}>
                      <div style={{fontSize:12,fontWeight:700,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{j.url}</div>
                      {j.error&&<div style={{fontSize:11,color:C.hot,marginTop:2}}>{j.error.slice(0,90)}</div>}
                      <div style={{fontSize:10,color:C.textMuted,marginTop:2}}>{fmtDate(j.created_at)}</div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

// ─── Tab: Recent Reports ──────────────────────────────────────────────────────
function TabRecent({ prospects, loading, navigate }:{
  prospects:Prospect[]; loading:boolean; navigate:(p:string)=>void;
}) {
  const recent = useMemo(()=>
    [...prospects]
      .filter(p=>p.computed_at||p.updatedAt)
      .sort((a,b)=>new Date(b.computed_atb.updatedAt).getTime()-new Date(a.computed_ata.updatedAt).getTime())
      .slice(0,10)
  ,[prospects]);

  return (
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <Card>
        <SectionTitle title="Recent Generated Reports" sub="Latest company analysis reports" badge={recent.length>0?`Last ${recent.length}`:undefined}/>
        {loading?<div style={{display:"flex",flexDirection:"column",gap:10}}>{[1,2,3,4,5].map(i=><Skeleton key={i} h={56}/>)}</div>:recent.length===0?(
          <EmptyMini icon="📄" text="No reports generated yet. Launch a discovery to create your first report."/>
        ):(
          <div style={{display:"flex",flexDirection:"column",gap:8}}>
            {recent.map((p,idx)=>(
              <div key={p.id} style={{display:"flex",alignItems:"center",gap:14,padding:"12px 16px",borderRadius:13,border:`1px solid ${C.border}`,cursor:"pointer",transition:"all .15s"}}
                onClick={()=>navigate(`/company/${p.company_id}/report`)}
                onMouseEnter={e=>{(e.currentTarget as HTMLDivElement).style.borderColor=C.primary;(e.currentTarget as HTMLDivElement).style.background=C.primaryLight;}}
                onMouseLeave={e=>{(e.currentTarget as HTMLDivElement).style.borderColor=C.border;(e.currentTarget as HTMLDivElement).style.background="transparent";}}>
                <span style={{fontSize:11,fontWeight:700,color:C.textMuted,width:22,flexShrink:0}}>#{idx+1}</span>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{fontSize:13,fontWeight:700,color:C.text,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{p.company}</div>
                  <div style={{fontSize:11,color:C.textSub}}>{fmtDate(p.computed_atp.updatedAt)}</div>
                </div>
                <span style={{fontSize:11,fontWeight:800,color:labelColor(p.label),background:labelBg(p.label),padding:"3px 10px",borderRadius:20,flexShrink:0}}>{p.labelp.stage}</span>
                <span style={{fontSize:15,fontWeight:800,color:scoreColor(p.final_scorep.score0),flexShrink:0}}>{p.final_scorep.score0}</span>
                <span style={{fontSize:11,color:C.primary,fontWeight:700,flexShrink:0}}>Open →</span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Hero ─────────────────────────────────────────────────────────────────────
function Hero({ prospects, jobs, loading, navigate }:{
  prospects:Prospect[]; jobs:Job[]; loading:boolean; navigate:(p:string)=>void;
}) {
  const total   = prospects.length;
  const scores  = prospects.map(p=>p.final_scorep.score0);
  const avgSc   = avg(scores);
  const latest  = prospects.map(p=>p.computed_atp.updatedAt).filter(Boolean).sort().at(-1);
  const topSvc  = (() => {
    const map:Record<string,number>={};
    prospects.forEach(p=>{ if(p.recommended_service) map[p.recommended_service]=(map[p.recommended_service]||0)+1; });
    return Object.entries(map).sort((a,b)=>b[1]-a[1])[0]?.[0]"—";
  })();
  const successRate = jobs.length ? Math.round((jobs.filter(j=>j.status==="DONE").length/jobs.length)*100) : null;

  return (
    <div style={{ background:"linear-gradient(135deg,#6254E8 0%,#7C3AED 55%,#9333EA 100%)", borderRadius:24, padding:"34px 40px", marginBottom:24, position:"relative", overflow:"hidden", boxShadow:"0 12px 48px rgba(98,84,232,.28)" }}>
      <div style={{position:"absolute",top:-50,right:-50,width:220,height:220,borderRadius:"50%",background:"rgba(255,255,255,.06)"}}/>
      <div style={{position:"absolute",bottom:-70,right:100,width:300,height:300,borderRadius:"50%",background:"rgba(255,255,255,.04)"}}/>
      <div style={{position:"relative",display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:24,flexWrap:"wrap"}}>
        <div>
          <div style={{fontSize:10,fontWeight:700,color:"rgba(255,255,255,.55)",textTransform:"uppercase",letterSpacing:".14em",marginBottom:8}}>BI Command Center</div>
          <h1 style={{fontSize:28,fontWeight:900,color:"#fff",margin:"0 0 6px",lineHeight:1.15}}>Business Intelligence Reports</h1>
          <p style={{color:"rgba(255,255,255,.7)",fontSize:13,margin:"0 0 22px",maxWidth:480,lineHeight:1.65}}>
            Analyze prospect quality, scoring patterns, recommended services, clusters and commercial opportunities.
          </p>
          <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
            <button onClick={()=>navigate("/new-discovery")} style={{background:"#fff",color:C.primary,border:"none",borderRadius:10,padding:"10px 20px",fontWeight:800,cursor:"pointer",fontSize:13,boxShadow:"0 2px 12px rgba(0,0,0,.15)"}}>🚀 Launch New Discovery</button>
            <button onClick={()=>navigate("/prospects")} style={{background:"rgba(255,255,255,.14)",color:"#fff",border:"1.5px solid rgba(255,255,255,.28)",borderRadius:10,padding:"10px 20px",fontWeight:700,cursor:"pointer",fontSize:13,backdropFilter:"blur(8px)"}}>Browse Prospects</button>
          </div>
        </div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {[
            {label:"Total Prospects", value:loading?"…":String(total)},
            {label:"Avg Score",       value:loading?"…":String(avgSc)},
            {label:"Top Service",     value:loading?"…":topSvc.length>14?topSvc.slice(0,12)+"…":topSvc},
            {label:"Latest Report",   value:loading?"…":fmtDate(latest)},
            ...(successRate!==null?[{label:"Pipeline Health",value:loading?"…":`${successRate}% OK`}]:[]),
          ].map(stat=>(
            <div key={stat.label} style={{background:"rgba(255,255,255,.12)",backdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,.2)",borderRadius:12,padding:"12px 16px",minWidth:108}}>
              <div style={{fontSize:17,fontWeight:800,color:"#fff",lineHeight:1}}>{stat.value}</div>
              <div style={{fontSize:10,color:"rgba(255,255,255,.6)",marginTop:4}}>{stat.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function Reports() {
  const navigate = useNavigate();
  const { prospects, loading, error, refresh } = useProspects();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [jobsLoading, setJobsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("overview");

  const loadJobs = useCallback(async () => {
    setJobsLoading(true);
    try { setJobs(await discoveryService.listJobs({ limit:50 })); }
    catch { setJobs([]); }
    finally { setJobsLoading(false); }
  }, []);

  useEffect(() => { loadJobs(); }, [loadJobs]);

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="cf-reports-page" style={{ background:C.bg, minHeight:"100vh", fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif" }}>
      <style>{`@keyframes shimmer{0%,100%{background-position:200% 0}50%{background-position:0 0}} @keyframes spin{to{transform:rotate(360deg)}}`}</style>
      <div style={{ maxWidth:1100, margin:"0 auto", padding:"40px 24px", display:"flex", flexDirection:"column", alignItems:"center", gap:24 }}>
        <div style={{ width:40, height:40, border:`3px solid ${C.primaryLight}`, borderTop:`3px solid ${C.primary}`, borderRadius:"50%", animation:"spin 1s linear infinite" }}/>
        <p style={{ color:C.textSub, fontWeight:600 }}>Loading business intelligence reports…</p>
        <div style={{ width:"100%", display:"flex", flexDirection:"column", gap:12 }}>
          <Skeleton h={160} r={24}/><div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12 }}>{[1,2,3,4].map(i=><Skeleton key={i} h={96} r={16}/>)}</div><Skeleton h={280} r={18}/>
        </div>
      </div>
    </div>
  );

  // ── Error ────────────────────────────────────────────────────────────────
  if (error) return (
    <div style={{ background:C.bg, minHeight:"100vh", fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div style={{ textAlign:"center", padding:40 }}>
        <div style={{ fontSize:40, marginBottom:12 }}>⚠️</div>
        <h3 style={{ color:C.text, marginBottom:8 }}>Failed to load BI data</h3>
        <p style={{ color:C.textSub, marginBottom:20, maxWidth:360 }}>{error}</p>
        <button onClick={refresh} style={{ background:C.primary, color:"#fff", border:"none", borderRadius:10, padding:"10px 24px", fontWeight:700, cursor:"pointer", fontSize:14 }}>Retry</button>
      </div>
    </div>
  );

  // ── Empty ────────────────────────────────────────────────────────────────
  if (!loading && prospects.length===0 && jobs.length===0) return (
    <div style={{ background:C.bg, minHeight:"100vh", fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif", display:"flex", alignItems:"center", justifyContent:"center" }}>
      <style>{`@keyframes shimmer{0%,100%{background-position:200% 0}50%{background-position:0 0}}`}</style>
      <div style={{ textAlign:"center", padding:40, maxWidth:480 }}>
        <div style={{ fontSize:56, marginBottom:16 }}>📊</div>
        <h2 style={{ fontSize:24, fontWeight:800, color:C.text, marginBottom:10 }}>No BI data yet</h2>
        <p style={{ color:C.textSub, marginBottom:28, lineHeight:1.6 }}>Launch your first discovery to generate analytics and company intelligence reports.</p>
        <div style={{ display:"flex", gap:12, justifyContent:"center" }}>
          <button onClick={()=>navigate("/new-discovery")} style={{ background:C.primary, color:"#fff", border:"none", borderRadius:10, padding:"12px 24px", fontWeight:700, cursor:"pointer", fontSize:14 }}>🚀 Launch New Discovery</button>
          <button onClick={()=>navigate("/history")} style={{ background:"transparent", color:C.primary, border:`1.5px solid ${C.primary}`, borderRadius:10, padding:"12px 24px", fontWeight:700, cursor:"pointer", fontSize:14 }}>View History</button>
        </div>
      </div>
    </div>
  );

  // ── Full page ────────────────────────────────────────────────────────────
  return (
    <div style={{ background:C.bg, minHeight:"100vh", fontFamily:"'DM Sans','Segoe UI',system-ui,sans-serif" }}>
      <style>{`@keyframes shimmer{0%,100%{background-position:200% 0}50%{background-position:0 0}} @keyframes fadeUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}} .bi-tab-content{animation:fadeUp .3s ease both}`}</style>
      <div style={{ maxWidth:1100, margin:"0 auto", padding:"28px 24px 60px" }}>

        <Hero prospects={prospects} jobs={jobs} loading={loading} navigate={navigate}/>

        {/* Tab Navigation */}
        <div style={{ background:C.card, borderRadius:16, padding:"6px 8px", marginBottom:20, display:"inline-flex", gap:4, boxShadow:"0 1px 3px rgba(0,0,0,.06),0 4px 16px rgba(0,0,0,.04)", border:`1px solid ${C.border}` }}>
          {TABS.map(tab=>{
            const isActive = activeTab===tab.id;
            return (
              <button key={tab.id} onClick={()=>setActiveTab(tab.id)} style={{
                background:isActive?C.primary:"transparent",
                color:isActive?"#fff":C.textSub,
                border:"none", borderRadius:10,
                padding:"8px 16px", fontWeight:isActive?700:500,
                cursor:"pointer", fontSize:13,
                transition:"all .18s",
                display:"flex", alignItems:"center", gap:6,
              }}>
                <span style={{fontSize:14}}>{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab content */}
        <div className="bi-tab-content" key={activeTab}>
          {activeTab==="overview"  && <TabOverview
      prospects={prospects} jobs={jobs} loading={loading} navigate={navigate}/>}
          {activeTab==="scoring"   && <TabScoring
      prospects={prospects} loading={loading}/>}
          {activeTab==="services"  && <TabServices
      prospects={prospects} loading={loading}/>}
          {activeTab==="clusters"  && <TabClusters
      prospects={prospects} loading={loading}/>}
          {activeTab==="markets"   && <TabMarkets
      prospects={prospects} loading={loading}/>}
          {activeTab==="pipeline"  && <TabPipeline
      jobs={jobs} loading={jobsLoading}/>}
          {activeTab==="recent"    && <TabRecent
      prospects={prospects} loading={loading} navigate={navigate}/>}
        </div>

      </div>
    </div>
  );
}