from pathlib import Path
import re

path = Path("src/components/Sidebar.tsx")
text = path.read_text(encoding="utf-8")

# 1) Supprimer l'ancien hook DOM inutile
text = re.sub(
    r'import\s+\{\s*useEffect\s*\}\s+from\s+"react";\s*\n',
    '',
    text
)

text = re.sub(
    r'\nfunction useSidebarLogoutMenu\(\)\s*\{.*?\n\}\s*\n\s*\n// - Theme tokens',
    '\n// - Theme tokens',
    text,
    flags=re.DOTALL
)

text = text.replace("  useSidebarLogoutMenu();\n", "")

# 2) Corriger les imports React
text = text.replace(
    'import React from "react";',
    'import React, { useState } from "react";'
)

# 3) Ajouter les imports MUI nécessaires
text = text.replace(
    'import { Tooltip, Avatar, Box, Divider, IconButton, Stack, Typography } from "@mui/material";',
    'import { Tooltip, Avatar, Box, Divider, IconButton, Stack, Typography, Menu, MenuItem, ListItemIcon, ListItemText } from "@mui/material";'
)

# 4) Ajouter useNavigate
text = text.replace(
    'import { NavLink } from "react-router-dom";',
    'import { NavLink, useNavigate } from "react-router-dom";'
)

# 5) Ajouter l'icône Logout
if 'LogoutRoundedIcon' not in text:
    text = text.replace(
        'import MoreHorizIcon from "@mui/icons-material/MoreHoriz";',
        'import MoreHorizIcon from "@mui/icons-material/MoreHoriz";\nimport LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";'
    )

# 6) Ajouter la logique logout dans le composant Sidebar
old_start = '''export default function Sidebar() {
  // Single read - role and user derived once
'''

new_start = '''export default function Sidebar() {
  const navigate = useNavigate();
  const [userMenuAnchor, setUserMenuAnchor] = useState<HTMLElement | null>(null);
  const userMenuOpen = Boolean(userMenuAnchor);

  const handleOpenUserMenu = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation();
    setUserMenuAnchor(event.currentTarget);
  };

  const handleCloseUserMenu = () => {
    setUserMenuAnchor(null);
  };

  const handleLogout = () => {
    handleCloseUserMenu();

    [
      "access_token",
      "token",
      "authToken",
      "refresh_token",
      "user",
      "role",
      "currentUser",
    ].forEach((key) => localStorage.removeItem(key));

    sessionStorage.clear();
    navigate("/login", { replace: true });
  };

  // Single read - role and user derived once
'''

if old_start not in text:
    raise SystemExit("Début du composant Sidebar introuvable.")

text = text.replace(old_start, new_start)

# 7) Ajouter onClick au vrai bouton MoreHorizIcon
old_button = '''            <IconButton
      size="small"
              sx={{ color: T.textMuted, "&:hover": { color: T.textPrimary } }}
            >
              <MoreHorizIcon sx={{ fontSize: 15 }} />
            </IconButton>'''

new_button = '''            <IconButton
              size="small"
              onClick={handleOpenUserMenu}
              aria-controls={userMenuOpen ? "sidebar-user-menu" : undefined}
              aria-haspopup="true"
              aria-expanded={userMenuOpen ? "true" : undefined}
              sx={{ color: T.textMuted, "&:hover": { color: T.textPrimary } }}
            >
              <MoreHorizIcon sx={{ fontSize: 15 }} />
            </IconButton>'''

if old_button not in text:
    raise SystemExit("Bouton MoreHorizIcon introuvable.")

text = text.replace(old_button, new_button)

# 8) Ajouter le menu sous le bloc utilisateur
menu_block = '''
          <Menu
            id="sidebar-user-menu"
            anchorEl={userMenuAnchor}
            open={userMenuOpen}
            onClose={handleCloseUserMenu}
            anchorOrigin={{
              vertical: "top",
              horizontal: "right",
            }}
            transformOrigin={{
              vertical: "bottom",
              horizontal: "right",
            }}
            PaperProps={{
              sx: {
                mt: -1,
                minWidth: 170,
                borderRadius: "14px",
                backgroundColor: "#160f35",
                color: "#fff",
                border: "1px solid rgba(255,255,255,0.12)",
                boxShadow: "0 18px 45px rgba(0,0,0,0.35)",
              },
            }}
          >
            <MenuItem
              onClick={handleLogout}
              sx={{
                gap: 1,
                fontWeight: 800,
                color: "#fff",
                "&:hover": {
                  backgroundColor: "rgba(239,68,68,0.18)",
                  color: "#fecaca",
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 32, color: "inherit" }}>
                <LogoutRoundedIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Logout" />
            </MenuItem>
          </Menu>
'''

needle = '''          </Stack>
        </Box>
      </Box>
    </Box>
  );'''

replacement = '''          </Stack>
''' + menu_block + '''        </Box>
      </Box>
    </Box>
  );'''

if needle not in text:
    raise SystemExit("Emplacement du menu introuvable.")

text = text.replace(needle, replacement)

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: menu Logout ajouté sur le vrai bouton trois points.")
