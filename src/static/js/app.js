// Bibliothèque de carnets.
// Ce fichier est compilé dans le navigateur par Babel 6 : pas de async/await, pas de ?. ni de ??.
const { useState, useEffect, useLayoutEffect, useRef } = React;

const PLUM = '#6E1E72';
const MAX_TITLE = 100;
const MAX_CONTENT = 20000;
const SAVE_DELAY_MS = 800;

const COVERS = [
    { id: 'rose-clair', label: 'Rose clair', fill: '#F7C6DD', pattern: null },
    { id: 'rose', label: 'Rose', fill: '#EE82B7', pattern: null },
    { id: 'lavande', label: 'Lavande', fill: '#AB9CD9', pattern: null },
    { id: 'violet', label: 'Violet', fill: '#8E7EDC', pattern: null },
    { id: 'pois-blancs', label: 'Rose à pois blancs', fill: '#EE82B7', pattern: 'dots-white' },
    { id: 'pois-pastel', label: 'Pois pastel', fill: '#F7C6DD', pattern: 'dots-pastel' },
];
const ICONS = [
    { id: 'lune', label: 'Lune' },
    { id: 'etoile', label: 'Étoile' },
    { id: 'coeur', label: 'Cœur' },
    { id: 'fleur', label: 'Fleur' },
    { id: 'nuage', label: 'Nuage' },
];
const DEFAULT_COVER = 'rose';
const DEFAULT_ICON = 'lune';

// Les anciennes tâches n'ont ni couverture ni icône : on leur en donne une par défaut.
function normalize(item) {
    return {
        id: item.id,
        name: item.name,
        completed: !!item.completed,
        content: typeof item.content === 'string' ? item.content : '',
        cover: item.cover || DEFAULT_COVER,
        icon: item.icon || DEFAULT_ICON,
    };
}

function findCover(id) {
    return COVERS.filter(c => c.id === id)[0] || COVERS.filter(c => c.id === DEFAULT_COVER)[0];
}

// Dernière sauvegarde en cours : la bibliothèque l'attend avant de se recharger.
let pendingSave = Promise.resolve();

/* ---------------------------------------------------------------- Dessins (SVG intégrés) */

function SvgDefs() {
    return (
        <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
            <defs>
                <pattern id="dots-white" width="14" height="14" patternUnits="userSpaceOnUse">
                    <circle cx="4" cy="4" r="2.2" fill="#fff" />
                    <circle cx="11" cy="11" r="2.2" fill="#fff" />
                </pattern>
                <pattern id="dots-pastel" width="20" height="20" patternUnits="userSpaceOnUse">
                    <circle cx="4" cy="4" r="2.4" fill="#AB9CD9" />
                    <circle cx="14" cy="4" r="2.4" fill="#BFE8D6" />
                    <circle cx="9" cy="10" r="2.4" fill="#EE82B7" />
                    <circle cx="4" cy="16" r="2.4" fill="#FFE9A8" />
                    <circle cx="14" cy="16" r="2.4" fill="#AB9CD9" />
                </pattern>
            </defs>
        </svg>
    );
}

// Icône dans une grille de 24 x 24.
function IconShape(props) {
    const style = { fill: '#fff', stroke: PLUM, strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' };
    switch (props.id) {
        case 'etoile':
            return <polygon points="12,2.8 14.8,8.7 21.2,9.5 16.5,13.9 17.7,20.3 12,17.2 6.3,20.3 7.5,13.9 2.8,9.5 9.2,8.7" style={style} />;
        case 'coeur':
            return <path d="M12 20.5C5 15.6 3 12.6 3 9.4 3 6.9 5 5 7.4 5c1.8 0 3.4 1 4.6 2.7C13.2 6 14.8 5 16.6 5 19 5 21 6.9 21 9.4c0 3.2-2 6.2-9 11.1z" style={style} />;
        case 'fleur':
            return (
                <g style={style}>
                    <circle cx="12" cy="6.8" r="3.6" />
                    <circle cx="16.95" cy="10.4" r="3.6" />
                    <circle cx="15.06" cy="16.2" r="3.6" />
                    <circle cx="8.94" cy="16.2" r="3.6" />
                    <circle cx="7.05" cy="10.4" r="3.6" />
                    <circle cx="12" cy="12" r="2.4" style={{ fill: '#FFE9A8' }} />
                </g>
            );
        case 'nuage':
            return <path d="M7.5 18.5a4.2 4.2 0 0 1-.7-8.35A5.9 5.9 0 0 1 18 9.6a4.45 4.45 0 0 1-.5 8.9z" style={style} />;
        default:
            return <path d="M20.5 13.2A8.6 8.6 0 1 1 10.8 3.5a6.8 6.8 0 0 0 9.7 9.7z" style={style} />;
    }
}

function IconSvg(props) {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <IconShape id={props.id} />
        </svg>
    );
}

function NotebookArt(props) {
    const cover = findCover(props.cover);
    return (
        <svg className="notebook-art" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
            {/* pages blanches visibles en bas du carnet */}
            <rect x="18" y="112" width="90" height="32" rx="7" fill="#fff" stroke={PLUM} strokeWidth="3" />
            <path d="M28 128 H98 M28 136 H88" stroke="#E7C3E9" strokeWidth="2.5" strokeLinecap="round" />
            {/* couverture */}
            <rect x="10" y="8" width="100" height="116" rx="13" fill={cover.fill} stroke={PLUM} strokeWidth="3" />
            {cover.pattern ? (
                <rect x="10" y="8" width="100" height="116" rx="13" fill={'url(#' + cover.pattern + ')'} />
            ) : null}
            {/* tranche */}
            <path d="M10 21 A13 13 0 0 1 23 8 H28 V124 H23 A13 13 0 0 1 10 111 Z" fill="#000" opacity="0.1" />
            <path d="M28 8 V124" stroke={PLUM} strokeWidth="3" />
            {/* médaillon avec l'icône */}
            <circle cx="69" cy="62" r="27" fill="rgba(255,255,255,0.6)" stroke={PLUM} strokeWidth="2.5" />
            <g transform="translate(51 44) scale(1.5)">
                <IconShape id={props.icon} />
            </g>
            {props.done ? (
                <g>
                    <circle cx="98" cy="20" r="11" fill="#fff" stroke={PLUM} strokeWidth="2.5" />
                    <path d="M92.5 20.5 L96.5 24.5 L104 16" fill="none" stroke={PLUM} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </g>
            ) : null}
        </svg>
    );
}

function PlusIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
    );
}

function BackIcon() {
    return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>
    );
}

/* ---------------------------------------------------------------- Fenêtre de dialogue accessible */

const FOCUSABLE = 'button, input, textarea, select, [href], [tabindex]:not([tabindex="-1"])';

function Dialog(props) {
    const ref = useRef(null);
    const closeRef = useRef(props.onClose);
    closeRef.current = props.onClose;

    useLayoutEffect(() => {
        const previous = document.activeElement;
        const node = ref.current;
        const first = node.querySelector('[data-autofocus]') || node.querySelector(FOCUSABLE);
        if (first) first.focus();

        function onKey(e) {
            if (e.key === 'Escape') {
                e.stopPropagation();
                closeRef.current();
                return;
            }
            if (e.key !== 'Tab') return;
            const items = Array.prototype.filter.call(node.querySelectorAll(FOCUSABLE), el => !el.disabled);
            if (!items.length) return;
            const firstItem = items[0];
            const lastItem = items[items.length - 1];
            if (e.shiftKey && document.activeElement === firstItem) {
                e.preventDefault();
                lastItem.focus();
            } else if (!e.shiftKey && document.activeElement === lastItem) {
                e.preventDefault();
                firstItem.focus();
            }
        }
        document.addEventListener('keydown', onKey);
        return () => {
            document.removeEventListener('keydown', onKey);
            if (previous && previous.focus) previous.focus();
        };
    }, []);

    return (
        <div
            className="backdrop"
            onMouseDown={e => {
                if (e.target === e.currentTarget) closeRef.current();
            }}
        >
            <div className="dialog" role="dialog" aria-modal="true" aria-labelledby={props.titleId} ref={ref}>
                {props.children}
            </div>
        </div>
    );
}

/* ---------------------------------------------------------------- Choix de couverture et d'icône */

function CoverPicker(props) {
    return (
        <fieldset className="choice-group">
            <legend>Couverture</legend>
            <div className="choices">
                {COVERS.map(c => (
                    <label className="choice" key={c.id}>
                        <input
                            type="radio"
                            name={props.name}
                            value={c.id}
                            checked={props.value === c.id}
                            onChange={() => props.onChange(c.id)}
                        />
                        <span className={'swatch cover-' + c.id} />
                        <span className="sr-only">{c.label}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

function IconPicker(props) {
    return (
        <fieldset className="choice-group">
            <legend>Icône</legend>
            <div className="choices">
                {ICONS.map(i => (
                    <label className="choice" key={i.id}>
                        <input
                            type="radio"
                            name={props.name}
                            value={i.id}
                            checked={props.value === i.id}
                            onChange={() => props.onChange(i.id)}
                        />
                        <span className="swatch">
                            <IconSvg id={i.id} />
                        </span>
                        <span className="sr-only">{i.label}</span>
                    </label>
                ))}
            </div>
        </fieldset>
    );
}

/* ---------------------------------------------------------------- Nouveau carnet */

function NewNotebookDialog(props) {
    const [name, setName] = useState('');
    const [cover, setCover] = useState('rose');
    const [icon, setIcon] = useState('lune');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const inputRef = useRef(null);

    function submit(e) {
        e.preventDefault();
        const title = name.trim();
        if (!title) {
            setError('Donne un titre à ton carnet.');
            if (inputRef.current) inputRef.current.focus();
            return;
        }
        setBusy(true);
        setError(null);
        fetch('/items', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: title, cover: cover, icon: icon, content: '' }),
        })
            .then(r => {
                if (!r.ok) throw new Error('Création impossible');
                return r.json();
            })
            .then(item => props.onCreated(item.id))
            .catch(() => {
                setError('Impossible de créer le carnet. Réessaie.');
                setBusy(false);
            });
    }

    return (
        <Dialog titleId="new-title" onClose={props.onClose}>
            <h2 id="new-title">Nouveau carnet</h2>
            <form onSubmit={submit}>
                <div className="field">
                    <label htmlFor="new-name">Titre du carnet</label>
                    <input
                        id="new-name"
                        type="text"
                        value={name}
                        maxLength={MAX_TITLE}
                        onChange={e => setName(e.target.value)}
                        ref={inputRef}
                        data-autofocus="true"
                        autoComplete="off"
                    />
                </div>
                <CoverPicker name="new-cover" value={cover} onChange={setCover} />
                <IconPicker name="new-icon" value={icon} onChange={setIcon} />
                {error ? (
                    <p className="form-error" role="alert">
                        {error}
                    </p>
                ) : null}
                <div className="dialog-actions">
                    <button type="button" className="btn btn-light" onClick={props.onClose}>
                        Annuler
                    </button>
                    <button type="submit" className="btn" disabled={busy}>
                        {busy ? 'Création...' : 'Créer le carnet'}
                    </button>
                </div>
            </form>
        </Dialog>
    );
}

/* ---------------------------------------------------------------- Bibliothèque (accueil) */

function AppInfo() {
    const [info, setInfo] = useState(null);

    useEffect(() => {
        fetch('/version')
            .then(r => (r.ok ? r.json() : null))
            .then(setInfo)
            .catch(() => setInfo(null));
    }, []);

    if (!info) return null;
    return (
        <p className="app-info">
            Version {info.version} · serveur {info.hostname}
        </p>
    );
}

function Library(props) {
    const [items, setItems] = useState(null);
    const [error, setError] = useState(false);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        document.title = 'Bibliothèque';
    }, []);

    useEffect(() => {
        let cancelled = false;
        setError(false);
        pendingSave
            .then(() => fetch('/items'))
            .then(r => {
                if (!r.ok) throw new Error('Chargement impossible');
                return r.json();
            })
            .then(list => {
                if (!cancelled) setItems(list.map(normalize));
            })
            .catch(() => {
                if (!cancelled) setError(true);
            });
        return () => {
            cancelled = true;
        };
    }, [attempt]);

    // Au retour d'un carnet, le focus revient sur ce carnet (confort au clavier).
    useEffect(() => {
        if (items && props.lastOpenedId) {
            const button = document.querySelector('[data-notebook-id="' + props.lastOpenedId + '"]');
            if (button) button.focus();
        }
    }, [items]);

    return (
        <section className="library">
            <h1 className="library-title">Bibliothèque</h1>
            <div className="library-actions">
                <button type="button" className="btn" onClick={props.onNew}>
                    <PlusIcon />
                    Nouveau carnet
                </button>
            </div>

            {error ? (
                <div className="message">
                    <p className="message-error" role="alert">
                        Impossible de charger la bibliothèque.
                    </p>
                    <button type="button" className="btn btn-light" onClick={() => setAttempt(attempt + 1)}>
                        Réessayer
                    </button>
                </div>
            ) : items === null ? (
                <p className="message" role="status">
                    Chargement...
                </p>
            ) : items.length === 0 ? (
                <p className="empty">Ta bibliothèque est vide. Crée ton premier carnet !</p>
            ) : (
                <ul className="shelf">
                    {items.map(item => (
                        <li key={item.id}>
                            <button
                                type="button"
                                className="notebook"
                                data-notebook-id={item.id}
                                aria-label={'Ouvrir le carnet ' + item.name + (item.completed ? ' (terminé)' : '')}
                                onClick={() => props.onOpen(item.id)}
                            >
                                <NotebookArt cover={item.cover} icon={item.icon} done={item.completed} />
                                <span className="notebook-title">{item.name}</span>
                                {item.completed ? <span className="notebook-done">Terminé</span> : null}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <AppInfo />
        </section>
    );
}

/* ---------------------------------------------------------------- Page du cahier */

function NotebookPage(props) {
    const id = props.id;
    const [draft, setDraft] = useState(null);
    const [loadState, setLoadState] = useState('loading'); // loading | ready | missing | error
    const [status, setStatus] = useState('saved'); // saving | saved | error
    const [showStyle, setShowStyle] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleteError, setDeleteError] = useState(false);

    const draftRef = useRef(null);
    const savedName = useRef('');
    const timer = useRef(null);
    const queue = useRef(Promise.resolve());
    const changeVersion = useRef(0);
    const sentVersion = useRef(0);
    const alive = useRef(true);
    const textRef = useRef(null);

    // Chargement du carnet
    useEffect(() => {
        let cancelled = false;
        setLoadState('loading');
        fetch('/items/' + id)
            .then(r => {
                if (r.status === 404) return null;
                if (!r.ok) throw new Error('Chargement impossible');
                return r.json();
            })
            .then(item => {
                if (cancelled) return;
                if (!item) {
                    setLoadState('missing');
                    return;
                }
                const loaded = normalize(item);
                draftRef.current = loaded;
                savedName.current = loaded.name;
                setDraft(loaded);
                setLoadState('ready');
            })
            .catch(() => {
                if (!cancelled) setLoadState('error');
            });
        return () => {
            cancelled = true;
        };
    }, [id]);

    useEffect(() => {
        document.title = draft ? draft.name + ' · Bibliothèque' : 'Bibliothèque';
    }, [draft && draft.name]);

    // Le texte reçoit le focus à l'ouverture du carnet.
    useEffect(() => {
        if (loadState === 'ready' && textRef.current) textRef.current.focus();
    }, [loadState]);

    // Envoie la dernière version écrite (une seule requête à la fois, dans l'ordre).
    function sendLatest(keepalive) {
        const version = changeVersion.current;
        const current = draftRef.current;
        if (!current || version === sentVersion.current) return Promise.resolve();
        const name = current.name.trim() ? current.name : savedName.current;
        if (alive.current) setStatus('saving');
        return fetch('/items/' + id, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            keepalive: !!keepalive,
            body: JSON.stringify({
                name: name,
                completed: current.completed,
                content: current.content,
                cover: current.cover,
                icon: current.icon,
            }),
        })
            .then(r => {
                if (!r.ok) throw new Error('Enregistrement impossible');
                sentVersion.current = version;
                savedName.current = name;
                if (alive.current && changeVersion.current === version) setStatus('saved');
            })
            .catch(() => {
                if (alive.current) setStatus('error');
            });
    }

    function flush() {
        clearTimeout(timer.current);
        queue.current = queue.current.then(() => sendLatest(false));
        pendingSave = queue.current;
        return queue.current;
    }

    // Modification : on met à jour l'écran tout de suite, la sauvegarde suit après une courte pause.
    function edit(changes, saveNow) {
        draftRef.current = Object.assign({}, draftRef.current, changes);
        setDraft(draftRef.current);
        changeVersion.current += 1;
        setStatus('saving');
        clearTimeout(timer.current);
        if (saveNow) flush();
        else timer.current = setTimeout(flush, SAVE_DELAY_MS);
    }

    // Sauvegarde en quittant le carnet, en fermant l'onglet ou en changeant d'application.
    useEffect(() => {
        alive.current = true;
        function onHide() {
            if (changeVersion.current !== sentVersion.current) {
                clearTimeout(timer.current);
                sendLatest(true);
            }
        }
        function onVisibility() {
            if (document.visibilityState === 'hidden') onHide();
        }
        window.addEventListener('beforeunload', onHide);
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            window.removeEventListener('beforeunload', onHide);
            document.removeEventListener('visibilitychange', onVisibility);
            alive.current = false;
            if (changeVersion.current !== sentVersion.current) flush();
        };
    }, [id]);

    function goBack() {
        flush().then(() => props.onBack());
    }

    function deleteNotebook() {
        setDeleteError(false);
        fetch('/items/' + id, { method: 'DELETE' })
            .then(r => {
                if (!r.ok) throw new Error('Suppression impossible');
                clearTimeout(timer.current);
                sentVersion.current = changeVersion.current; // rien à enregistrer pour un carnet supprimé
                props.onBack();
            })
            .catch(() => setDeleteError(true));
    }

    if (loadState === 'loading') {
        return (
            <section className="page">
                <p className="message" role="status">
                    Chargement...
                </p>
            </section>
        );
    }
    if (loadState === 'missing' || loadState === 'error') {
        return (
            <section className="page">
                <p className="message message-error" role="alert">
                    {loadState === 'missing' ? "Ce carnet n'existe plus." : 'Impossible de charger ce carnet.'}
                </p>
                <p className="message">
                    <button type="button" className="btn" onClick={props.onBack}>
                        Retour à la bibliothèque
                    </button>
                </p>
            </section>
        );
    }

    const statusText = status === 'saving' ? 'Enregistrement...' : status === 'saved' ? 'Enregistré' : 'Erreur';

    return (
        <section className="page">
            <div className="page-top">
                <button type="button" className="btn btn-light" onClick={goBack}>
                    <BackIcon />
                    Bibliothèque
                </button>
                <p className={'save-status status-' + status} role="status" aria-live="polite">
                    <span>{statusText}</span>
                    {status === 'error' ? (
                        <button type="button" className="link-btn" onClick={flush}>
                            Réessayer
                        </button>
                    ) : null}
                </p>
            </div>

            <div className="page-head">
                <NotebookArt cover={draft.cover} icon={draft.icon} done={draft.completed} />
                <input
                    className="title-input"
                    type="text"
                    aria-label="Titre du carnet"
                    value={draft.name}
                    maxLength={MAX_TITLE}
                    onChange={e => edit({ name: e.target.value }, false)}
                    onBlur={() => {
                        if (!draftRef.current.name.trim()) edit({ name: savedName.current }, false);
                    }}
                />
            </div>
            {draft.completed ? <p className="badge-done">Terminé</p> : null}

            <div className="toolbar">
                <button
                    type="button"
                    className="btn btn-light"
                    aria-pressed={draft.completed}
                    onClick={() => edit({ completed: !draft.completed }, true)}
                >
                    {draft.completed ? 'Rouvrir le carnet' : 'Marquer comme terminé'}
                </button>
                <button
                    type="button"
                    className="btn btn-light"
                    aria-expanded={showStyle}
                    aria-controls="style-panel"
                    onClick={() => setShowStyle(!showStyle)}
                >
                    Personnaliser
                </button>
                <button type="button" className="btn btn-light" onClick={() => setConfirmDelete(true)}>
                    Supprimer
                </button>
            </div>

            {showStyle ? (
                <div className="style-panel" id="style-panel">
                    <CoverPicker name="page-cover" value={draft.cover} onChange={c => edit({ cover: c }, true)} />
                    <IconPicker name="page-icon" value={draft.icon} onChange={i => edit({ icon: i }, true)} />
                </div>
            ) : null}

            <textarea
                className="paper"
                aria-label="Contenu du carnet"
                placeholder="Écris ici ce que tu veux..."
                value={draft.content}
                maxLength={MAX_CONTENT}
                ref={textRef}
                onChange={e => edit({ content: e.target.value }, false)}
            />
            <p className="counter">
                {draft.content.length.toLocaleString('fr-FR')} / {MAX_CONTENT.toLocaleString('fr-FR')} caractères
            </p>

            {confirmDelete ? (
                <Dialog titleId="delete-title" onClose={() => setConfirmDelete(false)}>
                    <h2 id="delete-title">Supprimer ce carnet ?</h2>
                    <p>
                        « {draft.name} » et tout ce que tu as écrit dedans seront supprimés. Cette action est
                        définitive.
                    </p>
                    {deleteError ? (
                        <p className="form-error" role="alert">
                            Impossible de supprimer le carnet. Réessaie.
                        </p>
                    ) : null}
                    <div className="dialog-actions">
                        <button
                            type="button"
                            className="btn btn-light"
                            data-autofocus="true"
                            onClick={() => setConfirmDelete(false)}
                        >
                            Annuler
                        </button>
                        <button type="button" className="btn btn-danger" onClick={deleteNotebook}>
                            Supprimer définitivement
                        </button>
                    </div>
                </Dialog>
            ) : null}
        </section>
    );
}

/* ---------------------------------------------------------------- Application */

// Adresse « #/carnet/<id> » : F5 et le bouton « précédent » du navigateur fonctionnent.
function parseRoute() {
    const match = /^#\/carnet\/([A-Za-z0-9-]+)$/.exec(window.location.hash);
    return match ? { page: 'notebook', id: match[1] } : { page: 'library' };
}

function useRoute() {
    const [route, setRoute] = useState(parseRoute);
    useEffect(() => {
        function onChange() {
            setRoute(parseRoute());
        }
        window.addEventListener('hashchange', onChange);
        return () => window.removeEventListener('hashchange', onChange);
    }, []);
    return route;
}

function App() {
    const route = useRoute();
    const [creating, setCreating] = useState(false);
    const lastOpened = useRef(null);

    if (route.page === 'notebook') lastOpened.current = route.id;

    function open(id) {
        window.location.hash = '#/carnet/' + id;
    }
    function goLibrary() {
        window.location.hash = '#/';
    }

    return (
        <React.Fragment>
            <SvgDefs />
            <main>
                {route.page === 'notebook' ? (
                    <NotebookPage key={route.id} id={route.id} onBack={goLibrary} />
                ) : (
                    <Library onOpen={open} onNew={() => setCreating(true)} lastOpenedId={lastOpened.current} />
                )}
            </main>
            {creating ? (
                <NewNotebookDialog
                    onClose={() => setCreating(false)}
                    onCreated={id => {
                        setCreating(false);
                        open(id);
                    }}
                />
            ) : null}
        </React.Fragment>
    );
}

ReactDOM.render(<App />, document.getElementById('root'));
