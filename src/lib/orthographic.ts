/**
 * Projection orthographique — le globe vu de l'espace — sans bibliothèque.
 *
 * Soixante lignes de trigonométrie plutôt que d3-geo : le globe de fin de
 * partie n'a besoin que de projeter un seul chemin, sans découpage exact.
 *
 * Le chemin d'entrée est celui de `WORLD_PATH`, en équirectangulaire
 * (`x = lon + 180`, `y = 90 − lat`), fait uniquement de M, L et Z absolus.
 */

export type Ring = [number, number][];

const RAD = Math.PI / 180;

/** Découpe le chemin en anneaux de [longitude, latitude]. Une fois. */
export function parseRings(path: string): Ring[] {
    const rings: Ring[] = [];
    for (const part of path.split('Z')) {
        const numbers = part.match(/-?\d+(?:\.\d+)?/g);
        if (!numbers || numbers.length < 6) continue;
        const ring: Ring = [];
        for (let i = 0; i + 1 < numbers.length; i += 2) {
            ring.push([Number(numbers[i]) - 180, 90 - Number(numbers[i + 1])]);
        }
        rings.push(ring);
    }
    return rings;
}

/**
 * Le chemin SVG des terres vues depuis (λ0, φ0), dans un disque de rayon `r`
 * centré sur l'origine.
 *
 * Un point de la face cachée (cos c < 0) est ramené sur le limbe, dans sa
 * direction : un continent à cheval sur l'horizon s'aplatit contre le bord au
 * lieu d'être coupé proprement. À 160 px de diamètre, la différence ne se voit
 * pas, et le découpage exact coûterait dix fois ce code.
 */
export function projectRings(rings: Ring[], lon0: number, lat0: number, r: number): string {
    const l0 = lon0 * RAD;
    const sinP0 = Math.sin(lat0 * RAD);
    const cosP0 = Math.cos(lat0 * RAD);
    let d = '';

    for (const ring of rings) {
        let visible = 0;
        let part = '';
        for (let i = 0; i < ring.length; i++) {
            const [lon, lat] = ring[i]!;
            const phi = lat * RAD;
            const dl = lon * RAD - l0;
            const cosPhi = Math.cos(phi);
            const sinPhi = Math.sin(phi);
            const cosDl = Math.cos(dl);
            let x = r * cosPhi * Math.sin(dl);
            // SVG : y descend, d'où le signe.
            let y = -r * (cosP0 * sinPhi - sinP0 * cosPhi * cosDl);
            const cosC = sinP0 * sinPhi + cosP0 * cosPhi * cosDl;
            if (cosC < 0) {
                const n = Math.hypot(x, y) || 1;
                x = (x / n) * r;
                y = (y / n) * r;
            } else {
                visible++;
            }
            part += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        // Entièrement derrière : rien à dessiner.
        if (visible > 0) d += `${part}Z`;
    }
    return d;
}

/** Position projetée d'un point, ou `null` s'il est sur la face cachée. */
export function projectPoint(
    [lon, lat]: [number, number],
    lon0: number,
    lat0: number,
    r: number,
): [number, number] | null {
    const phi = lat * RAD;
    const dl = (lon - lon0) * RAD;
    const p0 = lat0 * RAD;
    const cosC = Math.sin(p0) * Math.sin(phi) + Math.cos(p0) * Math.cos(phi) * Math.cos(dl);
    if (cosC < 0) return null;
    return [
        r * Math.cos(phi) * Math.sin(dl),
        -r * (Math.cos(p0) * Math.sin(phi) - Math.sin(p0) * Math.cos(phi) * Math.cos(dl)),
    ];
}

/** Méridiens et parallèles tous les 30°, comme un seul chemin. */
export function graticule(lon0: number, lat0: number, r: number): string {
    const lines: Ring[] = [];
    for (let lon = -180; lon < 180; lon += 30) {
        const line: Ring = [];
        for (let lat = -90; lat <= 90; lat += 5) line.push([lon, lat]);
        lines.push(line);
    }
    for (let lat = -60; lat <= 60; lat += 30) {
        const line: Ring = [];
        for (let lon = -180; lon <= 180; lon += 5) line.push([lon, lat]);
        lines.push(line);
    }
    // Un trait, pas une surface : on ne garde que les segments visibles.
    let d = '';
    for (const line of lines) {
        let pen = false;
        for (const point of line) {
            const p = projectPoint(point, lon0, lat0, r);
            if (!p) {
                pen = false;
                continue;
            }
            d += `${pen ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
            pen = true;
        }
    }
    return d;
}
