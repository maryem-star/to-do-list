const db = require('../../src/persistence');
const addItem = require('../../src/routes/addItem');
const updateItem = require('../../src/routes/updateItem');
const getItem = require('../../src/routes/getItem');

jest.mock('uuid', () => ({ v4: jest.fn(() => 'fixed-id') }));

jest.mock('../../src/persistence', () => ({
    storeItem: jest.fn(),
    updateItem: jest.fn(),
    getItem: jest.fn(),
}));

function makeRes() {
    return { send: jest.fn(), status: jest.fn().mockReturnThis() };
}

beforeEach(() => jest.clearAllMocks());

describe('addItem with notebook fields', () => {
    test('it stores the cover, icon and text when they are valid', async () => {
        const res = makeRes();

        await addItem(
            { body: { name: 'Journal', cover: 'rose', icon: 'lune', content: 'Salut' } },
            res,
        );

        expect(db.storeItem).toHaveBeenCalledWith({
            id: 'fixed-id',
            name: 'Journal',
            completed: false,
            cover: 'rose',
            icon: 'lune',
            content: 'Salut',
        });
        expect(res.status).not.toHaveBeenCalled();
    });

    test('an old-style call stores exactly the same item as before', async () => {
        const res = makeRes();

        await addItem({ body: { name: 'Simple' } }, res);

        const stored = db.storeItem.mock.calls[0][0];
        expect(Object.keys(stored).sort()).toEqual(['completed', 'id', 'name']);
    });

    test.each([
        ['an unknown cover', { name: 'X', cover: 'noir' }],
        ['an unknown icon', { name: 'X', icon: 'avion' }],
        ['a text that is too long', { name: 'X', content: 'a'.repeat(20001) }],
    ])('it rejects %s', async (_label, body) => {
        const res = makeRes();

        await addItem({ body }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(db.storeItem).not.toHaveBeenCalled();
    });
});

describe('updateItem with notebook fields', () => {
    test('it passes content, cover and icon to the database', async () => {
        const res = makeRes();
        db.getItem.mockResolvedValue({ id: 'a' });

        await updateItem(
            {
                params: { id: 'a' },
                body: { name: 'T', completed: true, content: 'Texte', cover: 'violet', icon: 'coeur' },
            },
            res,
        );

        expect(db.updateItem).toHaveBeenCalledWith('a', {
            name: 'T',
            completed: true,
            content: 'Texte',
            cover: 'violet',
            icon: 'coeur',
        });
    });

    test.each([
        ['an unknown cover', { name: 'T', cover: 'noir' }],
        ['an unknown icon', { name: 'T', icon: 'avion' }],
        ['a text that is too long', { name: 'T', content: 'a'.repeat(20001) }],
        ['a name that is too long', { name: 'n'.repeat(256) }],
    ])('it rejects %s', async (_label, body) => {
        const res = makeRes();

        await updateItem({ params: { id: 'a' }, body }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(db.updateItem).not.toHaveBeenCalled();
    });
});

describe('getItem', () => {
    test('it returns the full notebook', async () => {
        const res = makeRes();
        const notebook = { id: 'a', name: 'T', completed: false, content: 'Texte' };
        db.getItem.mockResolvedValue(notebook);

        await getItem({ params: { id: 'a' } }, res);

        expect(db.getItem).toHaveBeenCalledWith('a');
        expect(res.send).toHaveBeenCalledWith(notebook);
    });

    test('it returns 404 when the notebook does not exist', async () => {
        const res = makeRes();
        db.getItem.mockResolvedValue(undefined);

        await getItem({ params: { id: 'zzz' } }, res);

        expect(res.status).toHaveBeenCalledWith(404);
    });
});
