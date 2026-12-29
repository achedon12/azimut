import { RoseMark } from './marks';

/**
 * Le logo : la rose des vents sur un carré d'encre à coins de 3 px — une
 * pastille imprimée, pas une icône d'application aux coins mous. Le mot en
 * Newsreader à côté, protégé de la traduction automatique du navigateur qui en
 * ferait « Azimuth » ou pire.
 */
export function Logo({ name }: { name: string }) {
    return (
        <span className="flex items-center gap-2.5">
            <span aria-hidden="true" className="flex size-7 items-center justify-center rounded-[3px] bg-[#13233a] text-[#fafbf8]">
                <RoseMark className="size-5" north="#f08dc6" />
            </span>
            <span translate="no" className="font-serif text-[1.25rem] leading-none font-semibold text-ink">
                {name}
            </span>
        </span>
    );
}
