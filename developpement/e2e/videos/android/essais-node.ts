/**
 * Tests des lectures de l'outillage Android (complément du 11/12/2026),
 * sans émulateur : node --test developpement/e2e/videos/android/essais-node.ts
 * (nom sans « .test » : le testDir de playwright.videos.config.ts ne le prend pas)
 * (lancés par tests/test_video_studio.py quand Node 22.18 ou plus est là).
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { configAvd } from "./avd.ts";
import { COMPANION, RE_TABLEAU, URL_APK } from "./companion.ts";
import { centre, lireNoeuds, trouver } from "./ecran.ts";
import { effacables, lireNotification } from "./telephone.ts";

const XML = `<?xml version='1.0' encoding='UTF-8' standalone='yes' ?><hierarchy rotation="0">
<node index="0" text="" resource-id="" class="android.widget.FrameLayout" package="io.homeassistant.companion.android.minimal" content-desc="" clickable="false" bounds="[0,0][780,1688]">
<node index="0" text="What is your Home&#160;Assistant address?" resource-id="" class="android.widget.TextView" package="io.homeassistant.companion.android.minimal" content-desc="" clickable="false" bounds="[32,592][748,827]" />
<node index="1" text="Allow notifications" resource-id="" class="android.widget.TextView" package="io.homeassistant.companion.android.minimal" content-desc="" clickable="false" bounds="[270,1400][510,1433]" />
<node index="2" text="Valider" resource-id="com.android.systemui:id/action0" class="android.widget.Button" package="com.android.systemui" content-desc="Valider" clickable="true" bounds="[152,600][288,696]" />
<node index="3" text="« Mettre la table » &amp; co" resource-id="" class="android.widget.TextView" package="com.android.systemui" content-desc="" clickable="false" bounds="[0,0][10,10]" />
</node></hierarchy>`;

test("lireNoeuds : textes décodés, bornes et classes", () => {
  const noeuds = lireNoeuds(XML);
  assert.equal(noeuds.length, 5);
  assert.equal(noeuds[1]?.texte, "What is your Home Assistant address?");
  assert.equal(noeuds[4]?.texte, "« Mettre la table » & co");
  const bouton = trouver(noeuds, /^Valider$/);
  assert.ok(bouton?.cliquable);
  assert.deepEqual(bouton?.bornes, [152, 600, 288, 696]);
  assert.deepEqual(centre(bouton!), [220, 648]);
  // Le titre « Allow notifications? » ne doit pas passer pour le bouton.
  assert.equal(trouver(noeuds, /^Allow notifications\?$/i), undefined);
  assert.ok(trouver(noeuds, /^What is your Home Assistant address\?$/i));
});

test("lireNotification : la notification « À vérifier » du Kanban seulement", () => {
  const sortie = [
    "  NotificationRecord(0x1: pkg=io.homeassistant.companion.android.minimal user=UserHandle{0} id=1 tag=null importance=2 key=x: Notification(channel=Websocket))",
    "      android.title=String (Connected to Home Assistant)",
    "      android.text=String (Listening)",
    "  NotificationRecord(0x2: pkg=io.homeassistant.companion.android.minimal user=UserHandle{0} id=2 tag=kanban_familial_verification_abc importance=3 key=y: Notification(channel=general))",
    "      android.title=SpannableString (Kanban · À vérifier)\r",
    "      android.text=String (Inès a fini)",
    "      android.bigText=SpannableString (Inès a fini « Mettre la table » : à vérifier.)",
  ].join("\n");
  assert.deepEqual(lireNotification(sortie), {
    titre: "Kanban · À vérifier",
    message: "Inès a fini « Mettre la table » : à vérifier.",
  });
  assert.equal(lireNotification(sortie.replace(/pkg=io\.homeassistant[^ ]*/g, "pkg=autre.app")), null);
  assert.equal(lireNotification(""), null);
});

test("RE_TABLEAU : le tableau de bord, pas la page de connexion", () => {
  assert.ok(RE_TABLEAU.test("Overview – Home Assistant"));
  assert.ok(RE_TABLEAU.test("Kanban familial – Home Assistant"));
  assert.ok(!RE_TABLEAU.test("Home Assistant"));
  assert.ok(!RE_TABLEAU.test(""));
});

test("APK épinglé : release officielle, somme SHA-256", () => {
  assert.match(COMPANION.sha256, /^[0-9a-f]{64}$/);
  assert.equal(COMPANION.fichier, "app-minimal-release.apk");
  assert.ok(URL_APK.startsWith("https://github.com/home-assistant/android/releases/download/"));
  assert.ok(URL_APK.includes(`/${COMPANION.version}/`));
});

test("configAvd : téléphone de 390×844 dp, image du SDK", () => {
  const config = configAvd("system-images;android-37.0;google_apis;x86_64", "kanban-video");
  assert.match(config, /^hw\.lcd\.width=780$/m);
  assert.match(config, /^hw\.lcd\.height=1688$/m);
  assert.match(config, /^hw\.lcd\.density=320$/m);
  assert.match(config, /^image\.sysdir\.1=system-images\/android-37\.0\/google_apis\/x86_64\/$/m);
  assert.match(config, /^PlayStore\.enabled=false$/m);
  assert.match(config, /^kf\.video=1$/m);
  assert.match(configAvd("system-images;android-37.0;google_apis_playstore;x86_64"), /^PlayStore\.enabled=true$/m);
  assert.throws(() => configAvd("n'importe quoi"));
});

test("effacables : ni la connexion directe ni les services", () => {
  const sortie = [
    "    NotificationRecord(0x1: pkg=io.homeassistant.companion.android.minimal user=UserHandle{0} id=65423 tag=null importance=2 key=k: Notification(channel=Websocket flags=ONGOING_EVENT|SILENT color=0x00000000))",
    "    NotificationRecord(0x2: pkg=io.homeassistant.companion.android.minimal user=UserHandle{0} id=42 tag=null importance=2 key=k: Notification(channel=Sensor Worker flags=NO_CLEAR|FOREGROUND_SERVICE color=0x00000000))",
    "    NotificationRecord(0x3: pkg=io.homeassistant.companion.android.minimal user=UserHandle{0} id=7 tag=kanban_familial_fini_x importance=3 key=k: Notification(channel=general flags=AUTO_CANCEL color=0x00000000))",
    "    NotificationRecord(0x4: pkg=android user=UserHandle{0} id=8 tag=null importance=2 key=k: Notification(channel=PHYSICAL_KEYBOARD flags=0x0 color=0x00000000))",
  ].join("\n");
  assert.deepEqual(effacables(sortie), ["io.homeassistant.companion.android.minimal", "android"]);
  assert.deepEqual(effacables(""), []);
});
