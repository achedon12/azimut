import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import opentype from 'opentype.js';
import sharp from 'sharp';
import subsetFont from 'subset-font';
import { fr } from '../src/i18n/dictionaries/fr.ts';
import { en } from '../src/i18n/dictionaries/en.ts';
import { es } from '../src/i18n/dictionaries/es.ts';
import { de } from '../src/i18n/dictionaries/de.ts';
import { COUNTRIES } from '../src/data/countries.ts';
import { bearing, distanceKm, MAX_DISTANCE_KM } from '../src/lib/geo.ts';

// Les SVG de `public/` sont la SOURCE des icônes ; l'image de partage, elle,
// est décrite ici parce qu'elle est PARAMÉTRÉE PAR LANGUE. Les PNG produits
// sont versionnés : la construction Docker n'a ni sharp ni polices.
const ROOT = join(import.meta.dirname, '..');

// Les couleurs de la carte de jour — les mêmes valeurs que `globals.css`.
const C = {
    bg: '#edf2f0',
    surface: '#fafbf8',
    ink: '#13233a',
    muted: '#475a6b',
    line: '#b7c6c9',
    accent: '#a3195f',
    land: '#e6d6a3',
    water: '#9fc3d1',
    depth: ['#1e3d6e', '#2c6a98', '#4f9bb0', '#86c0bc', '#e9ce73'],
};

/**
 * Le texte VECTORISÉ. librsvg, sous sharp, ne connaît que les polices du
 * système (DejaVu, le plus souvent) : l'image aurait une autre typographie que
 * le site. On convertit donc chaque ligne en chemin avec opentype.js, à partir
 * des polices du site instanciées à la graisse voulue.
 *
 * opentype.js ne lit pas le woff2 : subset-font le décompresse en sfnt, et
 * fige l'axe de graisse au passage.
 */
async function font(file: string, wght: number) {
    const source = await readFile(join(ROOT, 'node_modules', file));
    const sfnt = await subsetFont(source, Array.from({ length: 0x24f - 0x20 }, (_, i) => String.fromCodePoint(0x20 + i)).join('') + '’—…«»“”„', {
        targetFormat: 'sfnt',
        variationAxes: { wght },
    });
    return opentype.parse(sfnt.buffer.slice(sfnt.byteOffset, sfnt.byteOffset + sfnt.byteLength));
}

const serif = await font('@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2', 600);
const serifItalic = await font('@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2', 500);
const sans = await font('@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2', 400);
const sansBold = await font('@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2', 700);

function text(f: opentype.Font, value: string, x: number, y: number, size: number, fill: string): string {
    return `<path d="${f.getPath(value, x, y, size).toPathData(1)}" fill="${fill}"/>`;
}

/** Coupe une phrase en lignes de `max` pixels au plus. */
function wrap(f: opentype.Font, value: string, size: number, max: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of value.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (f.getAdvanceWidth(next, size) > max && line) {
            lines.push(line);
            line = word;
        } else line = next;
    }
    if (line) lines.push(line);
    return lines;
}

/** Le cadre gradué : filet, puis bande de segments alternés tous les 16 px. */
function neatline(x: number, y: number, w: number, h: number): string {
    const seg = (x1: number, y1: number, len: number, horizontal: boolean) => {
        let d = '';
        for (let t = 0; t < len; t += 32) {
            const l = Math.min(16, len - t);
            d += horizontal ? `M${x1 + t} ${y1}h${l}` : `M${x1} ${y1 + t}v${l}`;
        }
        return d;
    };
    const i = 4; // retrait de la bande
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${C.ink}" stroke-width="1.5"/>
    <rect x="${x + i}" y="${y + i}" width="${w - 2 * i}" height="${h - 2 * i}" fill="none" stroke="${C.ink}" stroke-width="1"/>
    <path d="${seg(x + i, y + i + 2, w - 2 * i, true)}${seg(x + i, y + h - i - 2, w - 2 * i, true)}${seg(x + i + 2, y + i, h - 2 * i, false)}${seg(x + w - i - 2, y + i, h - 2 * i, false)}" stroke="${C.ink}" stroke-width="4"/>`;
}

// Une silhouette reconnaissable pour l'image de partage — l'Italie, dont la
// forme se lit même en vignette. Elle ne dévoile aucune partie : ce n'est pas
// le pays du jour, seulement une illustration du principe.
const SAMPLE = COUNTRIES.find((c) => c.code === 'IT')!;

/** La rose d'exemple : trois essais vus depuis l'Italie, à leur vraie place. */
function rose(cx: number, cy: number, R: number): string {
    let out = `<circle cx="${cx}" cy="${cy}" r="${R + 10}" fill="${C.surface}" stroke="${C.ink}" stroke-width="1.5"/>`;
    for (const km of [500, 2000, 5000, 10000]) {
        out += `<circle cx="${cx}" cy="${cy}" r="${(R * Math.sqrt(km / MAX_DISTANCE_KM)).toFixed(1)}" fill="none" stroke="${C.line}" stroke-width="1"/>`;
    }
    out += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${C.muted}" stroke-width="1.2"/>`;
    let ticks = '';
    for (let a = 0; a < 360; a += 10) {
        const r2 = R + (a % 30 === 0 ? 8 : 4);
        const s = Math.sin((a * Math.PI) / 180);
        const c = -Math.cos((a * Math.PI) / 180);
        ticks += `M${(cx + R * s).toFixed(1)} ${(cy + R * c).toFixed(1)}L${(cx + r2 * s).toFixed(1)} ${(cy + r2 * c).toFixed(1)}`;
    }
    out += `<path d="${ticks}" stroke="${C.muted}" stroke-width="1.2"/>`;
    out += `<path d="M${cx} ${cy - R + 2}l5 13-5-3-5 3Z" fill="${C.accent}"/>`;
    ['BR', 'IN', 'EG'].forEach((code, i) => {
        const c = COUNTRIES.find((k) => k.code === code)!;
        const km = distanceKm(c.center, SAMPLE.center);
        const a = (bearing(SAMPLE.center, c.center) * Math.PI) / 180;
        const r = R * Math.sqrt(Math.min(km, MAX_DISTANCE_KM) / MAX_DISTANCE_KM);
        const x = cx + r * Math.sin(a);
        const y = cy - r * Math.cos(a);
        const closeness = 1 - Math.sqrt(km / MAX_DISTANCE_KM);
        const tier = closeness >= 0.9 ? 4 : closeness >= 0.7 ? 3 : closeness >= 0.45 ? 2 : 1;
        out += `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${cx}" y2="${cy}" stroke="${i === 2 ? C.accent : C.muted}" stroke-width="2" stroke-dasharray="6 4"/>`;
        out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7" fill="${C.depth[tier]}" stroke="${C.ink}" stroke-width="1.6"/>`;
    });
    out += `<circle cx="${cx}" cy="${cy}" r="8" fill="${C.surface}" stroke="${C.ink}" stroke-width="1.6"/>`;
    return out;
}

function svg(d: typeof fr): string {
    const tagline = `${d.meta.description.split('.')[0]!}.`;
    const lines = wrap(sans, tagline, 30, 520);
    const isobaths = [
        'M0 560c120-60 260-40 380 10s260 50 400 0 300-50 420 0',
        'M0 600c140-50 280-30 400 10s250 40 400 0 300-40 400 0',
        'M0 92c100 40 220 30 330-10s240-40 360 0',
    ];
    const pathId = 'it';
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 1200 630" width="1200" height="630">
  <defs><path id="${pathId}" d="${SAMPLE.path}"/><clipPath id="frame"><rect x="698" y="88" width="414" height="424"/></clipPath></defs>
  <rect width="1200" height="630" fill="${C.bg}"/>
  <g fill="none" stroke="${C.water}" stroke-width="2">${isobaths.map((p, i) => `<path d="${p}" opacity="${0.8 - i * 0.2}"/>`).join('')}</g>
  ${neatline(24, 24, 1152, 582)}

  <g transform="translate(84 92)">
    <rect width="72" height="72" rx="3" fill="${C.ink}"/>
    <g transform="translate(4 4)">
      <path d="M32 32 44.3 19.7M32 32l12.3 12.3M32 32 19.7 44.3M32 32 19.7 19.7" stroke="${C.surface}" stroke-width="3.4" stroke-linecap="round" fill="none"/>
      <path d="M32 32l5 5-5 21-5-21ZM32 32l5-5 21 5-21 5ZM32 32l-5 5-21-5 21-5Z" fill="${C.surface}"/>
      <path d="M32 6l5 21-5 5-5-5Z" fill="#f08dc6"/>
      <circle cx="32" cy="32" r="3.2" fill="${C.ink}"/>
    </g>
  </g>
  ${text(serif, d.meta.title, 180, 154, 72, C.ink)}
  ${lines.map((l, i) => text(sans, l, 86, 248 + i * 42, 30, C.muted)).join('\n  ')}
  ${text(serifItalic, d.game.prompt, 86, 470, 44, C.ink)}
  ${text(sansBold, 'azimut.page', 86, 532, 26, C.accent)}

  <g>
    <rect x="690" y="80" width="430" height="440" fill="${C.surface}"/>
    ${neatline(690, 80, 430, 440)}
    <g clip-path="url(#frame)"><g transform="translate(712 98) scale(3.3)">
      ${[16, 11, 7, 4]
          .map(
              (w, i) =>
                  `<use xlink:href="#${pathId}" fill="none" stroke="${C.water}" stroke-opacity="${[0.35, 0.5, 0.7, 0.9][i]}" stroke-width="${w}" stroke-linejoin="round"/><use xlink:href="#${pathId}" fill="none" stroke="${C.surface}" stroke-width="${w - 1}" stroke-linejoin="round"/>`,
          )
          .join('')}
      <use xlink:href="#${pathId}" fill="${C.land}"/>
      <use xlink:href="#${pathId}" fill="none" stroke="${C.ink}" stroke-width="0.6" stroke-linejoin="round"/>
    </g></g>
    ${rose(1052, 452, 50)}
  </g>
</svg>`;
}

async function png(source: string | Buffer, output: string, width: number, height: number, palette = false) {
    let image = sharp(Buffer.from(source as string), { density: 384 }).resize(width, height, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
    });
    // Palette de 256 couleurs pour les images de partage : à plat et sans
    // dégradé, elles n'y perdent rien de visible et pèsent trois fois moins.
    image = palette ? image.png({ compressionLevel: 9, palette: true, quality: 90 }) : image.png({ compressionLevel: 9 });
    const buffer = await image.toBuffer();
    const target = join(ROOT, output);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, buffer);
    console.log(`${output} — ${width}×${height}, ${(buffer.length / 1024).toFixed(1)} Ko`);
}

for (const [locale, d] of Object.entries({ fr, en, es, de })) {
    await png(svg(d as typeof fr), `public/og-${locale}.png`, 1200, 630, true);
}

const ICONS = [
    { src: 'public/logo-mark.svg', out: 'public/icon-192.png', size: 192 },
    { src: 'public/logo-mark.svg', out: 'public/icon-512.png', size: 512 },
    { src: 'public/logo-mark-maskable.svg', out: 'public/icon-maskable-512.png', size: 512 },
    // iOS ignore le favicon SVG et n'accepte qu'un PNG.
    { src: 'public/logo-mark.svg', out: 'src/app/apple-icon.png', size: 180 },
];
for (const icon of ICONS) {
    await png(await readFile(join(ROOT, icon.src)), icon.out, icon.size, icon.size);
}

// Le favicon reste vectoriel : Next le sert sur `/icon.svg`, et tous les
// navigateurs modernes le préfèrent à un PNG, à n'importe quelle taille.
await writeFile(join(ROOT, 'src/app/icon.svg'), await readFile(join(ROOT, 'public/logo-mark.svg')));
console.log('src/app/icon.svg — copié depuis public/logo-mark.svg');
