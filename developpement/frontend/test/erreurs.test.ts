// CA14 : lecture des erreurs, y compris la forme de home-assistant-js-websocket.
import { describe, expect, it } from "vitest";
import { codeErreur, champsErreur, texteServeur, traduireErreur, vivant } from "../src/api/erreurs.ts";
import { definirLangue } from "../src/i18n/langue.ts";
import { PERTE_CONNEXION, PERTE_CONNEXION_BRUTE } from "./outils/fausse-connexion.ts";

describe("codeErreur", () => {
  it("lit le code au premier niveau (refus du serveur)", () => {
    expect(codeErreur({ code: "unauthorized", message: "x" })).toBe("unauthorized");
  });

  it("lit le code d'une commande perdue (forme {type, success, error})", () => {
    expect(codeErreur(PERTE_CONNEXION)).toBe(3);
    expect(codeErreur(PERTE_CONNEXION_BRUTE)).toBe(3);
  });

  it("rien d'exploitable : undefined", () => {
    expect(codeErreur(null)).toBeUndefined();
    expect(codeErreur({})).toBeUndefined();
    expect(codeErreur({ error: "texte" })).toBeUndefined();
    expect(codeErreur("x")).toBeUndefined();
  });
});

describe("traduireErreur", () => {
  it("connexion perdue, forme réelle : texte dédié", () => {
    expect(traduireErreur(PERTE_CONNEXION)).toEqual({
      titre: "Connexion perdue",
      texte: "Le déplacement n'a pas été enregistré.",
    });
    expect(traduireErreur(PERTE_CONNEXION_BRUTE, false).titre).toBe("Connexion perdue");
  });

  it("le message imbriqué est repris s'il n'y en a pas au premier niveau", () => {
    expect(
      traduireErreur({ type: "result", success: false, error: { code: "conflict", message: "Déjà pris." } }),
    ).toEqual({ titre: "Action impossible", texte: "Déjà pris." });
  });
});

// Lot P3-f, CA17 (analyse 3.8, repli Q1) : en français, le message du serveur ;
// dans une autre langue, un texte du dictionnaire choisi par le code.
describe("erreurs dans la langue de l'écran (CA17)", () => {
  const refus = (code: string, message: string, extra: Record<string, unknown> = {}) => ({ code, message, ...extra });

  it("P3-k (CA21) : limite_envies, dans les deux langues et dans une notification", () => {
    const e = refus("limite_envies", "C'est tout pour aujourd'hui, reviens demain !");
    expect(texteServeur(e)).toBe("C'est tout pour aujourd'hui, reviens demain !");
    expect(traduireErreur(e)).toEqual({
      titre: "Limite atteinte",
      texte: "C'est tout pour aujourd'hui, reviens demain !",
    });
    definirLangue("en");
    expect(texteServeur(e)).toBe("That's all for today, come back tomorrow!");
    definirLangue("fr");
  });

  it("français : le message du serveur, inchangé", () => {
    expect(texteServeur(refus("unauthorized", "Seul un parent peut le faire."))).toBe("Seul un parent peut le faire.");
    expect(traduireErreur(refus("not_found", "Ticket introuvable."))).toEqual({ titre: "Introuvable", texte: "Ticket introuvable." });
    expect(texteServeur({})).toBeUndefined();
  });

  it.each([
    ["unauthorized", "Action refused", "You're not allowed to do this."],
    ["invalid_format", "Action refused", "Some fields aren't valid."],
    ["conflict", "Action not possible", "This can't be done right now."],
    ["not_found", "Not found", "Not found: it may have been deleted."],
    ["limite_en_cours", "Limit reached", "Finish a task first: the work-in-progress limit is reached."],
    ["autre_code", "Error", "This can't be done right now."],
  ])("anglais, %s : texte du dictionnaire, jamais le message français", (code, titre, texte) => {
    definirLangue("en");
    const r = traduireErreur(refus(code, "Message français du serveur."));
    expect(r).toEqual({ titre, texte });
  });

  it("anglais : étoiles reconstruites, champs fautifs gardés, rien sans message", () => {
    definirLangue("en");
    expect(texteServeur(refus("etoiles_insuffisantes", "Il manque 2 étoiles.", { manque: 2 }))).toBe("2 more stars needed.");
    expect(texteServeur(refus("etoiles_insuffisantes", "Il manque des étoiles."))).toBe("This can't be done right now.");
    const avecChamps = refus("invalid_format", "Titre trop long.", { champs: ["titre"] });
    expect(champsErreur(avecChamps)).toEqual(["titre"]);
    expect(texteServeur({ code: "x" })).toBeUndefined();
    expect(traduireErreur({ code: "version_conflict" }).titre).toBe("Task changed elsewhere");
  });

  it("vivant : le message se recalcule dans la nouvelle langue", () => {
    const m = vivant(() => traduireErreur(refus("conflict", "Impossible pour l'instant.")));
    expect(m.texte).toBe("Impossible pour l'instant.");
    definirLangue("en");
    expect(m.recalculer?.()).toMatchObject({ titre: "Action not possible", texte: "This can't be done right now." });
  });
});
