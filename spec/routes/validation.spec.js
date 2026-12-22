const db = require('../../src/persistence');
const addItem = require('../../src/routes/addItem');
const updateItem = require('../../src/routes/updateItem');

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

describe('addItem', () => {
    test.each([
        ['an empty name', { name: '' }],
        ['a blank name', { name: '   ' }],
        ['a missing name', {}],
        ['a non-string name', { name: 42 }],
    ])('it rejects %s', async (_label, body) => {
        const res = makeRes();

        await addItem({ body }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(db.storeItem).not.toHaveBeenCalled();
    });

    test('it rejects a missing body', async () => {
        const res = makeRes();

        await addItem({}, res);

        expect(res.status).toHaveBeenCalledWith(400);
    });

    test('it rejects a name that is too long', async () => {
        const res = makeRes();

        await addItem({ body: { name: 'x'.repeat(256) } }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(db.storeItem).not.toHaveBeenCalled();
    });

    test('it trims the name before storing', async () => {
        const res = makeRes();

        await addItem({ body: { name: '  Acheter du pain  ' } }, res);

        expect(db.storeItem).toHaveBeenCalledWith({
            id: 'fixed-id',
            name: 'Acheter du pain',
            completed: false,
        });
        expect(res.status).not.toHaveBeenCalled();
    });
});

describe('updateItem', () => {
    test('it rejects an update without a name', async () => {
        const res = makeRes();

        await updateItem({ params: { id: 'a' }, body: { completed: true } }, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(db.updateItem).not.toHaveBeenCalled();
    });

    test('it returns 404 when the item does not exist', async () => {
        const res = makeRes();
        db.getItem.mockResolvedValue(undefined);

        await updateItem(
            { params: { id: 'missing' }, body: { name: 'X', completed: true } },
            res,
        );

        expect(res.status).toHaveBeenCalledWith(404);
    });
});
