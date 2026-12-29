import { Fragment } from 'react';

/**
 * Resserre la ponctuation et les espaces d'une valeur en chasse fixe.
 *
 * En B612 Mono, un point, une virgule, un deux-points ou une espace occupent une
 * case entière : « 4.586 » se lisait « 4. 586 », « 07:30 » « 07: 30 » et
 * « 85 % » laissait un trou. Les chiffres gardent leur chasse fixe (c'est tout
 * l'intérêt : les colonnes s'alignent), seuls les séparateurs sont rapprochés.
 */
export function Tight({ text }: { text: string }) {
    return (
        <>
            {text.split(/([\s\u00a0\u202f.,:]+)/).map((part, i) => {
                if (!part) return null;
                if (/^[\s\u00a0\u202f]+$/.test(part)) {
                    return <span key={i} className="inline-block w-[0.25em]" />;
                }
                if (/^[.,:]+$/.test(part)) {
                    return (
                        <span key={i} className="-mx-[0.2em]">
                            {part}
                        </span>
                    );
                }
                return <Fragment key={i}>{part}</Fragment>;
            })}
        </>
    );
}
