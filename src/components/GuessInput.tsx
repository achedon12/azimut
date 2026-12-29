'use client';

import { useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { CornerDownLeft, Search } from 'lucide-react';
import type { Country } from '@/data/countries';
import { ALIASES } from '@/data/aliases';
import type { GuessResult } from '@/lib/gameStore';
import type { Dictionary } from '@/i18n';
import type { Locale } from '@/i18n/config';

/**
 * Forme comparable d'un nom : sans accents, sans casse, sans ponctuation.
 *
 * ⚠️ Les séparateurs deviennent des ESPACES. Sans ça, « etats unis » ne trouvait
 * pas « États-Unis », et le défaut touchait toute la Guinée-Bissau, la
 * Bosnie-Herzégovine, la Côte d'Ivoire et Trinité-et-Tobago — un joueur tape
 * rarement le trait d'union.
 */
function fold(value: string): string {
    return value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}

/**
 * Retrouve, dans le nom AFFICHÉ, la plage qui correspond à la saisie.
 *
 * La correspondance se fait sur la forme repliée ; on reconstruit donc, pour
 * chaque caractère replié, l'indice du caractère d'origine qui l'a produit.
 * Un caractère accentué donne une lettre, un séparateur une espace (repliée
 * comme `fold`), les diacritiques rien.
 */
function highlight(name: string, needle: string): [number, number] | null {
    if (!needle) return null;
    let folded = '';
    const origin: number[] = [];
    let lastSpace = true;
    for (let i = 0; i < name.length; i++) {
        const base = name[i]!.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        for (const ch of base) {
            if (/[a-z0-9]/.test(ch)) {
                folded += ch;
                origin.push(i);
                lastSpace = false;
            } else if (!lastSpace) {
                folded += ' ';
                origin.push(i);
                lastSpace = true;
            }
        }
    }
    const at = folded.indexOf(needle);
    if (at < 0) return null;
    return [origin[at]!, origin[at + needle.length - 1]! + 1];
}

function Highlighted({ name, needle }: { name: string; needle: string }): ReactNode {
    const range = highlight(name, needle);
    if (!range) return name;
    return (
        <>
            {name.slice(0, range[0])}
            <strong className="font-bold">{name.slice(range[0], range[1])}</strong>
            {name.slice(range[1])}
        </>
    );
}

export function GuessInput({
    countries,
    locale,
    dictionary,
    disabled,
    guessed,
    remainingLine,
    onGuess,
    onDuplicate,
}: {
    countries: readonly Country[];
    locale: Locale;
    dictionary: Dictionary;
    disabled: boolean;
    /** Les codes déjà proposés aujourd'hui : barrés dans la liste. */
    guessed: readonly string[];
    /** La ligne d'état sous le champ quand il n'y a rien à signaler : essais
     *  restants et indice. */
    remainingLine: ReactNode;
    onGuess: (code: string) => GuessResult;
    /** Désigne la ligne du doublon, pour qu'elle clignote. */
    onDuplicate: (code: string) => void;
}) {
    const [value, setValue] = useState('');
    const [active, setActive] = useState(0);
    const [notice, setNotice] = useState('');
    const listId = useId();
    const inputRef = useRef<HTMLInputElement>(null);
    const formRef = useRef<HTMLFormElement>(null);

    // Les formes comparables sont calculées UNE fois, pas à chaque frappe :
    // 168 pays × leurs alias, refoldés à chaque lettre, se sentait sur mobile.
    const index = useMemo(
        () =>
            countries.map((c) => ({
                c,
                name: c.names[locale],
                folded: fold(c.names[locale]),
                rawAliases: ALIASES[c.code] ?? [],
                aliases: (ALIASES[c.code] ?? []).map(fold),
            })),
        [countries, locale],
    );

    const needle = fold(value);

    const matches = useMemo(() => {
        if (!needle) return [];

        /** Plus le rang est bas, plus la proposition remonte. */
        const rank = (entry: (typeof index)[number]): number | null => {
            // Un alias EXACT passe devant tout : « uk » doit donner le
            // Royaume-Uni, pas l'Ukraine dont le nom commence par « uk ».
            if (entry.aliases.includes(needle)) return 0;
            if (entry.folded.startsWith(needle)) return 1;
            if (entry.aliases.some((a) => a.startsWith(needle))) return 2;
            if (entry.folded.includes(needle)) return 3;
            if (entry.aliases.some((a) => a.includes(needle))) return 4;
            return null;
        };

        return index
            .map((entry) => ({ entry, score: rank(entry) }))
            .filter((r): r is { entry: (typeof index)[number]; score: number } => r.score !== null)
            .sort(
                (a, b) =>
                    a.score - b.score || a.entry.name.localeCompare(b.entry.name, locale),
            )
            .slice(0, 6)
            .map(({ entry }) => ({
                c: entry.c,
                name: entry.name,
                // Quand c'est un ALIAS qui a fait remonter le pays, on le
                // montre : sinon « uk → Royaume-Uni » paraît arbitraire.
                alias: entry.folded.includes(needle)
                    ? null
                    : (entry.rawAliases.find((a) => fold(a).includes(needle)) ?? null),
            }));
    }, [index, locale, needle]);

    function submit(code?: string) {
        const chosen = code ?? matches[active]?.c.code;
        if (!chosen) {
            // Le bouton n'est plus désactivé : envoyer une saisie qui ne
            // correspond à rien affiche l'aide à côté du champ, au lieu d'un
            // bouton grisé qu'on ne comprend pas.
            if (value.trim() !== '') setNotice(dictionary.game.noMatch);
            inputRef.current?.focus();
            return;
        }
        // Un pays déjà proposé était refusé en SILENCE : le champ se vidait
        // sans qu'aucune ligne n'apparaisse, ce qui se lit comme un bouton
        // cassé plutôt que comme un refus.
        if (onGuess(chosen) === 'duplicate') {
            setNotice(dictionary.game.alreadyGuessed);
            onDuplicate(chosen);
        } else {
            setNotice('');
        }
        setValue('');
        setActive(0);
        inputRef.current?.focus();
    }

    // Une saisie qui ne correspond à rien doit le dire elle aussi.
    const message = value.trim() !== '' && matches.length === 0 ? dictionary.game.noMatch : notice;
    const open = matches.length > 0;

    return (
        <div className="relative">
            <form
                ref={formRef}
                onSubmit={(e) => {
                    e.preventDefault();
                    submit();
                }}
                // Le champ se place juste sous l'en-tête quand le clavier
                // mobile s'ouvre : voir `onFocus`.
                className="flex scroll-mt-[calc(var(--header-h)+8px)] gap-2"
            >
                <div className="relative min-w-0 flex-1">
                    <Search
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-ink-muted"
                        strokeWidth={1.75}
                    />
                    <input
                        ref={inputRef}
                        type="text"
                        name="country"
                        value={value}
                        disabled={disabled}
                        onChange={(e) => {
                            setValue(e.target.value);
                            setActive(0);
                            setNotice('');
                        }}
                        onFocus={() => {
                            // Sur écran tactile, le clavier va couvrir la moitié
                            // basse : on remonte le champ sous l'en-tête pour que
                            // les six suggestions tiennent au-dessus de lui.
                            if (window.matchMedia('(pointer: coarse)').matches) {
                                formRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                            }
                        }}
                        onKeyDown={(e) => {
                            if (!open) {
                                if (e.key === 'Escape') setValue('');
                                return;
                            }
                            if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setActive((i) => Math.min(i + 1, matches.length - 1));
                            } else if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setActive((i) => Math.max(i - 1, 0));
                            } else if (e.key === 'Home') {
                                e.preventDefault();
                                setActive(0);
                            } else if (e.key === 'End') {
                                e.preventDefault();
                                setActive(matches.length - 1);
                            } else if (e.key === 'Escape') {
                                setValue('');
                            }
                        }}
                        // Motif « combobox » : le champ annonce qu'il pilote une
                        // liste, et laquelle de ses options est active. Sans
                        // ces attributs, un lecteur d'écran ne voit qu'un champ
                        // de texte ordinaire et les suggestions n'existent pas.
                        role="combobox"
                        aria-expanded={open}
                        aria-controls={listId}
                        aria-autocomplete="list"
                        aria-activedescendant={open ? `${listId}-${active}` : undefined}
                        aria-label={dictionary.game.inputLabel}
                        placeholder={dictionary.game.placeholder}
                        autoComplete="off"
                        autoCorrect="off"
                        autoCapitalize="off"
                        spellCheck={false}
                        enterKeyHint="go"
                        // 16 px au moins : en dessous, iOS zoome sur le champ.
                        className="h-14 w-full rounded-[3px] border border-line-strong bg-surface pr-3 pl-12 text-body text-ink outline-none transition-[border-color,box-shadow] duration-(--dur-quick) placeholder:text-ink-muted focus:border-accent focus:shadow-[inset_0_0_0_1px_var(--accent)] disabled:opacity-60"
                    />
                </div>
                <button type="submit" disabled={disabled} className="btn btn-primary h-14 px-5">
                    {dictionary.game.submit}
                </button>
            </form>

            {/* La ligne d'état : le message s'il y en a un, sinon les essais
                restants et l'indice. Hauteur réservée — elle ne pousse jamais
                les lignes de relevé. */}
            <div className="mt-2 flex min-h-11 items-center text-small text-ink-muted">
                <p aria-live="polite" className={message ? 'font-bold text-ink' : 'sr-only'}>
                    {message}
                </p>
                {!message && remainingLine}
            </div>

            {open && (
                <ul
                    id={listId}
                    role="listbox"
                    aria-label={dictionary.game.inputLabel}
                    className="absolute top-14 z-30 mt-1.5 max-h-[calc(100dvh-var(--header-h)-56px-16px)] w-full overflow-y-auto overscroll-contain rounded-[6px] border border-line-strong bg-surface py-1 shadow-float"
                >
                    {matches.map(({ c, name, alias }, i) => {
                        const already = guessed.includes(c.code);
                        const current = i === active;
                        return (
                            <li
                                key={c.code}
                                id={`${listId}-${i}`}
                                role="option"
                                aria-selected={current}
                                aria-disabled={already || undefined}
                                onMouseDown={(e) => {
                                    // `mousedown` et non `click` : le champ perdrait
                                    // le focus avant que le clic n'aboutisse, et la
                                    // liste se fermerait sous le curseur.
                                    e.preventDefault();
                                    submit(c.code);
                                }}
                                onMouseEnter={() => setActive(i)}
                                className={`relative flex min-h-12 cursor-pointer items-center gap-2 py-2 pr-3 pl-4 ${
                                    current ? 'bg-sunken' : ''
                                } ${already ? 'text-ink-muted' : ''}`}
                            >
                                {current && <span aria-hidden="true" className="absolute inset-y-1 left-0 w-[3px] bg-accent" />}
                                {/* Déjà joué : barré, mais toujours là — on le voit
                                    AVANT d'envoyer, au lieu de l'apprendre après. */}
                                <span className={`min-w-0 flex-1 ${already ? 'line-through decoration-1' : ''}`}>
                                    <Highlighted name={name} needle={needle} />
                                    {alias && <span className="text-small text-ink-muted"> — {alias}</span>}
                                    {already && <span className="sr-only"> ({dictionary.game.alreadyGuessed})</span>}
                                </span>
                                {current && (
                                    <CornerDownLeft aria-hidden="true" className="size-4 shrink-0 text-ink-muted" strokeWidth={1.75} />
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
