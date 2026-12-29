import { MAX_DISTANCE_KM } from '@/lib/geo';
import { depthColor } from '@/lib/depth';

/** Un essai tel que la rose le place. */
export type Plot = {
    n: number;
    km: number;
    /** Cap de l'essai VU DEPUIS LA CIBLE — voir la note du composant. */
    fromTarget: number;
    closeness: number;
    correct: boolean;
};

/** Rayon des données : le bord vaut 20 015 km, l'antipode — on ne peut pas
 *  être plus loin. Au-delà, la couronne graduée. */
const R = 92;
const RINGS_KM = [500, 2000, 5000, 10000];

/** Échelle RACINE : la même courbe que le pourcentage de proximité, donc
 *  cohérente avec lui, et qui étale les essais proches au lieu de les écraser
 *  au centre — là où se joue la fin de la partie. */
const radius = (km: number) => R * Math.sqrt(Math.min(km, MAX_DISTANCE_KM) / MAX_DISTANCE_KM);

/** Repère SVG : `y` descend et l'angle zéro est le nord. D'où `sin` sur x et
 *  `-cos` sur y — un `cos/sin` naïf placerait le nord à droite. */
const at = (r: number, deg: number): [number, number] => {
    const a = (deg * Math.PI) / 180;
    return [r * Math.sin(a), -r * Math.cos(a)];
};

/** La couronne : un tic tous les 10°, un plus long tous les 30°. Un seul
 *  chemin, calculé une fois au chargement du module. */
const TICKS = Array.from({ length: 36 }, (_, i) => {
    const deg = i * 10;
    const [x1, y1] = at(R + 2, deg);
    const [x2, y2] = at(R + (deg % 30 === 0 ? 8 : 5), deg);
    return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}).join('');

/**
 * La rose de relèvement : une vraie projection AZIMUTALE ÉQUIDISTANTE centrée
 * sur le pays cherché. Chaque essai y est à sa vraie direction et à sa vraie
 * distance vues DEPUIS LA CIBLE.
 *
 * ⚠️ Le placement appelle `bearing(cible → essai)`, et non l'inverse comme
 * l'ancien radar, qui mettait le Brésil au nord-est de la Moldavie : le schéma
 * ressemblait à une carte centrée sur la cible sans en être une. C'est une
 * correction d'AFFICHAGE seulement — les lignes, le texte partagé et toute la
 * logique gardent `bearing(essai → cible)`, le cap à suivre. Le trait tracé du
 * point vers le centre représente alors cette route, cohérente avec l'aiguille
 * de la ligne (à la convergence des méridiens près, invisible à cette taille).
 *
 * Décorative pour les lecteurs d'écran : tout ce qu'elle montre est déjà dit,
 * en phrases, par les lignes de relevé.
 */
export function RoseDeReleve({
    plots,
    compass,
    compact = false,
    freshIndex,
    center,
    maskId,
    locale,
}: {
    plots: Plot[];
    /** Les initiales cardinales dans la langue de la page. */
    compass: { n: string; e: string; s: string; w: string };
    /** Le médaillon mobile : ni graduations chiffrées ni numéros. */
    compact?: boolean;
    /** L'essai qui vient d'être joué, et lui seul, s'anime. */
    freshIndex: number | null;
    /** Le centre : un point « ? » pendant la partie, la silhouette après. */
    center: { path: string; fill: string } | null;
    /** Identifiant unique du masque de tracé (deux roses peuvent coexister). */
    maskId: string;
    locale: string;
}) {
    const last = plots.length - 1;

    return (
        <svg viewBox="-120 -120 240 240" aria-hidden="true" className="size-full overflow-visible">
            {/* Les cercles de distance : 500, 2 000, 5 000, 10 000 km. */}
            {RINGS_KM.map((km) => (
                <circle key={km} r={radius(km)} fill="none" stroke="var(--line)" strokeWidth={compact ? 1.4 : 0.8} />
            ))}
            <circle r={R} fill="none" stroke="var(--ink-muted)" strokeWidth={compact ? 1.6 : 1} />
            <path d={TICKS} stroke="var(--ink-muted)" strokeWidth={compact ? 1.6 : 1} />
            <path d="M0 -92V92M-92 0H92" stroke="var(--line)" strokeWidth={compact ? 1 : 0.6} strokeDasharray="2 3" />

            {/* La pointe du nord, en magenta : la couleur de navigation. */}
            <path d="M0 -91 4.5 -79 0 -82 -4.5 -79Z" fill="var(--accent)" />

            {!compact && (
                <g className="readout" fill="var(--ink-muted)" fontSize="10" textAnchor="middle">
                    {/* Les cardinales en italique, comme sur une carte — et
                        parce qu'en chasse fixe le « O » d'ouest se lisait
                        comme un zéro. */}
                    <g className="font-serif" fontStyle="italic" fontSize="12" fill="var(--ink)">
                        <text x="0" y="-103">{compass.n}</text>
                        <text x="111" y="4">{compass.e}</text>
                        <text x="0" y="117">{compass.s}</text>
                        <text x="-111" y="4">{compass.w}</text>
                    </g>
                    {[30, 60, 120, 150, 210, 240, 300, 330].map((deg) => {
                        const [x, y] = at(R + 16, deg);
                        return (
                            <text key={deg} x={x.toFixed(1)} y={(y + 3).toFixed(1)} fontSize="8">
                                {deg}
                            </text>
                        );
                    })}
                    {/* Les distances, sous chaque cercle, le long de l'axe sud :
                        aucune graduation chiffrée n'y passe. */}
                    {RINGS_KM.map((km) => {
                        const r = radius(km);
                        return (
                            <text key={km} x="3" y={(r + 8).toFixed(1)} fontSize="7.5" textAnchor="start">
                                {new Intl.NumberFormat(locale).format(km)}
                            </text>
                        );
                    })}
                </g>
            )}

            {plots.map((p, i) => {
                if (p.correct) return null;
                const r = radius(p.km);
                const [x, y] = at(r, p.fromTarget);
                const [ex, ey] = at(R, p.fromTarget);
                const fresh = i === freshIndex;
                const latest = i === last;
                const len = Math.hypot(x, y);
                return (
                    <g key={p.n}>
                        {fresh && (
                            <mask id={`${maskId}-${p.n}`} maskUnits="userSpaceOnUse" x="-120" y="-120" width="240" height="240">
                                <line
                                    x1={x}
                                    y1={y}
                                    x2="0"
                                    y2="0"
                                    stroke="white"
                                    strokeWidth="6"
                                    strokeDasharray={len}
                                    className="plot"
                                    style={{ '--len': len } as React.CSSProperties}
                                />
                            </mask>
                        )}
                        {/* La ligne de relèvement, en tiretés « crayon ». Le
                            dernier relevé reste en magenta, les autres
                            s'effacent : on lit d'abord où l'on en est. */}
                        <line
                            x1={x}
                            y1={y}
                            x2="0"
                            y2="0"
                            stroke={latest ? 'var(--accent)' : 'var(--ink-muted)'}
                            strokeOpacity={latest ? 1 : 0.6}
                            strokeWidth={compact ? 2.4 : 1.25}
                            strokeDasharray="4 3"
                            mask={fresh ? `url(#${maskId}-${p.n})` : undefined}
                        />
                        <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)})`}>
                            <g
                                className={fresh ? 'descend' : undefined}
                                style={
                                    fresh
                                        ? ({ '--fx': `${(ex - x).toFixed(2)}px`, '--fy': `${(ey - y).toFixed(2)}px` } as React.CSSProperties)
                                        : undefined
                                }
                            >
                                {/* Toujours cerné d'encre : les paliers pâles
                                    n'atteignent pas 3:1 sur le papier seuls. */}
                                <circle
                                    r={compact ? 9 : 5}
                                    fill={depthColor(p.closeness)}
                                    stroke="var(--ink)"
                                    strokeWidth={compact ? 2 : 1.25}
                                    opacity={latest ? 1 : 0.75}
                                />
                                {!compact && (
                                    <text x="8" y="3.5" fontSize="9" className="readout" fill="var(--ink)">
                                        {p.n}
                                    </text>
                                )}
                            </g>
                        </g>
                    </g>
                );
            })}

            {/* Le centre : la cible. Un point « ? » pendant la partie ; la
                silhouette miniature, remplie, une fois la réponse connue. */}
            {center ? (
                <g transform="translate(-15 -15) scale(0.3)">
                    <path d={center.path} fill={center.fill} stroke="var(--ink)" strokeWidth="3" strokeLinejoin="round" />
                </g>
            ) : (
                <g>
                    <circle r={compact ? 12 : 8} fill="var(--surface)" stroke="var(--ink)" strokeWidth={compact ? 2 : 1.25} />
                    <text
                        y={compact ? 6 : 4}
                        textAnchor="middle"
                        fontSize={compact ? 17 : 11}
                        fontWeight="600"
                        fill="var(--ink)"
                        className="font-serif"
                    >
                        ?
                    </text>
                </g>
            )}
        </svg>
    );
}
