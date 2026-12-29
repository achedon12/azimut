'use client';

import { useId, useSyncExternalStore } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { THEME_COLORS } from '@/lib/theme';

type Theme = 'system' | 'light' | 'dark';

const STORAGE_KEY = 'theme';

// `localStorage` est un état EXTÉRIEUR à React : le lire dans un effet pour le
// recopier dans un `useState` marche, mais duplique la source de vérité et se
// désynchronise entre deux onglets. `useSyncExternalStore` le lit là où il est.
//
// C'est aussi ce qui rend l'hydratation correcte sans bricolage : React se sert
// de l'instantané SERVEUR pour le premier rendu — « système », comme le HTML
// livré — puis rebascule sur la valeur réelle.
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
    listeners.add(listener);
    // L'événement `storage` ne se déclenche QUE dans les autres onglets : d'où
    // la liste d'abonnés, qui couvre l'onglet courant.
    window.addEventListener('storage', listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener('storage', listener);
    };
}

function getSnapshot(): Theme {
    try {
        const stored = localStorage.getItem(STORAGE_KEY);
        return stored === 'light' || stored === 'dark' ? stored : 'system';
    } catch {
        // Stockage indisponible (navigation privée, cookies bloqués) :
        // « système » reste un défaut valable.
        return 'system';
    }
}

function getServerSnapshot(): Theme {
    return 'system';
}

function applyTheme(next: Theme) {
    try {
        if (next === 'system') localStorage.removeItem(STORAGE_KEY);
        else localStorage.setItem(STORAGE_KEY, next);
    } catch {
        // Le thème s'applique quand même, il ne survivra pas au rechargement.
    }

    if (next === 'system') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', next);

    // La barre d'adresse doit suivre le clic, pas le rechargement suivant. En
    // « système », chaque balise retrouve la couleur de SA requête média —
    // c'est l'attribut `media` qui dit laquelle, pas l'ordre du document.
    for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
        const scheme = meta.media.includes('dark') ? 'dark' : 'light';
        meta.content = next === 'system' ? THEME_COLORS[scheme] : THEME_COLORS[next];
    }

    for (const listener of listeners) listener();
}

// Trois boutons radio plutôt qu'un bouton cyclique : l'état se VOIT, au lieu
// de se deviner à une icône. De vrais <input type="radio"> — les flèches du
// clavier, le nom du groupe et l'état coché viennent du navigateur — habillés
// en commande segmentée.
const OPTIONS: { value: Theme; icon: typeof Sun }[] = [
    { value: 'system', icon: Monitor },
    { value: 'light', icon: Sun },
    { value: 'dark', icon: Moon },
];

export function ThemeRadio({ dictionary }: { dictionary: Dictionary }) {
    const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
    // Deux groupes peuvent coexister (pied de page et réglages) : chacun son
    // nom, sinon cocher l'un décocherait l'autre.
    const name = useId();
    const labels: Record<Theme, string> = {
        system: dictionary.header.themeSystem,
        light: dictionary.header.themeLight,
        dark: dictionary.header.themeDark,
    };

    return (
        <fieldset className="m-0 min-w-0 border-0 p-0">
            <legend className="sr-only">{dictionary.header.themeLabel}</legend>
            <div className="inline-flex rounded-[3px] border border-line-strong p-0.5">
                {OPTIONS.map(({ value, icon: Icon }) => (
                    <label
                        key={value}
                        className="relative flex min-h-11 cursor-pointer items-center gap-2 rounded-[2px] px-3 text-small text-ink-muted transition-colors duration-(--dur-quick) select-none hover:text-ink has-checked:bg-ink has-checked:text-bg has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                    >
                        <input
                            type="radio"
                            name={name}
                            value={value}
                            checked={theme === value}
                            onChange={() => applyTheme(value)}
                            className="sr-only"
                        />
                        <Icon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
                        {labels[value]}
                    </label>
                ))}
            </div>
        </fieldset>
    );
}
