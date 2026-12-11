/**
 * Le « téléphone d'essai » de Claire (lot P4-b, analyse 6.4).
 *
 * Pas d'app Companion dans la HA jetable : on enregistre pour Claire une app
 * par l'API d'enregistrement de mobile_app (POST /api/mobile_app/registrations,
 * avec son jeton), qui accepte le « local push » (app_data.
 * push_websocket_channel). Pendant la prise, on ouvre le canal
 * (mobile_app/push_notification_channel) : l'intégration trouve l'app par le
 * compte de Claire et lui envoie la vraie notification « À vérifier ».
 *
 * Le texte reçu est écrit dans notification.json, **filtré** : titre,
 * message, titres des boutons et chemin du lien. Ni jeton, ni webhook_id,
 * ni identifiant d'action (il contient le jeton de l'attente). Le
 * webhook_id est gardé dans .auth/comptes.json (clé « webhook_id »), purgé
 * des artefacts comme les jetons.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { ClientHA, FICHIER_COMPTES, attendre, lireComptes, masquer, rest } from "../../outils/ha.ts";

interface Enregistrement {
  webhook_id: string;
}

/** Ce qu'on garde d'une notification reçue. */
export interface NotificationRecue {
  titre: string;
  message: string;
  boutons: string[];
  lien: string | null;
}

/** Enregistre le téléphone d'essai de Claire ; renvoie le nom du service notify. */
export async function enregistrerTelephone(nom: string): Promise<void> {
  const comptes = lireComptes() as ReturnType<typeof lireComptes> & { telephone?: Enregistrement };
  if (comptes.telephone?.webhook_id) return;
  const reponse = await rest<Enregistrement>("/api/mobile_app/registrations", {
    jeton: comptes.longue_duree,
    corps: {
      device_id: "telephone-essai-videos",
      app_id: "kanban.familial.videos",
      app_name: "Kanban familial (vidéos)",
      app_version: "1.0",
      device_name: nom,
      manufacturer: "Essai",
      model: "Essai",
      os_name: "Essai",
      os_version: "1",
      supports_encryption: false,
      app_data: { push_websocket_channel: true },
    },
  });
  masquer(reponse.webhook_id);
  const contenu = JSON.parse(readFileSync(FICHIER_COMPTES, "utf-8")) as Record<string, unknown>;
  contenu.telephone = { webhook_id: reponse.webhook_id };
  writeFileSync(FICHIER_COMPTES, JSON.stringify(contenu, null, 2), { mode: 0o600 });
  // Le service notify de l'app arrive un peu après l'enregistrement.
  await attendre(
    "service notify du téléphone d'essai",
    () => rest<{ domain: string; services: Record<string, unknown> }[]>("/api/services", { jeton: comptes.longue_duree }),
    (domaines) =>
      Object.keys(domaines.find((d) => d.domain === "notify")?.services ?? {}).some((s) => s.startsWith("mobile_app_")),
    30000,
  ).catch(() => console.warn("Téléphone d'essai : service notify pas encore vu (on continue)."));
}

/** Écoute le canal de « local push » du téléphone d'essai. */
export async function ecouterTelephone(): Promise<{ recues: NotificationRecue[]; fermer: () => void }> {
  const comptes = lireComptes() as ReturnType<typeof lireComptes> & { telephone?: Enregistrement };
  const recues: NotificationRecue[] = [];
  const webhook = comptes.telephone?.webhook_id;
  if (!webhook) return { recues, fermer: () => undefined };
  const client = await ClientHA.ouvrir(comptes.longue_duree);
  try {
    await client.abonner(
      "mobile_app/push_notification_channel",
      (evenement) => {
        const e = evenement as {
          title?: string;
          message?: string;
          data?: { url?: string; actions?: { title?: string }[] };
        };
        // Un message « clear_notification » (effacement) n'a pas de titre.
        if (!e.message || e.message === "clear_notification") return;
        recues.push({
          titre: String(e.title ?? ""),
          message: String(e.message),
          boutons: (e.data?.actions ?? []).map((a) => String(a.title ?? "")).filter(Boolean),
          lien: typeof e.data?.url === "string" && e.data.url.startsWith("/") ? e.data.url : null,
        });
      },
      { webhook_id: webhook, support_confirm: false },
    );
  } catch (erreur) {
    console.warn(`Téléphone d'essai : canal refusé (${JSON.stringify(erreur)}).`);
    client.fermer();
    return { recues, fermer: () => undefined };
  }
  return { recues, fermer: () => client.fermer() };
}
