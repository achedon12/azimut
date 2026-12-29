/**
 * La rose des compas géante, imprimée sur la carte et qui dépasse sous la
 * planche — comme celle qu'on devine sous les instruments posés sur une vraie
 * table à cartes. Bureau seulement, retirée en contraste renforcé (voir
 * `.backdrop-rose` dans `globals.css`).
 *
 * Un seul SVG de quatre chemins : les 32 aires de vent, les cercles, les
 * graduations au degré près tous les 5°. Aucune image, aucun calcul à
 * l'affichage — tout est produit au rendu statique.
 */
const R = 560;

function ticks(): string {
    let d = '';
    for (let a = 0; a < 360; a += 5) {
        const long = a % 30 === 0 ? 26 : a % 10 === 0 ? 16 : 9;
        const rad = (a * Math.PI) / 180;
        const s = Math.sin(rad);
        const c = -Math.cos(rad);
        d += `M${(R * s).toFixed(1)} ${(R * c).toFixed(1)}L${((R - long) * s).toFixed(1)} ${((R - long) * c).toFixed(1)}`;
    }
    return d;
}

function rhumbs(): string {
    let d = '';
    for (let i = 0; i < 32; i++) {
        const rad = (i * 11.25 * Math.PI) / 180;
        const r = i % 8 === 0 ? R - 30 : i % 4 === 0 ? R - 90 : R - 150;
        d += `M0 0L${(r * Math.sin(rad)).toFixed(1)} ${(-r * Math.cos(rad)).toFixed(1)}`;
    }
    return d;
}

const TICKS = ticks();
const RHUMBS = rhumbs();

export function BackdropRose() {
    return (
        <svg
            aria-hidden="true"
            viewBox={`${-R - 4} ${-R - 4} ${2 * R + 8} ${2 * R + 8}`}
            className="backdrop-rose pointer-events-none fixed -bottom-[34rem] -left-[30rem] -z-10 size-[75rem] text-line opacity-35"
            fill="none"
            stroke="currentColor"
        >
            <circle r={R} strokeWidth="2" />
            <circle r={R - 34} strokeWidth="1" />
            <circle r={R * 0.62} strokeWidth="1" strokeDasharray="6 10" />
            <path d={TICKS} strokeWidth="1.5" />
            <path d={RHUMBS} strokeWidth="1" />
        </svg>
    );
}
