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
import BoltIcon from "@mui/icons-material/Bolt";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/auth.service";
import confolineLogo from "../assets/confoline_logo_real.jpg";

const GlobalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800;900&display=swap');

  @keyframes floatA {
    0%,100% { transform: translate(0,0) scale(1); }
    33%      { transform: translate(30px,-25px) scale(1.05); }
    66%      { transform: translate(-15px,20px) scale(0.97); }
  }
  @keyframes floatB {
    0%,100% { transform: translate(0,0) scale(1); }
    40%     { transform: translate(-20px,30px) scale(1.07); }
    70%     { transform: translate(25px,-10px) scale(0.95); }
  }
  @keyframes floatC {
    0%,100% { transform: translate(0,0) scale(1); }
    50%     { transform: translate(15px,20px) scale(1.04); }
  }
  @keyframes fadeUp {
    from { opacity:0; transform:translateY(22px); }
    to   { opacity:1; transform:translateY(0); }
  }
  @keyframes pulse {
    0%,100% { opacity:0.7; transform:scale(1); }
    50%     { opacity:1;   transform:scale(1.18); }
  }
  @keyframes shimmer {
    0% { background-position: -200% center; }
    100% { background-position: 200% center; }
  }
  .fade-up-1 { animation: fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both; animation-delay:0.05s; }
  .fade-up-2 { animation: fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both; animation-delay:0.18s; }
  .fade-up-3 { animation: fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both; animation-delay:0.30s; }
  .fade-up-4 { animation: fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both; animation-delay:0.42s; }
  .fade-up-5 { animation: fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both; animation-delay:0.54s; }
  .fade-up-6 { animation: fadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both; animation-delay:0.66s; }
  * { font-family: 'Plus Jakarta Sans', sans-serif !important; }
`;

const FEATURES = [
  {
    icon: "🎯",
    title: "Pipeline B2B 6 phases automatisé",
    desc: "De la découverte à la conversion, 100% automatisé",
  },
  {
    icon: "✨",
    title: "Scraping intelligent temps réel",
    desc: "Données qualifiées et enrichies en continu",
  },
  {
    icon: "📈",
    title: "Analytics & scoring avancés",
    desc: "Scores prédictifs et insights actionnables",
  },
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
      height: 52,
      "& fieldset": { borderColor: "rgba(0,0,0,0.1)" },
      "&:hover fieldset": { borderColor: "#6B5CE7" },
      "&.Mui-focused fieldset": { borderColor: "#6B5CE7", borderWidth: 2 },
    },
    "& .MuiInputLabel-root": { fontSize: 13, fontWeight: 600, color: "#6B7280" },
    "& .MuiInputLabel-root.Mui-focused": { color: "#6B5CE7" },
  };

  return (
    <>
      <style>{GlobalStyles}</style>
      <Box sx={{
        minHeight: "100vh",
        display: "flex",
        background: "#F4F5F9",
        overflow: "hidden",
      }}>

        {/* ══ LEFT - Brand panel ══ */}
        <Box sx={{
          display: { xs: "none", md: "flex" },
          flex: 1,
          position: "relative",
          overflow: "hidden",
          background: "linear-gradient(150deg, #3B28D8 0%, #5B47D6 25%, #6B5CE7 50%, #4F8EF7 78%, #22D3EE 100%)",
          flexDirection: "column",
          justifyContent: "space-between",
          p: "48px 52px",
        }}>
          {/* Dot grid overlay */}
          <Box sx={{
            position: "absolute", inset: 0, pointerEvents: "none",
            backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.09) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            zIndex: 0,
          }} />

          {/* Blobs */}
          <Box sx={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 0 }}>
            <Box sx={{ position:"absolute", width:500, height:500, top:-160, left:-160, borderRadius:"50%", background:"radial-gradient(circle, rgba(255,255,255,0.16) 0%, transparent 68%)", animation:"floatA 9s ease-in-out infinite" }} />
            <Box sx={{ position:"absolute", width:420, height:420, bottom:-120, right:-100, borderRadius:"50%", background:"radial-gradient(circle, rgba(255,255,255,0.12) 0%, transparent 68%)", animation:"floatB 11s ease-in-out infinite" }} />
            <Box sx={{ position:"absolute", width:220, height:220, top:"42%", right:60, borderRadius:"50%", background:"radial-gradient(circle, rgba(255,255,255,0.08) 0%, transparent 68%)", animation:"floatC 7s ease-in-out infinite" }} />
            {/* Light ray */}
            <Box sx={{
              position:"absolute", width:"60%", height:"140%",
              top:"-20%", right:"-10%",
              background:"radial-gradient(ellipse at center, rgba(255,255,255,0.08) 0%, transparent 60%)",
              transform:"rotate(-15deg)",
            }} />
          </Box>

          {/* - LOGO - */}
          <Box className="fade-up-1" sx={{ position: "relative", zIndex: 2 }}>
            <Stack direction="row" alignItems="center" spacing={2}>
              <Box sx={{ position: "relative" }}>
                <Box sx={{
                  position:"absolute", inset:-6, borderRadius:"22px",
                  background:"rgba(255,255,255,0.1)",
                  border:"1px solid rgba(255,255,255,0.22)",
                  backdropFilter:"blur(6px)",
                }} />
                <Box sx={{
                  position:"relative",
                  width:68, height:68, borderRadius:"20px",
                  background:"#fff",
                  border:"2px solid rgba(255,255,255,0.95)",
                  boxShadow:"0 10px 40px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,1)",
                  display:"flex", alignItems:"center", justifyContent:"center",
                  overflow:"hidden", p:1,
                }}>
                  <Box component="img" src={confolineLogo} alt="Confoline"
                    sx={{ width:"100%", height:"100%", objectFit:"contain" }} />
                </Box>
                <Box sx={{
                  position:"absolute", top:-5, right:-5,
                  width:17, height:17, borderRadius:"50%",
                  background:"linear-gradient(135deg, #FFD60A, #FF9F0A)",
                  border:"2.5px solid #fff",
                  boxShadow:"0 2px 10px rgba(255,159,10,0.8)",
                  animation:"pulse 2s ease-in-out infinite",
                }} />
              </Box>
              <Box>
                <Typography sx={{
                  fontWeight: 900, fontSize: 26, color: "#fff",
                  letterSpacing: -0.8, lineHeight: 1,
                  textShadow: "0 2px 16px rgba(0,0,0,0.15)",
                }}>
                  Confoline
                </Typography>
                <Typography sx={{ fontSize: 12, color: "rgba(255,255,255,0.65)", fontWeight: 500, letterSpacing: 0.6, mt:0.3 }}>
                  B2B Intelligence
                </Typography>
              </Box>
            </Stack>
          </Box>

          {/* - Hero copy - */}
          <Box sx={{ position: "relative", zIndex: 2 }}>
            {/* AI badge */}
            <Box className="fade-up-2" sx={{
              display:"inline-flex", alignItems:"center", gap:0.8,
              background:"rgba(255,255,255,0.13)",
              border:"1px solid rgba(255,255,255,0.28)",
              backdropFilter:"blur(12px)",
              borderRadius:"20px", px:2, py:0.7, mb:3.5,
            }}>
              <BoltIcon sx={{ fontSize:13, color:"#FFD60A" }} />
              <Typography sx={{ fontSize:12, fontWeight:700, color:"rgba(255,255,255,0.95)", letterSpacing:0.3 }}>
                Propulsé par l'IA - 100% automatisé
              </Typography>
            </Box>

            <Typography className="fade-up-3" sx={{
              fontSize: { md: 38, lg: 52 },
              fontWeight: 900, color: "#fff",
              lineHeight: 1.08, letterSpacing: -1.5,
              mb: 2.5,
              textShadow: "0 4px 28px rgba(0,0,0,0.15)",
            }}>
              Transformez vos<br />
              <Box component="span" sx={{
                color: "transparent",
                backgroundImage: "linear-gradient(90deg, #7DD3FC, #A5F3FC, #67E8F9)",
                WebkitBackgroundClip: "text",
                backgroundClip: "text",
              }}>
                prospects en clients
              </Box>
            </Typography>

            <Typography className="fade-up-4" sx={{
              fontSize:15, color:"rgba(255,255,255,0.78)", lineHeight:1.8, mb:4.5, maxWidth:400,
            }}>
              La plateforme d'intelligence B2B qui automatise votre prospection et booste votre pipeline de ventes.
            </Typography>

            {/* Feature cards */}
            <Stack className="fade-up-5" spacing={1.5}>
              {FEATURES.map((f) => (
                <Box key={f.title} sx={{
                  display:"flex", alignItems:"center", justifyContent:"space-between",
                  background:"rgba(255,255,255,0.08)",
                  border:"1px solid rgba(255,255,255,0.15)",
                  backdropFilter:"blur(10px)",
                  borderRadius:"14px",
                  px:2, py:1.4,
                  cursor:"default",
                  transition:"all 0.2s ease",
                  "&:hover": {
                    background:"rgba(255,255,255,0.13)",
                    border:"1px solid rgba(255,255,255,0.25)",
                  },
                }}>
                  <Stack direction="row" alignItems="center" spacing={1.8}>
                    <Box sx={{
                      width:36, height:36, borderRadius:"10px",
                      background:"rgba(255,255,255,0.15)",
                      border:"1px solid rgba(255,255,255,0.2)",
                      display:"flex", alignItems:"center", justifyContent:"center",
                      fontSize:16, flexShrink:0,
                    }}>
                      {f.icon}
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize:13, fontWeight:700, color:"rgba(255,255,255,0.95)", lineHeight:1.3 }}>
                        {f.title}
                      </Typography>
                      <Typography sx={{ fontSize:11.5, color:"rgba(255,255,255,0.58)", mt:0.2 }}>
                        {f.desc}
                      </Typography>
                    </Box>
                  </Stack>
                  <ChevronRightIcon sx={{ fontSize:18, color:"rgba(255,255,255,0.45)", flexShrink:0 }} />
                </Box>
              ))}
            </Stack>
          </Box>

          {/* - Bottom footer - */}
          <Box className="fade-up-6" sx={{ position:"relative", zIndex:2 }}>
            <Stack direction="row" alignItems="center" spacing={2.5}>
              <ShieldOutlinedIcon sx={{ fontSize:14, color:"rgba(255,255,255,0.5)" }} />
              <Typography sx={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>
                Conception sécurisée
              </Typography>
              <Box sx={{ width:3, height:3, borderRadius:"50%", background:"rgba(255,255,255,0.3)" }} />
              <Typography sx={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>
                Hébergement en Europe
              </Typography>
              <Box sx={{ width:3, height:3, borderRadius:"50%", background:"rgba(255,255,255,0.3)" }} />
              <Typography sx={{ fontSize:12, color:"rgba(255,255,255,0.5)" }}>
                Données chiffrées
              </Typography>
            </Stack>
          </Box>
        </Box>

        {/* ══ RIGHT - Form panel ══ */}
        <Box sx={{
          width: { xs:"100%", md:500 },
          flexShrink: 0,
          display:"flex", flexDirection:"column",
          justifyContent:"center", alignItems:"center",
          px: { xs:3, md:7 },
          background:"#fff",
          boxShadow:"-16px 0 80px rgba(0,0,0,0.06)",
        }}>
          {/* Mobile logo */}
          <Stack direction="row" alignItems="center" spacing={1.5}
            sx={{ display:{ xs:"flex", md:"none" }, mb:5 }}>
            <Box sx={{
              width:38, height:38, borderRadius:"10px", background:"#fff",
              border:"1px solid rgba(0,0,0,0.1)", p:0.5, overflow:"hidden",
            }}>
              <Box component="img" src={confolineLogo} alt="Confoline" sx={{ width:"100%", objectFit:"contain" }} />
            </Box>
            <Typography sx={{ fontWeight:900, fontSize:18, color:"#111827" }}>Confoline</Typography>
          </Stack>

          <Box sx={{ width:"100%", maxWidth:370 }}>

            {/* Heading */}
            <Box mb={4.5} className="fade-up-1">
              {/* Badge */}
              <Box sx={{
                display:"inline-flex", alignItems:"center", gap:0.8,
                background:"#EDE9FE", borderRadius:"20px", px:1.8, py:0.6, mb:2.5,
              }}>
                <AutoAwesomeIcon sx={{ fontSize:12, color:"#6B5CE7" }} />
                <Typography sx={{ fontSize:11.5, fontWeight:700, color:"#6B5CE7", letterSpacing:0.2 }}>
                  Plateforme B2B Intelligence
                </Typography>
              </Box>

              <Typography sx={{
                fontSize:32, fontWeight:900, color:"#111827",
                letterSpacing:-1, lineHeight:1.15, mb:1,
              }}>
                Bienvenue 👋
              </Typography>
              <Typography sx={{ fontSize:14, color:"#6B7280", lineHeight:1.65 }}>
                Connectez-vous à votre espace Confoline
              </Typography>
            </Box>

            {/* Form */}
            <Box component="form" onSubmit={handleSubmit} className="fade-up-2">
              <Stack spacing={2.8}>
                {error && (
                  <Alert severity="error" sx={{ borderRadius:"10px", fontSize:13 }}>
                    {error}
                  </Alert>
                )}

                {/* Email */}
                <Box>
                  <Typography sx={{ fontSize:13, fontWeight:700, color:"#374151", mb:1 }}>
                    Adresse email
                  </Typography>
                  <TextField
      value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    fullWidth
        placeholder="admin@b2b.io"
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <EmailOutlinedIcon sx={{ fontSize:18, color:"#9CA3AF" }} />
                        </InputAdornment>
                      ),
                    }}
                    sx={inputSx}
                  />
                </Box>

                {/* Password */}
                <Box>
                  <Typography sx={{ fontSize:13, fontWeight:700, color:"#374151", mb:1 }}>
                    Mot de passe
                  </Typography>
                  <TextField
      type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    fullWidth ?? InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <LockOutlinedIcon sx={{ fontSize:18, color:"#9CA3AF" }} />
                        </InputAdornment>
                      ),
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={() => setShowPwd(!showPwd)} edge="end" size="small">
                            {showPwd
                              ? <VisibilityOffOutlinedIcon sx={{ fontSize:18, color:"#9CA3AF" }} />
                              : <VisibilityOutlinedIcon sx={{ fontSize:18, color:"#9CA3AF" }} />}
                          </IconButton>
                        </InputAdornment>
                      ),
                    }}
                    sx={inputSx}
                  />
                </Box>

                {/* Forgot password */}
                <Box sx={{ display:"flex", justifyContent:"flex-end", mt:-1 }}>
                  <Typography sx={{
                    fontSize:13, color:"#6B5CE7", fontWeight:700, cursor:"pointer",
                    "&:hover":{ textDecoration:"underline" },
                  }}>
                    Mot de passe oublié ?
                  </Typography>
                </Box>

                {/* Submit */}
                <Button
      type="submit"
                  fullWidth
        disabled={loading}
                  endIcon={!loading && <ArrowForwardIcon sx={{ fontSize:16 }} />}
                  sx={{
                    height:54, fontSize:15, fontWeight:800, borderRadius:"13px",
                    background:"linear-gradient(135deg, #6B5CE7 0%, #5B4BD6 100%)",
                    color:"#fff",
                    boxShadow:"0 10px 32px rgba(107,92,231,0.38)",
                    letterSpacing:0.3, transition:"all 0.22s ease",
                    "&:hover": {
                      background:"linear-gradient(135deg, #5B4CD6, #4A3BC5)",
                      boxShadow:"0 14px 42px rgba(107,92,231,0.52)",
                      transform:"translateY(-2px)",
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
            <Box sx={{ display:"flex", alignItems:"center", gap:1.5, my:3.5 }}>
              <Box sx={{ flex:1, height:1, background:"rgba(0,0,0,0.08)" }} />
              <Stack direction="row" alignItems="center" spacing={0.6}>
                <LockOutlinedIcon sx={{ fontSize:11, color:"#9CA3AF" }} />
                <Typography sx={{ fontSize:12, color:"#9CA3AF", fontWeight:500 }}>
                  Sécurisé & chiffré
                </Typography>
              </Stack>
              <Box sx={{ flex:1, height:1, background:"rgba(0,0,0,0.08)" }} />
            </Box>

            {/* Trust badges */}
            <Stack direction="row" justifyContent="center" spacing={1.5}>
              {[
                { label:"SSL", emoji:"🔒" },
                { label:"RGPD", emoji:"🛡️" },
                { label:"Temps réel", emoji:"⚡" },
              ].map((b) => (
                <Box key={b.label} sx={{
                  display:"flex", alignItems:"center", gap:0.6,
                  background:"#F9FAFB",
                  border:"1px solid rgba(0,0,0,0.08)",
                  borderRadius:"9px", px:1.4, py:0.6,
                }}>
                  <Typography sx={{ fontSize:12 }}>{b.emoji}</Typography>
                  <Typography sx={{ fontSize:11.5, fontWeight:700, color:"#6B7280" }}>{b.label}</Typography>
                </Box>
              ))}
            </Stack>

            {/* Footer */}
            <Box mt={4.5} textAlign="center">
              <Typography sx={{ fontSize:12, color:"#C4C9D4", fontWeight:500 }}>
                © 2026 Confoline - B2B Intelligence Platform
              </Typography>
              <Stack direction="row" justifyContent="center" spacing={2.5} mt={0.8}>
                {["Confidentialité", "Conditions", "Support"].map((l) => (
                  <Typography key={l} sx={{
                    fontSize:11.5, color:"#C4C9D4", cursor:"pointer", fontWeight:500,
                    "&:hover":{ color:"#6B5CE7" },
                  }}>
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
