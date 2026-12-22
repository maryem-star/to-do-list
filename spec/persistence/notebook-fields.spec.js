const os = require('os');
const path = require('path');
const fs = require('fs');

const dbFile = path.join(os.tmpdir(), `todo-fields-${process.pid}.db`);
process.env.SQLITE_DB_LOCATION = dbFile;

const db = require('../../src/persistence/sqlite');

const NOTEBOOK = {
    id: 'nb-1',
    name: 'Journal',
    completed: false,
    content: 'Cher journal,\nAujourd\'hui, il fait beau. ✨',
    cover: 'lavande',
    icon: 'nuage',
};

beforeEach(async () => {
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
    await db.init();
});

afterEach(() => db.teardown());

afterAll(() => {
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
});

test('it stores and returns content, cover and icon', async () => {
    await db.storeItem(NOTEBOOK);

    expect(await db.getItem('nb-1')).toEqual(NOTEBOOK);
});

test('the list gives the cover and icon but not the (long) text', async () => {
    await db.storeItem(NOTEBOOK);

    const [item] = await db.getItems();
    expect(item).toEqual({
        id: 'nb-1',
        name: 'Journal',
        completed: false,
        cover: 'lavande',
        icon: 'nuage',
    });
    expect(item).not.toHaveProperty('content');
});

test('an update without the new fields keeps them', async () => {
    await db.storeItem(NOTEBOOK);

    await db.updateItem('nb-1', { name: 'Journal intime', completed: true });

    expect(await db.getItem('nb-1')).toEqual({
        ...NOTEBOOK,
        name: 'Journal intime',
        completed: true,
    });
});

test('the text can be emptied', async () => {
    await db.storeItem(NOTEBOOK);

    await db.updateItem('nb-1', { name: 'Journal', completed: false, content: '' });

    expect((await db.getItem('nb-1')).content).toBe('');
});

test('user text is stored as plain text, with quotes and SQL characters', async () => {
    const dangerous = `'); DROP TABLE todo_items; -- <script>alert(1)</script>`;
    await db.storeItem({ ...NOTEBOOK, content: dangerous });

    expect((await db.getItem('nb-1')).content).toBe(dangerous);
    expect(await db.getItems()).toHaveLength(1);
});
