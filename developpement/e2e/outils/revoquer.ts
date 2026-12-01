/**
 * Révocation de tous les jetons de la HA de test (relecture P4, tour 1).
 *
 * Lancé par e2e.yml après les tests, avant le dépôt des artefacts :
 *   node outils/revoquer.ts
 *
 * Les traces de Playwright contiennent les jetons des comptes (script
 * d'initialisation, en-têtes Authorization). Pour chaque compte de
 * .auth/comptes.json, on obtient un jeton d'accès neuf par son jeton de
 * rafraîchissement, puis on envoie « auth/delete_all_refresh_tokens » (HA
 * 2026.11.3, composant auth) : tous les jetons de rafraîchissement de
 * l'utilisateur sont supprimés, jeton longue durée compris. Les jetons
 * d'accès qui en découlent, même ceux que le frontend a rafraîchis
 * lui-même, deviennent invalides.
 *
 * Puis on vérifie : aucun jeton de rafraîchissement ne marche plus, et
 * l'API refuse (401) le jeton longue durée et chaque jeton d'accès connu.
 * Le script échoue sinon. Aucune valeur n'est affichée.
 *
 * Sans comptes (HA pas démarrée) ou sans HA joignable (conteneur arrêté,
 * jetons inutilisables), il n'y a rien à révoquer.
 */
import { existsSync } from "node:fs";
import { CLIENT_ID, ClientHA, FICHIER_COMPTES, HA_URL, lireComptes } from "./ha.ts";

async function jetonFrais(refresh: string): Promise<string | null> {
  const reponse = await fetch(`${HA_URL}/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: refresh, client_id: CLIENT_ID }),
  });
  const texte = await reponse.text();
  if (!reponse.ok) return null;
  const jeton = (JSON.parse(texte) as { access_token?: string }).access_token ?? null;
  if (jeton && process.env.GITHUB_ACTIONS === "true") console.log(`::add-mask::${jeton}`);
  return jeton;
}

async function accepte(jeton: string): Promise<boolean> {
  const reponse = await fetch(`${HA_URL}/api/`, { headers: { Authorization: `Bearer ${jeton}` } });
  await reponse.arrayBuffer();
  return reponse.status !== 401 && reponse.status !== 403;
}

async function joignable(): Promise<boolean> {
  try {
    const reponse = await fetch(`${HA_URL}/api/onboarding`, { signal: AbortSignal.timeout(10000) });
    await reponse.arrayBuffer();
    return true;
  } catch {
    return false;
  }
}

async function principal(): Promise<number> {
  if (!existsSync(FICHIER_COMPTES)) {
    console.log("Aucun compte de la HA de test : rien à révoquer.");
    return 0;
  }
  if (!(await joignable())) {
    console.log("HA de test injoignable (arrêtée) : ses jetons ne servent plus à rien.");
    return 0;
  }
  const contenu = lireComptes();
  const comptes = Object.entries(contenu.comptes);

  for (const [nom, compte] of comptes) {
    const acces = await jetonFrais(compte.jetons.refresh_token);
    if (!acces) {
      console.log(`${nom} : jeton de rafraîchissement déjà invalide.`);
      continue;
    }
    const client = await ClientHA.ouvrir(acces);
    try {
      await client.envoyer("auth/delete_all_refresh_tokens", { delete_current_token: true });
    } finally {
      client.fermer();
    }
    console.log(`${nom} : jetons révoqués.`);
  }

  // Vérification : plus rien ne passe.
  const encoreValides: string[] = [];
  for (const [nom, compte] of comptes) {
    if (await jetonFrais(compte.jetons.refresh_token)) encoreValides.push(`${nom} (rafraîchissement)`);
    const acces = [compte.jetons.access_token, ...(compte.anciens_jetons ?? [])];
    for (const [i, jeton] of acces.entries()) {
      if (await accepte(jeton)) encoreValides.push(`${nom} (jeton d'accès ${i + 1})`);
    }
  }
  if (await accepte(contenu.longue_duree)) encoreValides.push("jeton longue durée");
  if (encoreValides.length) {
    console.error(`::error::Jetons encore valides après révocation : ${encoreValides.join(", ")}`);
    return 1;
  }
  console.log(`${comptes.length} comptes : tous les jetons sont révoqués (vérifié).`);
  return 0;
}

process.exitCode = await principal();
