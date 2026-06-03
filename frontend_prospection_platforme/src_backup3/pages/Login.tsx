import React from "react";
import {
  Box, Button, Stack, TextField, Typography, Alert, InputAdornment, IconButton,
} from "@mui/material";
import EmailOutlinedIcon from "@mui/icons-material/EmailOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import AutoAwesomeIcon from "@mui/icons-material/AutoAwesome";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/auth.service";
import confolineLogo from "../assets/confoline_logo_real.jpg";

const BlobStyles = `
  /* ── Blobs ── */
  @keyframes blobA {
    0%   { transform: translate(0px, 0px) ?? scale(1) ?? rotate(0deg); }
    20%  { transform: translate(40px,-35px) scale(1.08) rotate(15deg); }
    45%  { transform: translate(-20px,50px) scale(0.94) rotate(-8deg); }
    70%  { transform: translate(55px, 20px) scale(1.05) rotate(20deg); }
    100% { transform: translate(0px, 0px) ?? scale(1) ?? rotate(0deg); }
  }
  @keyframes blobB {
    0%   { transform: translate(0px,  0px) ?? scale(1) ?? rotate(0deg); }
    25%  { transform: translate(-45px,30px) ?? scale(1.10) rotate(-18deg); }
    55%  { transform: translate(30px,-45px) ?? scale(0.92) rotate(12deg); }
    80%  { transform: translate(-20px,20px) ?? scale(1.06) rotate(-6deg); }
    100% { transform: translate(0px,  0px) ?? scale(1) ?? rotate(0deg); }
  }
  @keyframes blobC {
    0%   { transform: translate(0px, 0px) ?? scale(1) ?? rotate(0deg); }
    35%  { transform: translate(25px,35px) scale(1.12) rotate(22deg); }
    65%  { transform: translate(-30px,10px)scale(0.90) rotate(-14deg); }
    100% { transform: translate(0px, 0px) ?? scale(1) ?? rotate(0deg); }
  }
  @keyframes blobD {
    0%   { transform: translate(0px,0px) ?? scale(1); opacity:0.5; }
    30%  { transform: translate(20px,-20px) scale(1.15); opacity:0.8; }
    60%  { transform: translate(-15px,25px) scale(0.88); opacity:0.4; }
    100% { transform: translate(0px,0px) ?? scale(1); opacity:0.5; }
  }

  /* ── Gradient shift on the panel ── */
  @keyframes gradientShift {
    0%   { background-position: 0% 50%; }
    50%  { background-position: 100% 50%; }
    100% { background-position: 0% 50%; }
  }

  /* ── Shimmer sweep ── */
  @keyframes shimmerSweep {
    0%   { transform: translateX(-120%) skewX(-15deg); }
    100% { transform: translateX(220%) skewX(-15deg); }
  }

  /* ── Particles float up ── */
  @keyframes particleRise {
    0%   { transform: translateY(0) scale(1); opacity: 0.7; }
    100% { transform: translateY(-120px) scale(0.3); opacity: 0; }
  }

  /* ── Dot pulse ring ── */
  @keyframes ringPulse {
    0%   { transform: scale(1);   opacity: 0.8; }
    100% { transform: scale(2.5); opacity: 0; }
  }

  /* ── Fade up entrance ── */
  @keyframes fadeUp {
    from { opacity:0; transform:translateY(24px); }
    to   { opacity:1; transform:translateY(0); }
  }

  /* ── Gold dot ── */
  @keyframes goldPulse {
    0%,100% { opacity:0.7; transform:scale(1); box-shadow:0 2px 8px rgba(255,159,10,0.5); }
    50%     { opacity:1;   transform:scale(1.2); box-shadow:0 2px 16px rgba(255,159,10,0.9); }
  }

  /* ── Feature pill hover ── */
  .feature-pill { transition: transform 0.25s ease, background 0.25s ease; }
  .feature-pill:hover { transform: translateX(6px); background: rgba(255,255,255,0.22) !important; }

  .fade-up-1 { animation: fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both; animation-delay:0.1s; }
  .fade-up-2 { animation: fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both; animation-delay:0.28s; }
  .fade-up-3 { animation: fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both; animation-delay:0.46s; }
  .fade-up-4 { animation: fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both; animation-delay:0.64s; }
  .fade-up-5 { animation: fadeUp 0.7s cubic-bezier(0.22,1,0.36,1) both; animation-delay:0.82s; }
`;

const FEATURES = [
  "Pipeline B2B 6 phases automatisé",
  "Scraping intelligent temps réel",
  "Analytics & scoring avancés",
];

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("admin@b2b.io");
  const [password, setPassword] = React.useState("admin1234");
  const [showPwd, setShowPwd] = React.useState(false);
  const [error, setError] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await authService.login({ email, password });
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(err?.message ?? "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const inputSx = {
    "& .MuiOutlinedInput-root": {
      background: "#F9FAFB",
      borderRadius: "12px",
      fontSize: 14,
      color: "#111827",
      "& fieldset": { borderColor: "rgba(0,0,0,0.1)" },
      "&:hover fieldset": { borderColor: "#6B5CE7" },
      "&.Mui-focused fieldset": { borderColor: "#6B5CE7", borderWidth: 2 },
    },
    "& .MuiInputLabel-root": { fontSize: 13, fontWeight: 600, color: "#6B7280" },
    "& .MuiInputLabel-root.Mui-focused": { color: "#6B5CE7" },
  };

  return (
    <>
      <style>{BlobStyles}</style>
      <Box sx={{ minHeight: "100vh", display: "flex", background: "#F4F5F9", overflow: "hidden" }}>

        {/* ══ LEFT — Brand panel ══ */}
        <Box sx={{
          display: { xs: "none", md: "flex" },
          flex: 1,
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(-45deg, #22D3EE, #4F8EF7, #6B5CE7, #5B47D6, #7C3AED)",
          backgroundSize: "400% 400%",
          animation: "gradientShift 10s ease infinite",
          flexDirection: "column",
          justifyContent: "space-between",
          p: 6,
        }}>
          {/* ── Deep background layer ── */}
          <Box sx={{ position:"absolute", inset:0, pointerEvents:"none", overflow:"hidden" }}>

            {/* Blob A — large, top-left, slow */}
            <Box sx={{
              position:"absolute", width:520, height:520, top:-150, left:-150,
              borderRadius:"50%",
              background:"radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.06) 50%, transparent 75%)",
              animation:"blobA 14s ease-in-out infinite",
              filter:"blur(2px)",
            }} />

            {/* Blob B — large, bottom-right */}
            <Box sx={{
              position:"absolute", width:480, height:480, bottom:-140, right:-100,
              borderRadius:"50%",
              background:"radial-gradient(circle, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.05) 50%, transparent 75%)",
              animation:"blobB 17s ease-in-out infinite",
              filter:"blur(3px)",
            }} />

            {/* Blob C — medium, center-right */}
            <Box sx={{
              position:"absolute", width:280, height:280, top:"30%", right:20,
              borderRadius:"50%",
              background:"radial-gradient(circle, rgba(255,255,255,0.15) 0%, transparent 70%)",
              animation:"blobC 11s ease-in-out infinite",
              filter:"blur(1px)",
            }} />

            {/* Blob D — small accent, center-left */}
            <Box sx={{
              position:"absolute", width:160, height:160, top:"55%", left:"20%",
              borderRadius:"50%",
              background:"radial-gradient(circle, rgba(255,255,255,0.20) 0%, transparent 70%)",
              animation:"blobD 8s ease-in-out infinite",
            }} />

            {/* Shimmer sweep */}
            <Box sx={{
              position:"absolute", inset:0, overflow:"hidden", pointerEvents:"none",
              "&::after": {
                content:'""',
                position:"absolute", top:0, left:0, width:"60%", height:"100%",
                background:"linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.06) 50%, transparent 100%)",
                animation:"shimmerSweep 5s ease-in-out infinite",
                animationDelay:"2s",
              },
            }} />

            {/* Dot grid */}
            <Box sx={{
              position:"absolute", inset:0,
              backgroundImage:"radial-gradient(circle, rgba(255,255,255,0.09) 1px, transparent 1px)",
              backgroundSize:"36px 36px",
            }} />

            {/* Floating particles */}
            {[
              { left:"15%", delay:"0s",   dur:"6s",  size:6 },
              { left:"30%", delay:"1.5s", dur:"8s",  size:4 },
              { left:"55%", delay:"3s",   dur:"7s",  size:5 },
              { left:"70%", delay:"0.8s", dur:"9s",  size:3 },
              { left:"85%", delay:"2.2s", dur:"6.5s",size:5 },
              { left:"42%", delay:"4s",   dur:"7.5s",size:4 },
            ].map((p, i) => (
              <Box key={i} sx={{
                position:"absolute", bottom:"-10px",
                left:p.left,
                width:p.size, height:p.size,
                borderRadius:"50%",
                background:"rgba(255,255,255,0.55)",
                animation:`particleRise ${p.dur} ease-in infinite`,
                animationDelay:p.delay,
              }} />
            ))}
          </Box>

          {/* ── LOGO ── */}
          <Box className="fade-up-1" sx={{ position: "relative", zIndex: 2 }}>
            <Stack direction="row" alignItems="center" spacing={2}>
              {/* Logo image card */}
              <Box sx={{ position: "relative" }}>
                {/* Outer glow */}
                <Box sx={{
                  position:"absolute", inset:-5, borderRadius:"20px",
                  background:"rgba(255,255,255,0.12)",
                  border:"1px solid rgba(255,255,255,0.25)",
                  backdropFilter:"blur(4px)",
                }} />
                {/* White card */}
                <Box sx={{
                  position:"relative",
                  width:64, height:64, borderRadius:"18px",
                  background:"#fff",
                  border:"2px solid rgba(255,255,255,0.9)",
                  boxShadow:"0 8px 32px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,1)",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  overflow:"hidden",
                  p: 1,
                }}>
                  <Box
      component="img"
                    src={confolineLogo}
                    alt="Confoline"
                    sx={{ width: "100%", height: "100%", objectFit: "contain" }}
                  />
                </Box>
                {/* AI dot */}
                <Box sx={{
                  position:"absolute", top:-4, right:-4,
                  width:15, height:15, borderRadius:"50%",
                  background:"linear-gradient(135deg, #FFD60A, #FF9F0A)",
                  border:"2px solid #fff",
                  boxShadow:"0 2px 8px rgba(255,159,10,0.7)",
                  animation:"goldPulse 2s ease-in-out infinite",
                }} />
              </Box>

              {/* Brand name */}
              <Box>
                <Typography sx={{
                  fontWeight: 900, fontSize: 24, color: "#fff",
                  letterSpacing: -0.5, lineHeight: 1,
                  textShadow: "0 2px 12px rgba(0,0,0,0.15)",
                }}>
                  Confoline
                </Typography>
                <Typography sx={{ fontSize: 12, color: "rgba(255,255,255,0.7)", fontWeight: 500, letterSpacing: 0.5 }}>
                  B2B Intelligence
                </Typography>
              </Box>
            </Stack>
          </Box>

          {/* ── Hero copy ── */}
          <Box sx={{ position: "relative", zIndex: 2 }}>
            {/* AI badge */}
            <Box className="fade-up-2" sx={{
              display:"inline-flex", alignItems:"center", gap:0.8,
              background:"rgba(255,255,255,0.15)",
              border:"1px solid rgba(255,255,255,0.3)",
              backdropFilter:"blur(10px)",
              borderRadius:"20px", px:1.8, py:0.6, mb:3,
            }}>
              <AutoAwesomeIcon sx={{ fontSize:13, color:"#FFD60A" }} />
              <Typography sx={{ fontSize:12, fontWeight:700, color:"#fff", letterSpacing:0.3 }}>
                Propulsé par l'IA — 100% automatisé
              </Typography>
            </Box>

            <Typography className="fade-up-3" sx={{
              fontSize: { md: 40, lg: 50 },
              fontWeight: 900, color: "#fff",
              lineHeight: 1.1, letterSpacing: -1.5,
              mb: 2.5,
              textShadow: "0 4px 24px rgba(0,0,0,0.15)",
            }}>
              Transformez vos<br />prospects en clients
            </Typography>

            <Typography className="fade-up-4" sx={{
              fontSize:15, color:"rgba(255,255,255,0.8)", lineHeight:1.75, mb:4, maxWidth:380,
            }}>
              La plateforme d'intelligence B2B qui automatise votre prospection et booste votre pipeline de ventes.
            </Typography>

            {/* Features */}
            <Stack className="fade-up-5" spacing={1.4}>
              {FEATURES.map((f) => (
                <Stack key={f} direction="row" alignItems="center" spacing={1.2}
                  className="feature-pill"
                  sx={{
                    background:"rgba(255,255,255,0.12)",
                    border:"1px solid rgba(255,255,255,0.2)",
                    borderRadius:"12px",
                    px:1.8, py:1,
                    backdropFilter:"blur(8px)",
                  }}
                >
                  <CheckCircleIcon sx={{ fontSize:16, color:"rgba(255,255,255,0.9)", flexShrink:0 }} />
                  <Typography sx={{ fontSize:13, color:"rgba(255,255,255,0.88)", fontWeight:500 }}>
                    {f}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </Box>

          {/* ── Bottom spacer (no stats bar) ── */}
          <Box />
        </Box>

        {/* ══ RIGHT — Form panel ══ */}
        <Box sx={{
          width: { xs:"100%", md:480 },
          flexShrink: 0,
          display:"flex", flexDirection:"column",
          justifyContent:"center", alignItems:"center",
          px: { xs:3, md:6 },
          background:"#fff",
          boxShadow:"-12px 0 60px rgba(0,0,0,0.07)",
        }}>
          {/* Mobile logo */}
          <Stack direction="row" alignItems="center" spacing={1.5}
            sx={{ display:{ xs:"flex", md:"none" }, mb:5 }}>
            <Box sx={{
              width:36, height:36, borderRadius:"10px", background:"#fff",
              border:"1px solid rgba(0,0,0,0.1)", p:0.5, overflow:"hidden",
            }}>
              <Box component="img" src={confolineLogo} alt="Confoline" sx={{ width:"100%", objectFit:"contain" }} />
            </Box>
            <Typography sx={{ fontWeight:800, fontSize:18, color:"#111827" }}>Confoline</Typography>
          </Stack>

          <Box sx={{ width:"100%", maxWidth:360 }}>
            {/* Heading */}
            <Box mb={4} className="fade-up-1">
              <Box sx={{
                display:"inline-flex", alignItems:"center", gap:0.8,
                background:"#EDE9FE", borderRadius:"20px", px:1.5, py:0.5, mb:2,
              }}>
                <AutoAwesomeIcon sx={{ fontSize:12, color:"#6B5CE7" }} />
                <Typography sx={{ fontSize:11, fontWeight:700, color:"#6B5CE7" }}>
                  Plateforme B2B Intelligence
                </Typography>
              </Box>
              <Typography sx={{ fontSize:28, fontWeight:800, color:"#111827", letterSpacing:-0.5, lineHeight:1.2, mb:0.8 }}>
                Bienvenue 👋
              </Typography>
              <Typography sx={{ fontSize:14, color:"#6B7280", lineHeight:1.6 }}>
                Connectez-vous à votre espace Confoline
              </Typography>
            </Box>

            {/* Form */}
            <Box component="form" onSubmit={handleSubmit} className="fade-up-2">
              <Stack spacing={2.5}>
                {error && <Alert severity="error" sx={{ borderRadius:"10px", fontSize:13 }}>{error}</Alert>}

                <TextField
      label="Adresse email" value={email}
                  onChange={(e) => setEmail(e.target.value)} fullWidth ?? InputProps={{ startAdornment: <InputAdornment position="start"><EmailOutlinedIcon sx={{ fontSize:18, color:"#9CA3AF" }} /></InputAdornment> }}
                  sx={inputSx}
                />

                <TextField
      label="Mot de passe" type={showPwd ? "text" : "password"}
                  value={password} onChange={(e) => setPassword(e.target.value)} fullWidth ?? InputProps={{
                    startAdornment: <InputAdornment position="start"><LockOutlinedIcon sx={{ fontSize:18, color:"#9CA3AF" }} /></InputAdornment>,
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton onClick={() => setShowPwd(!showPwd)} edge="end" size="small">
                          {showPwd
                            ? <VisibilityOffOutlinedIcon sx={{ fontSize:18, color:"#9CA3AF" }} />
                            : <VisibilityOutlinedIcon
      sx={{ fontSize:18, color:"#9CA3AF" }} />}
                        </IconButton>
                      </InputAdornment>
                    ),
                  }}
                  sx={inputSx}
                />

                <Box sx={{ display:"flex", justifyContent:"flex-end" }}>
                  <Typography sx={{ fontSize:13, color:"#6B5CE7", fontWeight:600, cursor:"pointer", "&:hover":{ textDecoration:"underline" } }}>
                    Mot de passe oublié ?
                  </Typography>
                </Box>

                <Button
      type="submit" fullWidth disabled={loading}
                  endIcon={!loading && <ArrowForwardIcon sx={{ fontSize:16 }} />}
                  sx={{
                    height:52, fontSize:15, fontWeight:800, borderRadius:"12px",
                    background:"linear-gradient(135deg, #6B5CE7 0%, #5B5BD6 100%)",
                    color:"#fff",
                    boxShadow:"0 8px 28px rgba(107,92,231,0.4)",
                    letterSpacing:0.2, transition:"all 0.2s ease",
                    "&:hover": {
                      background:"linear-gradient(135deg, #5B4CD6, #4B4BC6)",
                      boxShadow:"0 12px 36px rgba(107,92,231,0.5)",
                      transform:"translateY(-1px)",
                    },
                    "&:active": { transform:"translateY(0)" },
                    "&.Mui-disabled": { background:"#E5E7EB", color:"#9CA3AF", boxShadow:"none" },
                  }}
                >
                  {loading ? "Connexion en cours…" : "Se connecter"}
                </Button>
              </Stack>
            </Box>

            {/* Divider */}
            <Box sx={{ display:"flex", alignItems:"center", gap:1.5, my:3 }}>
              <Box sx={{ flex:1, height:1, background:"rgba(0,0,0,0.08)" }} />
              <Typography sx={{ fontSize:12, color:"#9CA3AF" }}>Sécurisé & chiffré</Typography>
              <Box sx={{ flex:1, height:1, background:"rgba(0,0,0,0.08)" }} />
            </Box>

            {/* Trust badges */}
            <Stack direction="row" justifyContent="center" spacing={2}>
              {["🔒 SSL", "🛡️ RGPD", "⚡ Temps réel"].map((b) => (
                <Box key={b} sx={{
                  background:"#F9FAFB", border:"1px solid rgba(0,0,0,0.08)",
                  borderRadius:"8px", px:1.2, py:0.5,
                }}>
                  <Typography sx={{ fontSize:11, fontWeight:600, color:"#6B7280" }}>{b}</Typography>
                </Box>
              ))}
            </Stack>

            {/* Footer */}
            <Box mt={4} textAlign="center">
              <Typography sx={{ fontSize:12, color:"#9CA3AF" }}>
                © 2026 Confoline — B2B Intelligence Platform
              </Typography>
              <Stack direction="row" justifyContent="center" spacing={2} mt={0.8}>
                {["Confidentialité", "Conditions", "Support"].map((l) => (
                  <Typography key={l} sx={{ fontSize:11, color:"#9CA3AF", cursor:"pointer", "&:hover":{ color:"#6B5CE7" } }}>
                    {l}
                  </Typography>
                ))}
              </Stack>
            </Box>
          </Box>
        </Box>
      </Box>
    </>
  );
}
