// Règles de validation des carnets (utilisées par POST et PUT /items).
const COVERS = ['rose-clair', 'rose', 'lavande', 'violet', 'pois-blancs', 'pois-pastel'];
const ICONS = ['lune', 'etoile', 'coeur', 'fleur', 'nuage'];
const MAX_NAME_LENGTH = 255;
const MAX_CONTENT_LENGTH = 20000;

// Vérifie les champs facultatifs content, cover et icon.
// Renvoie { error } si l'un d'eux est invalide, sinon { value } avec seulement
// les champs présents (un champ absent ou null est simplement ignoré).
function validateNotebookFields(body) {
    const source = body || {};
    const value = {};

    if (source.content !== undefined && source.content !== null) {
        if (typeof source.content !== 'string') {
            return { error: 'Le texte du carnet doit être du texte.' };
        }
        if (source.content.length > MAX_CONTENT_LENGTH) {
            return {
                error: `Le texte ne doit pas dépasser ${MAX_CONTENT_LENGTH} caractères.`,
            };
        }
        value.content = source.content;
    }

    if (source.cover !== undefined && source.cover !== null) {
        if (!COVERS.includes(source.cover)) {
            return { error: 'Couverture inconnue.' };
        }
        value.cover = source.cover;
    }

    if (source.icon !== undefined && source.icon !== null) {
        if (!ICONS.includes(source.icon)) {
            return { error: 'Icône inconnue.' };
        }
        value.icon = source.icon;
    }

    return { value };
}

module.exports = {
    COVERS,
    ICONS,
    MAX_NAME_LENGTH,
    MAX_CONTENT_LENGTH,
    validateNotebookFields,
};
