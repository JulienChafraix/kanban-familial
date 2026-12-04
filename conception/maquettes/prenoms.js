// Génère la version publiée du canevas, avec les vrais prénoms, à partir des maquettes du dépôt.
//
// Le dépôt garde des prénoms fictifs ; le canevas (privé) montre les vrais. Les deux versions
// restent identiques au prénom près, parce que la version publiée est toujours tirée de celle
// du dépôt :
//   1. modifier les fichiers de project/ (prénoms fictifs) ;
//   2. lancer « node conception/maquettes/prenoms.js » ;
//   3. publier le canevas depuis conception/maquettes/publie/ (root), jamais depuis project/.
//
// Les vrais prénoms sont dans prenoms.local.json, à côté de ce script, hors du dépôt
// (.gitignore) : { "Fictif": "Vrai", ... }. Le dossier publie/ est lui aussi hors du dépôt.
const fs = require('fs');
const path = require('path');

const here = __dirname;
const src = path.join(here, 'project');
const out = path.join(here, 'publie', 'project');
const mapFile = path.join(here, 'prenoms.local.json');

if (!fs.existsSync(mapFile)) {
  console.error('prenoms.local.json introuvable : il n’existe que dans le dossier principal du projet, pas dans les worktrees.');
  process.exit(1);
}
const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'));
const fakes = Object.keys(map).filter((k) => map[k] !== k);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const vowel = (s) => /^[aeiouyàâéèêëîïôûüh]/i.test(s);

// Un prénom entier, avec l'élision qui le précède : « de » devient « d’ » devant un vrai prénom qui commence par une voyelle, et inversement.
const re = new RegExp(`(?<!\\p{L})((?:[dD]e |[qQ]ue |[dD]’|[qQ]u’)?)(${fakes.map(esc).join('|')})(?!\\p{L})`, 'gu');
const swap = (text) => text.replace(re, (m, before, fake) => {
  const real = map[fake];
  if (!before) return real;
  const d = before[0];
  const isDe = /^[dD]/.test(before);
  if (vowel(real)) return (isDe ? d + '’' : d + 'u’') + real;
  return (isDe ? d + 'e ' : d + 'ue ') + real;
});

// Les phrases qui disent que les prénoms sont fictifs.
const notes = [
  ['Prénoms fictifs. La famille compte des parents et des enfants, dont certains ne lisent pas encore ; les vrais prénoms ne sont saisis que dans Paramètres, à l\'installation.',
   'Vrais prénoms : cette version du canevas reste privée. Le dépôt garde les mêmes maquettes avec des prénoms fictifs.'],
  ['Les parents et les enfants, avec des prénoms fictifs.', 'Les parents et les enfants, avec leurs vrais prénoms.']
];

fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync(out)) fs.rmSync(path.join(out, f), { recursive: true, force: true });
let changed = 0;
for (const f of fs.readdirSync(src)) {
  if (!/\.(dc\.html|json)$/.test(f)) continue;
  let s = fs.readFileSync(path.join(src, f), 'utf8');
  const before = s;
  s = swap(s);
  for (const [a, b] of notes) s = s.split(a).join(b);
  if (f === 'canvas.json') JSON.parse(s);
  const left = s.match(new RegExp(`(?<!\\p{L})(${fakes.map(esc).join('|')})(?!\\p{L})`, 'gu'));
  if (left) { console.error(`${f} : prénom fictif restant (${left.join(', ')})`); process.exit(1); }
  fs.writeFileSync(path.join(out, f), s);
  if (s !== before) changed++;
}
console.log(`publie/project prêt : ${changed} fichier(s) aux vrais prénoms.`);
