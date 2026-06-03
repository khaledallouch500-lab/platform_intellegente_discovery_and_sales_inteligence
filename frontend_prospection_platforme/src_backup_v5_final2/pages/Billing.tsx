import React from "react";
import { Box, Card, CardContent, Divider, Stack, Typography, Button, Chip } from "@mui/material";
import PageHeader from "../components/PageHeader";
import { useToast } from "../components/ToastProvider";

export default function Billing() {
  const { toast } = useToast();

  return (
    <Box>
      <PageHeader
      title="Billing"
        subtitle="Plan, invoices and usage."
        actions={[
          { label: "Upgrade plan", variant: "contained", onClick: () => toast("Upgrade flow (demo)", "info") },
          { label: "Download invoice", variant: "outlined", onClick: () => toast("Invoice downloaded (demo)", "success") },
        ]}
      />

      <Stack direction={{ xs: "column", md: "row" }} spacing={2}>
        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography fontWeight={900}>Current plan</Typography>
            <Divider sx={{ my: 1.5 }} />
            <Stack direction="row" spacing={1} alignItems="center">
              <Chip label="PRO" color="success" />
              <Typography fontWeight={900}>$49 / month</Typography>
            </Stack>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Includes unlimited prospects, reports, and 5 integrations.
            </Typography>
            <Button sx={{ mt: 2 }} variant="outlined" onClick={() => toast("Manage plan (demo)", "info")}>
              Manage plan
            </Button>
          </CardContent>
        </Card>

        <Card sx={{ flex: 1 }}>
          <CardContent>
            <Typography fontWeight={900}>Usage</Typography>
            <Divider sx={{ my: 1.5 }} />
            <Typography color="text.secondary">Prospects enriched: 1,240 / 2,000</Typography>
            <Typography color="text.secondary">Jobs executed: 84 / 200</Typography>
            <Typography color="text.secondary">Team seats: 2 / 5</Typography>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}