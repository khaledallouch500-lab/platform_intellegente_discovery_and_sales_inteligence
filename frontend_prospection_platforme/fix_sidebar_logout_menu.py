from pathlib import Path
import re

path = Path("src/components/Sidebar.tsx")
text = path.read_text(encoding="utf-8")

# 1) Ajouter useEffect si nécessaire
if "useEffect" not in text:
    if re.search(r'import\s+\{([^}]+)\}\s+from\s+["\']react["\'];', text):
        text = re.sub(
            r'import\s+\{([^}]+)\}\s+from\s+["\']react["\'];',
            lambda m: 'import {' + m.group(1).strip() + ', useEffect } from "react";',
            text,
            count=1
        )
    else:
        text = 'import { useEffect } from "react";\n' + text

# 2) Ajouter le hook DOM pour le menu Logout
hook = r'''
function useSidebarLogoutMenu() {
  useEffect(() => {
    const menuId = "sidebar-logout-menu";

    const closeMenu = () => {
      const oldMenu = document.getElementById(menuId);
      if (oldMenu) oldMenu.remove();
    };

    const doLogout = () => {
      closeMenu();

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
      window.location.href = "/login";
    };

    const attachMenu = () => {
      const candidates = Array.from(
        document.querySelectorAll("aside button, nav button, button, aside [role='button'], nav [role='button'], [role='button']")
      ) as HTMLElement[];

      const dotsButton = candidates
        .reverse()
        .find((el) => {
          const txt = (el.textContent || "").trim();
          return txt === "..." || txt === "…" || txt === "•••";
        });

      if (!dotsButton || dotsButton.dataset.logoutMenuReady === "1") return;

      dotsButton.dataset.logoutMenuReady = "1";
      dotsButton.style.cursor = "pointer";

      dotsButton.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();

        const existing = document.getElementById(menuId);
        if (existing) {
          existing.remove();
          return;
        }

        const rect = dotsButton.getBoundingClientRect();
        const menu = document.createElement("div");
        menu.id = menuId;
        menu.textContent = "Logout";

        Object.assign(menu.style, {
          position: "fixed",
          left: `${Math.max(16, rect.right - 150)}px`,
          top: `${Math.max(16, rect.top - 48)}px`,
          width: "140px",
          padding: "12px 14px",
          borderRadius: "14px",
          background: "#160f35",
          color: "#ffffff",
          fontWeight: "800",
          fontSize: "14px",
          cursor: "pointer",
          zIndex: "999999",
          boxShadow: "0 18px 45px rgba(0,0,0,0.35)",
          border: "1px solid rgba(255,255,255,0.12)",
        } as CSSStyleDeclaration);

        menu.addEventListener("mouseenter", () => {
          menu.style.background = "#2a165f";
        });

        menu.addEventListener("mouseleave", () => {
          menu.style.background = "#160f35";
        });

        menu.addEventListener("click", doLogout);

        document.body.appendChild(menu);

        setTimeout(() => {
          document.addEventListener("click", closeMenu, { once: true });
        }, 0);
      });
    };

    attachMenu();
    const timer = window.setInterval(attachMenu, 500);

    return () => {
      window.clearInterval(timer);
      closeMenu();
    };
  }, []);
}

'''

if "function useSidebarLogoutMenu()" not in text:
    # Insérer après les imports
    last_import = 0
    for m in re.finditer(r'^import .+?;\s*$', text, flags=re.MULTILINE):
        last_import = m.end()
    text = text[:last_import] + "\n" + hook + "\n" + text[last_import:]

# 3) Appeler le hook dans le composant Sidebar
if "useSidebarLogoutMenu();" not in text:
    patterns = [
        r'(export\s+default\s+function\s+Sidebar\s*\([^)]*\)\s*\{)',
        r'(function\s+Sidebar\s*\([^)]*\)\s*\{)',
        r'(const\s+Sidebar\s*=\s*\([^)]*\)\s*=>\s*\{)',
        r'(const\s+Sidebar\s*=\s*[^=]*=>\s*\{)',
    ]

    inserted = False
    for pattern in patterns:
        if re.search(pattern, text):
            text = re.sub(pattern, r'\1\n  useSidebarLogoutMenu();', text, count=1)
            inserted = True
            break

    if not inserted:
        raise SystemExit("Impossible de trouver le composant Sidebar. Envoie-moi Sidebar.tsx.")

path.write_text(text, encoding="utf-8", newline="\n")
print("OK: menu Logout ajouté sur les trois points.")
