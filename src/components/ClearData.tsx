'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Dictionary } from '@/i18n';
import { clearAll } from '@/lib/storage';

/**
 * Efface les parties et les statistiques conservées par le navigateur.
 *
 * En DEUX temps plutôt qu'avec `confirm()` : une boîte de dialogue native
 * bloque la page, se traduit mal et se distingue mal d'une fenêtre du
 * navigateur. Deux clics suffisent à écarter le geste accidentel.
 */
export function ClearData({ dictionary }: { dictionary: Dictionary }) {
    const d = dictionary.data;
    const [state, setState] = useState<'idle' | 'asking' | 'done'>('idle');

    if (state === 'done') {
        return (
            <p aria-live="polite" className="text-small text-ink-muted">
                {d.done}
            </p>
        );
    }

    if (state === 'asking') {
        return (
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => {
                        clearAll();
                        setState('done');
                        // Rechargement : les magasins gardent l'ancien contenu
                        // en mémoire, et l'écran mentirait jusqu'à la prochaine
                        // visite.
                        window.location.reload();
                    }}
                    // Le rouge d'effacement, et seulement ici : c'est le seul
                    // geste du site qu'on ne peut pas défaire.
                    className="btn border border-danger bg-danger text-surface hover:opacity-90"
                >
                    {d.confirm}
                </button>
                <button
                    type="button"
                    onClick={() => setState('idle')}
                    className="btn btn-secondary"
                >
                    {d.cancel}
                </button>
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={() => setState('asking')}
            className="btn btn-secondary self-start"
        >
            <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {d.clear}
        </button>
    );
}
