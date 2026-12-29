'use client';

import { useEffect, useMemo, useState } from 'react';
import { WORLD_PATH } from '@/data/world';
import { graticule, parseRings, projectPoint, projectRings } from '@/lib/orthographic';

const R = 78;

/**
 * Le globe de fin de partie, qui tourne pour amener le pays face au joueur.
 *
 * Remplace la carte équirectangulaire grise : elle déformait justement ce que
 * le jeu enseigne, les distances. Un globe orthographique montre le pays à sa
 * vraie place, avec ses voisins.
 *
 * Chargé À LA DEMANDE (voir `ResultSheet`) avec la carte du monde : ni ce code
 * ni ses 22 Ko de côtes ne pèsent sur le premier chargement.
 *
 * `animate` est faux au rechargement d'une partie déjà finie et en mouvement
 * réduit : le globe s'affiche directement tourné.
 */
export function Globe({
    center,
    label,
    animate,
}: {
    center: [number, number];
    label: string;
    animate: boolean;
}) {
    const rings = useMemo(() => parseRings(WORLD_PATH), []);
    const [lon, lat] = center;
    // On regarde un peu au-dessus du pays : vu de face exactement, un pays de
    // l'hémisphère nord paraît collé au pôle sur un si petit disque.
    const targetLat = Math.max(-60, Math.min(60, lat));
    // Lu une fois, au montage : le globe n'existe qu'après hydratation (il est
    // chargé à la demande), `window` est donc toujours là.
    const [spin] = useState(
        () => animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
    const [view, setView] = useState<[number, number]>(() =>
        spin ? [lon - 120, 0] : [lon, targetLat],
    );

    useEffect(() => {
        if (!spin) return;
        const start = performance.now();
        const duration = 1400;
        let frame = 0;
        const tick = (now: number) => {
            const t = Math.min(1, (now - start) / duration);
            // easeOutCubic : le globe lancé ralentit en arrivant.
            const e = 1 - (1 - t) ** 3;
            setView([lon - 120 * (1 - e), targetLat * e]);
            if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        // Arrêt immédiat au démontage : pas de rendu sur un composant parti.
        return () => cancelAnimationFrame(frame);
    }, [spin, lon, targetLat]);

    const [l0, p0] = view;
    const land = projectRings(rings, l0, p0, R);
    const grid = graticule(l0, p0, R);
    const point = projectPoint(center, l0, p0, R);

    return (
        <svg viewBox="-82 -82 164 164" role="img" aria-label={label} className="size-full">
            <circle r={R} fill="var(--sunken)" />
            <path d={grid} fill="none" stroke="var(--line)" strokeWidth="0.6" />
            <path d={land} fill="var(--land)" stroke="var(--coast)" strokeWidth="0.5" strokeLinejoin="round" />
            <circle r={R} fill="none" stroke="var(--ink)" strokeWidth="1" />
            {point && (
                <g transform={`translate(${point[0].toFixed(1)} ${point[1].toFixed(1)})`}>
                    <circle r="10" fill="none" stroke="var(--accent)" strokeWidth="1.5" />
                    <circle r="4" fill="var(--accent)" stroke="var(--surface)" strokeWidth="1" />
                </g>
            )}
        </svg>
    );
}
