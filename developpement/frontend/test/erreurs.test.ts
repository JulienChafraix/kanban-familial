// CA14 : lecture des erreurs, y compris la forme de home-assistant-js-websocket.
import { describe, expect, it } from "vitest";
import { codeErreur, traduireErreur } from "../src/api/erreurs.ts";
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
