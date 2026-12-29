import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/**
 * Vérifie les contrastes de la palette, dans les deux thèmes et en contraste
 * renforcé, à partir des jetons de `globals.css`.
 *
 * Lighthouse ne voit que l'état initial de la page : les couleurs qui
 * n'apparaissent qu'après un essai — la victoire, la série, l'effacement — lui
 * échappent. Une retouche de palette pouvait donc casser l'accessibilité sans
 * qu'aucun audit ne le remarque. Ce contrôle, lui, lit chaque jeton.
 *
 * Il vérifie aussi que les deux déclarations du thème sombre (la requête média
 * et l'attribut forcé) restent identiques : elles sont écrites deux fois, et
 * deux copies finissent toujours par diverger.
 */
const ROOT = join(import.meta.dirname, '..');
const css = await readFile(join(ROOT, 'src/app/globals.css'), 'utf8');

type Tokens = Record<string, string>;

/** Les jetons hexadécimaux du premier bloc qui suit `selector`, à partir de
 *  l'index `from`. */
function block(selector: string, from = 0): { tokens: Tokens; end: number } {
    const start = css.indexOf(selector, from);
    if (start < 0) throw new Error(`Bloc introuvable : ${selector}`);
    const open = css.indexOf('{', start);
    const close = css.indexOf('}', open);
    const body = css.slice(open + 1, close);
    const tokens: Tokens = {};
    for (const [, name, value] of body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})\b/g)) {
        tokens[name!] = value!.toLowerCase();
    }
    return { tokens, end: close };
}

const light = block(':root {').tokens;
const darkMedia = block(":root:not([data-theme='light']) {").tokens;
const darkForced = block(":root[data-theme='dark'] {").tokens;

// Les trois blocs de contraste renforcé, dans l'ordre du fichier.
const moreStart = css.indexOf('@media (prefers-contrast: more)');
const moreLight = block(':root {', moreStart);
const moreDarkMedia = block(":root:not([data-theme='light']) {", moreLight.end);
const moreDarkForced = block(":root[data-theme='dark'] {", moreDarkMedia.end);

function luminance(hex: string): number {
    const channel = (i: number) => {
        const c = parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

function ratio(a: string, b: string): number {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
    return (hi + 0.05) / (lo + 0.05);
}

/** [premier plan, fond, seuil] */
const PAIRS: [string, string, number][] = [
    ...['ink', 'ink-muted', 'accent', 'win', 'lamp', 'danger'].flatMap(
        (fg) =>
            [
                [fg, 'bg', 4.5],
                [fg, 'surface', 4.5],
            ] as [string, string, number][],
    ),
    // Texte courant posé sur les fonds en creux (jours injouables, puces).
    ['ink', 'sunken', 4.5],
    ['ink-muted', 'sunken', 4.5],
    ['accent-ink', 'accent', 4.5],
    ['win', 'win-soft', 4.5],
    ['ink', 'win-soft', 4.5],
    ['ink', 'land', 4.5],
    ['line-strong', 'bg', 3],
    ['line-strong', 'surface', 3],
    ['coast', 'land', 3],
];

const failures: string[] = [];
let checked = 0;

function check(name: string, tokens: Tokens) {
    for (const [fg, bg, min] of PAIRS) {
        const a = tokens[fg];
        const b = tokens[bg];
        if (!a || !b) {
            failures.push(`${name} : jeton absent (${fg} ou ${bg})`);
            continue;
        }
        const r = ratio(a, b);
        checked++;
        if (r < min) failures.push(`${name} : ${fg} sur ${bg} = ${r.toFixed(2)}:1, sous ${min}:1`);
    }
}

check('clair', light);
check('sombre', { ...light, ...darkMedia });
check('clair, contraste renforcé', { ...light, ...moreLight.tokens });
check('sombre, contraste renforcé', { ...light, ...darkMedia, ...moreDarkMedia.tokens });

for (const [a, b, label] of [
    [darkMedia, darkForced, 'thème sombre'],
    [moreDarkMedia.tokens, moreDarkForced.tokens, 'contraste renforcé sombre'],
] as [Tokens, Tokens, string][]) {
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
        if (a[key] !== b[key]) {
            failures.push(`${label} : --${key} vaut ${a[key]} par la requête média et ${b[key]} forcé`);
        }
    }
}

if (failures.length > 0) {
    throw new Error(`Contrastes insuffisants ou thèmes divergents :\n  ${failures.join('\n  ')}`);
}

console.log(`check-contrast: ${checked} paires vérifiées, toutes au-dessus de leur seuil.`);
