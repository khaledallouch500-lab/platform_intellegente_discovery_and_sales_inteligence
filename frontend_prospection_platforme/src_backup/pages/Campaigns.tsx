import { useMemo, useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  TextField,
  Typography,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import React from "react";

type Campaign = { id: string; name: string; description: string; createdAt: string };

export default function Campaigns() {
  const [items, setItems] = useState<Campaign[]>([
    { id: "c1", name: "Q2 Tunisia IT", description: "Target IT companies in Tunisia.", createdAt: "2026-03-01" },
  ]);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");

  const canCreate = useMemo(() => name.trim().length >= 3, [name]);

  const create = () => {
    setItems((prev) => [
      { id: `c${Date.now()}`, name: name.trim(), description: desc.trim(), createdAt: "2026-03-03" },
      ...prev,
    ]);
    setOpen(false);
    setName("");
    setDesc("");
  };

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography variant="h4" fontWeight={900}>
          Campaigns
        </Typography>
        <Button startIcon={<AddIcon />} variant="contained" onClick={() => setOpen(true)}>
          New Campaign
        </Button>
      </Box>

      <Box sx={{ display: "grid", gap: 2 }}>
        {items.map((c) => (
          <Card key={c.id}>
            <CardContent>
              <Typography fontWeight={900}>{c.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {c.description || "No description"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Created: {c.createdAt}
              </Typography>
            </CardContent>
          </Card>
        ))}
      </Box>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Create campaign</DialogTitle>
        <DialogContent sx={{ display: "grid", gap: 2, pt: 2 }}>
          <TextField label="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} multiline minRows={3} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button disabled={!canCreate} variant="contained" onClick={create}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}