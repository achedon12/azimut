'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

/**
 * Un panneau modal, sur le `<dialog>` natif.
 *
 * `showModal()` fournit gratuitement ce qu'on réécrit toujours mal à la main :
 * le piège de focus, la touche Échap, l'inertie du reste de la page et le
 * retour du focus au bouton qui l'a ouvert. Le composant n'ajoute que le focus
 * initial — sur le TITRE, pour qu'un lecteur d'écran annonce d'abord où l'on
 * est, et non « Fermer, bouton ».
 */
export function Dialog({
    open,
    onClose,
    title,
    closeLabel,
    children,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    closeLabel: string;
    children: ReactNode;
}) {
    const ref = useRef<HTMLDialogElement>(null);
    const titleRef = useRef<HTMLHeadingElement>(null);
    const titleId = useId();

    useEffect(() => {
        const dialog = ref.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            dialog.showModal();
            titleRef.current?.focus({ preventScroll: true });
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    return (
        <dialog
            ref={ref}
            aria-labelledby={titleId}
            className="panel"
            // Échap ferme le panneau par lui-même : l'événement `close` remet
            // l'état React d'accord avec le navigateur.
            onClose={onClose}
            // Un clic sur le voile (hors du contenu) referme, comme partout.
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="flex max-h-[85dvh] flex-col overflow-y-auto overscroll-contain px-6 pt-4 pb-6">
                <div className="flex items-center justify-between gap-4 pb-2">
                    <h2
                        id={titleId}
                        ref={titleRef}
                        tabIndex={-1}
                        className="text-h2 outline-none"
                    >
                        {title}
                    </h2>
                    <button type="button" onClick={onClose} className="icon-btn -mr-3">
                        <X aria-hidden="true" className="size-5" strokeWidth={1.75} />
                        <span className="sr-only">{closeLabel}</span>
                    </button>
                </div>
                {children}
            </div>
        </dialog>
    );
}
