import React from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import WorkIcon from "@mui/icons-material/Work";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import HourglassTopIcon from "@mui/icons-material/HourglassTop";
import AccessTimeIcon from "@mui/icons-material/AccessTime";

import { discoveryService } from "../services/discovery.service";
import type { Job, JobStatus } from "../types/Job";

const STATUS_COLOR: Record<JobStatus, "success" | "error" | "warning" | "default"> = {
  DONE: "success",
  FAILED: "error",
  RUNNING: "warning",
  PENDING: "default",
};

const STATUS_ICON: Record<JobStatus, React.ReactNode> = {
  DONE: <CheckCircleIcon fontSize="small" color="success" />,
  FAILED: <ErrorOutlineIcon fontSize="small" color="error" />,
  RUNNING: <HourglassTopIcon fontSize="small" color="warning" />,
  PENDING: <AccessTimeIcon fontSize="small" color="disabled" />,
};

function formatDate(value?: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDuration(seconds?: number | null) {
  if (!seconds) return "-";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
}

function JobRow({ job }: { job: Job }) {
  const isRunning = job.status === "RUNNING" || job.status === "PENDING";
  const url = job.url ?? "";
  const domain = url ? url.replace(/^https?:\/\//, "").split("/")[0] : "Unknown target";

  return (
    <Card elevation={0} sx={{ borderRadius: 4, border: "1px solid #E5E7EB" }}>
      <CardContent>
        <Stack direction={{ xs: "column", md: "row" }} spacing={2} alignItems={{ md: "center" }}>
          <Box>{STATUS_ICON[job.status]}</Box>

          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
              <Typography sx={{ fontWeight: 950, color: "#0F172A" }}>
                {domain}
              </Typography>
              <Typography sx={{ fontSize: 12, color: "#94A3B8" }}>
                #{String(job.id).slice(0, 8)}
              </Typography>
            </Stack>

            <Typography sx={{ fontSize: 12, color: "#64748B", mt: 0.5 }}>
              Started: {formatDate(job.started_at ?? job.created_at)}
              {" · "}
              Duration: {formatDuration(job.duration_s)}
            </Typography>

            {isRunning && (
              <Box sx={{ mt: 1 }}>
                <LinearProgress sx={{ height: 5, borderRadius: 99 }} />
                <Typography sx={{ fontSize: 12, color: "#64748B", mt: 0.6 }}>
                  Pipeline in progress…
                </Typography>
              </Box>
            )}

            {job.status === "FAILED" && job.error && (
              <Typography sx={{ fontSize: 12, color: "#DC2626", mt: 0.6 }}>
                {job.error}
              </Typography>
            )}
          </Box>

          <Chip
      size="small"
            label={job.status}
            color={STATUS_COLOR[job.status]}
            sx={{ fontWeight: 850 }}
          />
        </Stack>
      </CardContent>
    </Card>
  );
}

export default function AdminJobs() {
  const [jobs, setJobs] = React.useState<Job[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await discoveryService.listJobs({ limit: 50 });
      setJobs(Array.isArray(data) ? data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load jobs");
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  const total = jobs.length;
  const running = jobs.filter((job) => job.status === "RUNNING" || job.status === "PENDING").length;
  const done = jobs.filter((job) => job.status === "DONE").length;
  const failed = jobs.filter((job) => job.status === "FAILED").length;

  return (
    <Box sx={{ pb: 5 }}>
      <Card
      elevation={0}
        sx={{
          mb: 2.5,
          borderRadius: 5,
          border: "1px solid rgba(98,84,232,0.14)",
          background:
            "radial-gradient(circle at top left, rgba(98,84,232,0.16), transparent 34%), linear-gradient(135deg, #FFFFFF 0%, #F8FAFF 55%, #F4F1FF 100%)",
          boxShadow: "0 24px 70px rgba(15,23,42,0.08)",
        }}
      >
        <CardContent sx={{ p: { xs: 2.5, md: 3.5 } }}>
          <Stack
      direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
      sx={{
                  width: 58,
                  height: 58,
                  borderRadius: 4,
                  display: "grid",
                  placeItems: "center",
                  color: "#fff",
                  background: "linear-gradient(135deg, #6254E8, #7C3AED)",
                }}
              >
                <WorkIcon sx={{ fontSize: 32 }} />
              </Box>

              <Box>
                <Typography sx={{ fontSize: { xs: 26, md: 36 }, fontWeight: 950, color: "#0F172A" }}>
                  Jobs & pipelines
                </Typography>
                <Typography sx={{ color: "#64748B", maxWidth: 820, mt: 0.7 }}>
                  Supervision des jobs de collecte, d’analyse et de génération des rapports.
                </Typography>
              </Box>
            </Stack>

            <Button
      variant="contained"
              startIcon={<RefreshIcon />}
              onClick={load}
              disabled={loading}
              sx={{ borderRadius: 3, fontWeight: 900 }}
            >
              Refresh
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Box
      sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(4, minmax(0, 1fr))" },
          gap: 2,
          mb: 2.5,
        }}
      >
        {[
          { label: "Total", value: total },
          { label: "Running", value: running },
          { label: "Done", value: done },
          { label: "Failed", value: failed },
        ].map((item) => (
          <Card key={item.label} elevation={0} sx={{ borderRadius: 4, border: "1px solid #E5E7EB" }}>
            <CardContent>
              <Typography sx={{ fontSize: 12, color: "#64748B", fontWeight: 900 }}>
                {item.label}
              </Typography>
              <Typography sx={{ fontSize: 30, fontWeight: 950, color: "#0F172A" }}>
                {item.value}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      <Stack spacing={1.5}>
        {loading && <LinearProgress sx={{ borderRadius: 99 }} />}

        {jobs.length === 0 && !loading ? (
          <Card elevation={0} sx={{ borderRadius: 4, border: "1px dashed #CBD5E1" }}>
            <CardContent>
              <Typography sx={{ fontWeight: 900, color: "#0F172A" }}>
                Aucun job trouvé.
              </Typography>
              <Typography sx={{ color: "#64748B", fontSize: 13, mt: 0.5 }}>
                Lance une discovery pour créer un nouveau job.
              </Typography>
            </CardContent>
          </Card>
        ) : (
          jobs.map((job) => <JobRow key={job.id} job={job} />)
        )}
      </Stack>
    </Box>
  );
}
