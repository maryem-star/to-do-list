const os = require('os');
const path = require('path');
const fs = require('fs');

// Base dédiée à ce fichier : on y fabrique d'abord une ANCIENNE base (sans les nouvelles colonnes).
const dbFile = path.join(os.tmpdir(), `todo-migration-${process.pid}.db`);
process.env.SQLITE_DB_LOCATION = dbFile;

const sqlite3 = require('sqlite3');
const db = require('../../src/persistence/sqlite');

const OLD_ITEMS = [
    { id: 'old-1', name: 'Ancienne tâche', completed: 0 },
    { id: 'old-2', name: 'Tâche déjà terminée', completed: 1 },
];

function createLegacyDatabase() {
    return new Promise((resolve, reject) => {
        const legacy = new sqlite3.Database(dbFile, err => {
            if (err) return reject(err);
            legacy.serialize(() => {
                legacy.run(
                    'CREATE TABLE todo_items (id varchar(36), name varchar(255), completed boolean)',
                );
                for (const item of OLD_ITEMS) {
                    legacy.run('INSERT INTO todo_items VALUES (?, ?, ?)', [
                        item.id,
                        item.name,
                        item.completed,
                    ]);
                }
                legacy.close(err2 => (err2 ? reject(err2) : resolve()));
            });
        });
    });
}

function columnNames() {
    return new Promise((resolve, reject) => {
        const check = new sqlite3.Database(dbFile, err => {
            if (err) return reject(err);
            check.all('PRAGMA table_info(todo_items)', (err2, rows) => {
                check.close();
                if (err2) return reject(err2);
                resolve(rows.map(row => row.name));
            });
        });
    });
}

beforeEach(async () => {
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
    await createLegacyDatabase();
});

afterAll(() => {
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
});

test('the migration adds the new columns', async () => {
    expect(await columnNames()).not.toContain('content');

    await db.init();
    await db.teardown();

    const columns = await columnNames();
    expect(columns).toEqual(expect.arrayContaining(['content', 'cover', 'icon']));
});

test('old tasks are kept, unchanged', async () => {
    await db.init();

    const items = await db.getItems();
    expect(items).toEqual([
        { id: 'old-1', name: 'Ancienne tâche', completed: false },
        { id: 'old-2', name: 'Tâche déjà terminée', completed: true },
    ]);
    expect(await db.getItem('old-1')).toEqual({
        id: 'old-1',
        name: 'Ancienne tâche',
        completed: false,
    });

    await db.teardown();
});

test('an old task can then receive text, a cover and an icon', async () => {
    await db.init();

    await db.updateItem('old-1', {
        name: 'Ancienne tâche',
        completed: false,
        content: 'Mon premier texte',
        cover: 'violet',
        icon: 'etoile',
    });

    expect(await db.getItem('old-1')).toEqual({
        id: 'old-1',
        name: 'Ancienne tâche',
        completed: false,
        content: 'Mon premier texte',
        cover: 'violet',
        icon: 'etoile',
    });
    // L'autre tâche n'est pas touchée.
    expect(await db.getItem('old-2')).toEqual({
        id: 'old-2',
        name: 'Tâche déjà terminée',
        completed: true,
    });

    await db.teardown();
});

test('running the migration twice is harmless', async () => {
    await db.init();
    await db.storeItem({
        id: 'new-1',
        name: 'Carnet',
        completed: false,
        content: 'Texte',
        cover: 'rose',
        icon: 'lune',
    });
    await db.teardown();

    await db.init(); // deuxième démarrage sur la même base
    const items = await db.getItems();
    expect(items).toHaveLength(3);
    expect((await db.getItem('new-1')).content).toBe('Texte');

    await db.teardown();
});
