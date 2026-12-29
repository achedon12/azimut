/**
 * Le palier de sonde d'une proximité : 1 (grand fond) à 5 (estran).
 *
 * Les seuils sont ceux de l'ancien cadran, inchangés : en dessous les sauts se
 * voient, au-dessus deux essais voisins deviennent indiscernables. Un seul
 * module pour la ligne, la rose et le registre — sinon ils finissent par
 * diverger d'un point.
 */
export type Depth = 1 | 2 | 3 | 4 | 5;

export function depthStep(closeness: number): Depth {
    if (closeness >= 90) return 5;
    if (closeness >= 70) return 4;
    if (closeness >= 45) return 3;
    if (closeness >= 20) return 2;
    return 1;
}

/** La couleur CSS d'un palier. Remplit des formes, jamais du texte. */
export function depthColor(closeness: number, correct = false): string {
    return correct ? 'var(--win)' : `var(--depth-${depthStep(closeness)})`;
}
