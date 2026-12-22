const {
    COVERS,
    ICONS,
    MAX_CONTENT_LENGTH,
    validateNotebookFields,
} = require('../src/validation');

test('it lists the allowed covers and icons', () => {
    expect(COVERS).toEqual(
        expect.arrayContaining(['rose-clair', 'rose', 'lavande', 'violet', 'pois-blancs', 'pois-pastel']),
    );
    expect(ICONS).toEqual(['lune', 'etoile', 'coeur', 'fleur', 'nuage']);
});

test('absent or null fields are ignored', () => {
    expect(validateNotebookFields(undefined)).toEqual({ value: {} });
    expect(validateNotebookFields({})).toEqual({ value: {} });
    expect(validateNotebookFields({ content: null, cover: null, icon: null })).toEqual({ value: {} });
});

test('valid fields are returned', () => {
    expect(
        validateNotebookFields({ content: 'Bonjour', cover: 'violet', icon: 'fleur' }),
    ).toEqual({ value: { content: 'Bonjour', cover: 'violet', icon: 'fleur' } });
});

test('an empty text is allowed (to empty a notebook)', () => {
    expect(validateNotebookFields({ content: '' })).toEqual({ value: { content: '' } });
});

test('the maximum text length is accepted, one more is refused', () => {
    expect(validateNotebookFields({ content: 'a'.repeat(MAX_CONTENT_LENGTH) }).error).toBeUndefined();
    expect(validateNotebookFields({ content: 'a'.repeat(MAX_CONTENT_LENGTH + 1) }).error).toBeDefined();
});

test.each([
    ['a number as text', { content: 12 }],
    ['an object as text', { content: { a: 1 } }],
    ['an unknown cover', { cover: 'rouge-vif' }],
    ['a cover that is not a string', { cover: 3 }],
    ['an unknown icon', { icon: 'voiture' }],
    ['an HTML icon', { icon: '<img src=x onerror=alert(1)>' }],
])('it refuses %s', (_label, body) => {
    expect(validateNotebookFields(body).error).toBeDefined();
});
