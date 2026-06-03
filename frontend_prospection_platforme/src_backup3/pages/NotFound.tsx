import React from "react";
import { Box, Button, Card, CardContent, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function NotFound() {
  const nav = useNavigate();
  return (
    <Box sx={{ display: "grid", placeItems: "center", minHeight: "65vh" }}>
      <Card sx={{ maxWidth: 520, width: "100%" }}>
        <CardContent>
          <Typography variant="h4">404</Typography>
          <Typography color="text.secondary" sx={{ mt: 1 }}>
            Page not found.
          </Typography>
          <Button sx={{ mt: 2 }} variant="contained" onClick={() => nav("/dashboard")}>
            Back to Dashboard
          </Button>
        </CardContent>
      </Card>
    </Box>
  );
}