'use client';

import { useSyncExternalStore } from 'react';
import { WifiOff } from 'lucide-react';

function subscribe(listener: () => void) {
    window.addEventListener('online', listener);
    window.addEventListener('offline', listener);
    return () => {
        window.removeEventListener('online', listener);
        window.removeEventListener('offline', listener);
    };
}

/**
 * La puce « hors ligne ». Purement informative : le travailleur de service
 * garde le jeu jouable sans réseau, et le joueur doit savoir que ce n'est pas
 * une panne — pas qu'il doive faire quoi que ce soit.
 *
 * En ligne côté serveur : le HTML livré ne peut pas savoir, et la puce absente
 * est l'état le plus probable.
 */
export function OfflineBadge({ label, hint }: { label: string; hint: string }) {
    const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
    if (online) return null;
    return (
        <span
            title={hint}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-line-strong px-2.5 text-micro text-ink-muted"
        >
            <WifiOff aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            <span>{label}</span>
            <span className="sr-only">{hint}</span>
        </span>
    );
}
