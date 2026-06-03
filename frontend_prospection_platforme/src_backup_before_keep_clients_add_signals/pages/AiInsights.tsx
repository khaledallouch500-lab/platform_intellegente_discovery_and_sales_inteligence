import React from "react";
import { Box, Card, CardContent, Divider, Stack, Typography } from "@mui/material";
import PageHeader from "../components/PageHeader";

export default function Help() {
  return (
    <Box>
      <PageHeader title="Help & Documentation" subtitle="Guides and troubleshooting for your team." />

      <Card>
        <CardContent>
          <Stack spacing={1.5}>
            <Box>
              <Typography fontWeight={900}>Quick start</Typography>
              <Typography color="text.secondary" variant="body2">
                Login → Dashboard → Prospects → Prospect details → Actions (Email/Call/LinkedIn)
              </Typography>
            </Box>

            <Divider />

            <Box>
              <Typography fontWeight={900}>FAQ</Typography>
              <Typography color="text.secondary" variant="body2">
                • Why is a prospect score high? → Check AI Insights reasons.
              </Typography>
              <Typography color="text.secondary" variant="body2">
                • How to manage pipeline? → Use the Pipeline board.
              </Typography>
            </Box>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}