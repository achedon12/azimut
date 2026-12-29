import type { ReactNode } from 'react';
import { RoseMark } from './marks';

/** Les quatre hachures côtières, du large vers la côte : largeur du trait dans
 *  le repère 100, et opacité décroissante vers le large. */
const RINGS = [
    { width: 16, opacity: 0.35 },
    { width: 11, opacity: 0.5 },
    { width: 7, opacity: 0.7 },
    { width: 4, opacity: 0.9 },
];

/** Écart entre le trait d'eau et le trait de fond qui le recouvre : ce qui
 *  reste visible est un liseré de 0,6 unité, environ un pixel à l'écran. */
const GAP = 1.2;

export type CartoucheState = 'pending' | 'playing' | 'won' | 'lost';

/**
 * Le cartouche : la côte inconnue, posée sur la planche comme une carte
 * hydrographique — cadre gradué, graticule, hachures côtières, terre chamois.
 *
 * C'est L'OBJET du jeu, le seul indice : il est grand, et rien ne le recouvre
 * pendant la partie. Le médaillon de la rose (passé en `children`) est posé
 * dans le coin, et la silhouette se réduit quand un pays large l'atteindrait.
 *
 * Sa hauteur est fixée par `aspect-ratio` : elle existe avant hydratation, et
 * la silhouette apparaît dedans sans rien décaler.
 */
export function Cartouche({
    path,
    state,
    label,
    countryName,
    north,
    landfall,
    medallion = false,
    children,
}: {
    /** `null` avant hydratation : le pays dépend du jour et du fuseau. */
    path: string | null;
    state: CartoucheState;
    /** Nom accessible neutre — il ne dévoile pas la réponse. */
    label: string;
    /** Le nom du pays, posé comme une étiquette de carte en fin de partie. */
    countryName?: string;
    /** L'initiale du nord dans la langue de la page. */
    north: string;
    /** Vrai seulement à la transition « en cours → terminée » de la session. */
    landfall: boolean;
    /** Le médaillon de la rose est posé dans le coin (mobile seulement). */
    medallion?: boolean;
    children?: ReactNode;
}) {
    const over = state === 'won' || state === 'lost';
    // Un identifiant tiré du chemin : deux cartouches d'une même page (les
    // règles en montrent un) ne doivent pas se voler leur silhouette.
    const id = path ? `pays-${path.length}-${path.slice(1, 12).replace(/\D/g, '')}` : '';

    return (
        <div
            className={`neatline paper relative aspect-[4/3] w-full overflow-hidden bg-surface lg:aspect-[8/7] ${landfall ? 'landfall' : ''}`}
        >
            {/* Le graticule s'arrête avant le cadre : une carte gravée laisse
                une marge blanche entre ses méridiens et sa bordure. */}
            <div aria-hidden="true" className="graticule absolute inset-[14px]" />

            {/* Le nord, rappel discret que la silhouette est « dans le bon
                sens » — c'est écrit dans les règles. Italique : la cartographie
                réserve l'italique aux indications. */}
            <div aria-hidden="true" className="absolute top-5 left-5 z-[2] flex flex-col items-center text-ink-muted">
                <svg viewBox="0 0 10 16" className="h-4 w-2.5">
                    <path d="M5 0 9 9 5 7 1 9Z" fill="var(--accent)" />
                    <path d="M5 7v9" stroke="currentColor" strokeWidth="1.2" />
                </svg>
                <span className="font-serif text-small leading-none italic">{north}</span>
            </div>

            {!path ? (
                // Avant hydratation : le cadre, le graticule, et une rose des
                // vents à 20 % — pas de silhouette, pas d'indicateur animé.
                <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
                    <RoseMark className="size-1/3 text-ink opacity-20" north="var(--ink)" />
                </div>
            ) : (
                <svg
                    viewBox="0 0 100 100"
                    role="img"
                    aria-label={label}
                    // En mobile, le médaillon de la rose occupe le coin bas droit :
                    // la carte se décale vers la gauche (le cartouche est plus
                    // large que haut, la place existe) au lieu de passer
                    // dessous. Rien ne recouvre la silhouette.
                    className={`absolute top-[14px] bottom-[14px] left-[14px] h-[calc(100%-28px)] ${
                        medallion ? 'w-[calc(100%-112px)] lg:w-[calc(100%-28px)]' : 'w-[calc(100%-28px)]'
                    }`}
                    style={
                        {
                            // En fin de partie, la silhouette se réduit et remonte
                            // pour laisser la place à l'étiquette.
                            '--sil-scale': over ? 0.62 : 0.72,
                            '--sil-scale-lg': over ? 0.66 : 0.72,
                            '--sil-dy': over ? '-6px' : '0px',
                        } as React.CSSProperties
                    }
                >
                    <defs>
                        <path id={id} d={path} />
                    </defs>
                    <g className="silhouette-g">
                        {RINGS.map((ring, i) => (
                            <g key={ring.width} className="ring" style={{ '--i': RINGS.length - 1 - i } as React.CSSProperties}>
                                <use
                                    href={`#${id}`}
                                    fill="none"
                                    stroke="var(--water-line)"
                                    strokeOpacity={ring.opacity}
                                    strokeWidth={ring.width}
                                    strokeLinejoin="round"
                                />
                                <use
                                    href={`#${id}`}
                                    fill="none"
                                    stroke="var(--surface)"
                                    strokeWidth={ring.width - GAP}
                                    strokeLinejoin="round"
                                />
                            </g>
                        ))}
                        <use href={`#${id}`} className="silhouette" fill="var(--land)" />
                        {state === 'won' && (
                            <use href={`#${id}`} className="win-fill" fill="var(--win-soft)" />
                        )}
                        <use
                            href={`#${id}`}
                            fill="none"
                            stroke="var(--coast)"
                            strokeWidth="1.25"
                            strokeLinejoin="round"
                            vectorEffect="non-scaling-stroke"
                        />
                    </g>
                </svg>
            )}

            {/* L'étiquette du pays, comme sur une carte : Newsreader italique,
                capitales espacées. La seule capitale espacée du site — elle
                vient du sujet, pas d'un tic de gabarit. */}
            {over && countryName && (
                <p
                    aria-hidden="true"
                    className={`country-label absolute bottom-6 left-8 ${medallion ? 'right-[112px] lg:right-8' : 'right-8'} z-[2] text-center font-serif text-[clamp(1rem,0.85rem+0.8vw,1.375rem)] leading-tight font-semibold tracking-[0.12em] text-ink uppercase italic text-balance`}
                >
                    {countryName}
                </p>
            )}

            {children}
        </div>
    );
}
