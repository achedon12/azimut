import localFont from 'next/font/local';

// Trois familles, un rôle chacune — voir `scripts/subset-fonts.mts` :
// Atkinson Hyperlegible Next pour le texte, Newsreader pour les titres et les
// légendes en italique, B612 Mono pour les seules valeurs mesurées.
//
// Auto-hébergées : la CSP n'autorise `font-src` que sur `'self'`.
//
// ⚠️ Suffixe `-local` obligatoire sur chaque variable : `--font-sans` est déjà
// un jeton Tailwind, et lui réaffecter sa valeur ferait une référence
// circulaire.
export const sans = localFont({
    src: './atkinson-hyperlegible-next-latin-wght-normal.woff2',
    variable: '--font-sans-local',
    weight: '400 700',
    display: 'swap',
    // La SEULE police préchargée : c'est elle qui rend le plus grand bloc de
    // texte et le champ de saisie. `adjustFontFallback` cale Arial sur ses
    // métriques, pour que le remplacement ne décale rien.
    adjustFontFallback: 'Arial',
    fallback: ['ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
});

export const serif = localFont({
    src: [
        { path: './newsreader-latin-wght-normal.woff2', weight: '500 600', style: 'normal' },
        { path: './newsreader-latin-wght-italic.woff2', weight: '400 600', style: 'italic' },
    ],
    // ⚠️ PAS de préchargement, même raisonnement que la mono : une seconde
    // police sur le chemin critique repoussait le plus grand rendu de 2,5 s en
    // profil mobile simulé. Les titres s'affichent d'abord dans le repli calé,
    // puis basculent sans décalage.
    preload: false,
    variable: '--font-serif-local',
    display: 'swap',
    adjustFontFallback: 'Times New Roman',
    fallback: ['ui-serif', 'Georgia', 'Times New Roman', 'serif'],
});

export const mono = localFont({
    src: [
        { path: './b612-mono-latin-400-normal.woff2', weight: '400', style: 'normal' },
        { path: './b612-mono-latin-700-normal.woff2', weight: '700', style: 'normal' },
    ],
    // ⚠️ PAS de préchargement. La mono ne sert qu'aux chiffres — jamais au plus
    // grand bloc de texte de l'écran.
    preload: false,
    variable: '--font-mono-local',
    display: 'swap',
    adjustFontFallback: false,
    fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
});

/** Les trois variables, à poser sur <html>. */
export const fontVariables = `${sans.variable} ${serif.variable} ${mono.variable}`;
