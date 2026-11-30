/**
 * Thème sombre de la démonstration : variables de HA posées sur <html>, comme
 * le fait HA (pages du panneau et du tableau de bord).
 */
export const THEME_SOMBRE: Record<string, string> = {
  "--primary-background-color": "#111318",
  "--secondary-background-color": "#262a33",
  "--card-background-color": "#1c1f26",
  "--primary-text-color": "#e6e8eb",
  "--secondary-text-color": "#9aa4b1",
  "--divider-color": "#343b47",
  "--primary-color": "#5b9be8",
  "--text-primary-color": "#ffffff",
  "--error-color": "#ef6b86",
  "--warning-color": "#f0a43c",
  "--success-color": "#43b97a",
};

export function appliquerThemeSombre(): void {
  for (const [nom, valeur] of Object.entries(THEME_SOMBRE)) {
    document.documentElement.style.setProperty(nom, valeur);
  }
  document.documentElement.style.colorScheme = "dark";
}
