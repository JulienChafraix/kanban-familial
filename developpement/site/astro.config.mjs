import { satteri } from "@astrojs/markdown-satteri";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import { BASE, GITHUB, menu, SITE } from "./plan.mjs";

export default defineConfig({
  site: SITE,
  base: BASE.slice(0, -1),
  trailingSlash: "always",
  // Les guides s'affichent comme sur GitHub : guillemets et tirets ne changent
  // pas, et les ancres restent celles que calcule la préparation.
  markdown: { processor: satteri({ features: { smartPunctuation: false } }) },
  integrations: [
    starlight({
      title: { fr: "Kanban familial", en: "Family Kanban" },
      defaultLocale: "root",
      locales: {
        root: { label: "Français", lang: "fr" },
        en: { label: "English", lang: "en" },
      },
      // La page d'erreur est src/pages/404.astro, une seule pour les deux langues.
      disable404Route: true,
      favicon: "/icone.png",
      sidebar: menu(),
      social: [{ icon: "github", label: "GitHub", href: GITHUB }],
      customCss: ["./src/styles/site.css"],
      routeMiddleware: "./src/intergiciel.mjs",
      components: {
        Header: "./src/composants/Entete.astro",
        Hero: "./src/composants/Accueil.astro",
      },
    }),
  ],
});
