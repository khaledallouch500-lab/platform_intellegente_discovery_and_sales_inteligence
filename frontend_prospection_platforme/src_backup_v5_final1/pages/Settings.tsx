import React, { useState } from "react";
import {
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  GridLegacy as Grid,
  MenuItem,
  Snackbar,
  Alert,
  Stack,
  Switch,
  TextField,
  Typography,
} from "@mui/material";

export default function Settings() {
  const [name, setName] = useState("Khaled");
  const [email, setEmail] = useState("admin@test.com");
  const [role] = useState(localStorage.getItem("role") || "ADMIN");

  const [language, setLanguage] = useState("FR");
  const [timezone, setTimezone] = useState("Africa/Tunis");

  const [snack, setSnack] = useState(false);

  const save = () => setSnack(true);

  return (
    <Box className="cf-settings-page">
      <Typography variant="h4" fontWeight={900} sx={{ mb: 2 }}>
        Settings
      </Typography>

      <Grid container spacing={2}>
        {/* Profile */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography fontWeight={900}>Profile</Typography>
              <Typography variant="body2" color="text.secondary">
                Update your personal information.
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Stack spacing={2}>
                <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} />
                <TextField label="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <TextField label="Role" value={role} disabled />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Preferences */}
        <Grid item xs={12} md={6}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography fontWeight={900}>Preferences</Typography>
              <Typography variant="body2" color="text.secondary">
                Personalize your experience.
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Stack spacing={2}>
                <TextField select label="Language" value={language} onChange={(e) => setLanguage(e.target.value)}>
                  <MenuItem value="FR">French</MenuItem>
                  <MenuItem value="EN">English</MenuItem>
                  <MenuItem value="AR">Arabic</MenuItem>
                </TextField>

                <TextField label="Timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)} />

                <Stack direction="row" justifyContent="space-between" alignItems="center">
                  <Box>
                    <Typography fontWeight={800}>Dark mode</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Toggle theme appearance
                    </Typography>
                  </Box>
                  <Switch checked={false} disabled />
                </Stack>

                <Button variant="contained" onClick={save} sx={{ width: "fit-content" }}>
                  Save changes
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* Security */}
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography fontWeight={900}>Security</Typography>
              <Typography variant="body2" color="text.secondary">
                Change password & manage sessions.
              </Typography>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <TextField label="Current password" type="password" fullWidth />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField label="New password" type="password" fullWidth />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField label="Confirm new password" type="password" fullWidth />
                </Grid>
              </Grid>

              <Stack direction="row" spacing={1} sx={{ mt: 2 }}>
                <Button variant="outlined" onClick={() => alert("Logout other sessions (demo)")}>
                  Logout other sessions
                </Button>
                <Button variant="contained" onClick={save}>
                  Update password
                </Button>
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Snackbar open={snack} autoHideDuration={2500} onClose={() => setSnack(false)}>
        <Alert severity="success" variant="filled">
          Settings saved.
        </Alert>
      </Snackbar>
    </Box>
  );
}




