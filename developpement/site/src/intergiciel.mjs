import { defineRouteMiddleware } from "@astrojs/starlight/route-data";

export const onRequest = defineRouteMiddleware(({ locals, url }) => {
  const route = locals.starlightRoute;
  // Une page de repli (le journal, en français sur le site anglais) reste hors
  // de la recherche anglaise : on n'y trouve que des pages en anglais.
  if (route.isFallback) {
    route.entry = { ...route.entry, data: { ...route.entry.data, pagefind: false } };
  }
  // La page d'erreur est servie à n'importe quelle adresse : elle n'en a pas à
  // elle, ni de traduction.
  if (/\/404(?:\.html|\/)?$/.test(url.pathname)) {
    route.head = route.head.filter(
      ({ tag, attrs }) =>
        !(tag === "link" && ["canonical", "alternate"].includes(attrs?.rel)) &&
        !(tag === "meta" && attrs?.property === "og:url"),
    );
  }
});
