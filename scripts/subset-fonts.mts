import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import subsetFont from 'subset-font';

/**
 * Réduit les polices à ce que le site emploie réellement.
 *
 * Les fichiers de Fontsource portent toute la plage de graisses et un jeu latin
 * complet. Le site n'utilise que 400 à 700 et l'alphabet latin étendu : le
 * reste voyage sur le réseau pour rien, et la police de texte est sur le chemin
 * critique du plus grand rendu.
 *
 * Trois familles, un rôle chacune :
 * — Atkinson Hyperlegible Next pour le texte et l'interface : dessinée pour
 *   distinguer I/l/1 et O/0, ce qu'on fait en tapant un nom de pays ;
 * — Newsreader pour les titres, et son italique pour ce que la cartographie
 *   écrit en italique — l'hydrographie, les directions, le nom révélé ;
 * — B612 Mono pour les seules valeurs mesurées : dessinée pour les écrans de
 *   cockpit, elle aligne les chiffres en colonne sans dépendre de `tnum`.
 *
 * ⚠️ Le jeu de caractères doit couvrir les QUATRE langues et les 168 noms de
 * pays. Un caractère absent s'affiche en carré vide, et seulement dans la langue
 * concernée — le genre de défaut qu'on ne voit jamais en développant en
 * français. `npm run check:fonts` le vérifie sur le contenu réel.
 */
const ROOT = new URL('..', import.meta.url).pathname;

/** Latin de base + latin étendu A et B, puis la ponctuation employée. Le
 *  trait d'union insécable sert aux étiquettes compactes (« sud‑ouest »). */
export const CHARSET =
    Array.from({ length: 0x24f - 0x20 + 1 }, (_, i) => String.fromCodePoint(0x20 + i)).join('') +
    '\u202f€—–‑…«»‘’“”„°′″·×→↑↓←↗↘↙↖№';

/**
 * La mono n'écrit que des VALEURS : chiffres, unités, abréviations cardinales,
 * séparateurs de milliers. L'ASCII imprimable suffit, plus les espaces
 * insécables (`Intl` sépare les milliers français par une espace fine
 * insécable, U+202F) et les signes de mesure. Réduite à ça, elle pèse moitié
 * moins — et tout texte qui s'y égarerait retomberait sur la mono du système,
 * pas sur un carré vide.
 */
export const MONO_CHARSET =
    Array.from({ length: 0x7e - 0x20 + 1 }, (_, i) => String.fromCodePoint(0x20 + i)).join('') +
    '\u00a0\u202f°′−‑×…’';

const VARIABLE = 'node_modules/@fontsource-variable';

const FONTS = [
    {
        source: `${VARIABLE}/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2`,
        target: 'src/fonts/atkinson-hyperlegible-next-latin-wght-normal.woff2',
        axes: { wght: { min: 400, max: 700 } },
    },
    {
        source: `${VARIABLE}/newsreader/files/newsreader-latin-wght-normal.woff2`,
        target: 'src/fonts/newsreader-latin-wght-normal.woff2',
        // Les titres sont tous en 600 : la plage entière pesait 9 Ko de plus,
        // juste au-dessus du budget, pour des graisses que rien n'emploie.
        axes: { wght: { min: 500, max: 600 } },
    },
    {
        source: `${VARIABLE}/newsreader/files/newsreader-latin-wght-italic.woff2`,
        target: 'src/fonts/newsreader-latin-wght-italic.woff2',
        // L'italique sert aux légendes (400) et au nom révélé (600).
        axes: { wght: { min: 400, max: 600 } },
    },
    // B612 Mono n'existe qu'en graisses statiques : pas d'axe à réduire.
    {
        source: 'node_modules/@fontsource/b612-mono/files/b612-mono-latin-400-normal.woff2',
        target: 'src/fonts/b612-mono-latin-400-normal.woff2',
        charset: MONO_CHARSET,
    },
    {
        source: 'node_modules/@fontsource/b612-mono/files/b612-mono-latin-700-normal.woff2',
        target: 'src/fonts/b612-mono-latin-700-normal.woff2',
        charset: MONO_CHARSET,
    },
];

let total = 0;
type Font = {
    source: string;
    target: string;
    axes?: Record<string, { min: number; max: number }>;
    charset?: string;
};

for (const { source, target, axes, charset } of FONTS as Font[]) {
    const before = await readFile(join(ROOT, source));
    const after = await subsetFont(before, charset ?? CHARSET, {
        targetFormat: 'woff2',
        ...(axes ? { variationAxes: axes } : {}),
    });
    await writeFile(join(ROOT, target), after);
    total += after.length;
    const gain = Math.round(100 - (100 * after.length) / before.length);
    console.log(
        `subset-fonts: ${target.split('/').pop()} — ${(before.length / 1024).toFixed(1)} Ko → ${(after.length / 1024).toFixed(1)} Ko (−${gain} %)`,
    );
}
// Budget : 120 Ko pour les cinq fichiers. Au-delà, c'est qu'une graisse ou un
// alphabet inutile s'est glissé dans le sous-ensemble.
console.log(`subset-fonts: total ${(total / 1024).toFixed(1)} Ko`);
if (total > 120 * 1024) throw new Error('Polices au-delà du budget de 120 Ko.');
