import React, { useState } from "react";
import { Box, Card, CardContent, Grid, Stack, Typography, Button, Chip } from "@mui/material";
import PageHeader from "../components/PageHeader";
import { useToast } from "../components/ToastProvider";

const seed = [
  { name: "HubSpot", status: "Not connected" },
  { name: "Salesforce", status: "Not connected" },
  { name: "Gmail", status: "Connected" },
  { name: "Slack", status: "Not connected" },
];

export default function Integrations() {
  const { toast } = useToast();
  const [rows, setRows] = useState(seed);

  const toggle = (name: string) => {
    setRows((p) =>
      p.map((r) => (r.name === name ? { ...r, status: r.status === "Connected" ? "Not connected" : "Connected" } : r))
    );
    toast(`Integration updated: ${name}`, "success");
  };

  return (
    <Box>
      <PageHeader title="Integrations" subtitle="Connect external tools (CRM, Email, Slack). Demo view." />

      <Grid container spacing={2}>
        {rows.map((r) => (
            <Card>
              <CardContent>
                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Typography fontWeight={900}>{r.name}</Typography>
                  <Chip label={r.status} color={r.status === "Connected" ? "success" : "default"} variant="outlined" />
                </Stack>

                <Typography color="text.secondary" variant="body2" sx={{ mt: 1 }}>
                  Sync contacts, activities, and leads with {r.name}.
                </Typography>

                <Button sx={{ mt: 2 }} variant={r.status === "Connected" ? "outlined" : "contained"} onClick={() => toggle(r.name)}>
                  {r.status === "Connected" ? "Disconnect" : "Connect"}
                </Button>
              </CardContent>
            </Card>
        ))}
      </Grid>
    </Box>
  );
}