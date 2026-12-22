const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const location = process.env.SQLITE_DB_LOCATION || '/etc/todos/todo.db';

let db, dbAll, dbRun;

// Colonnes ajoutées pour la « Bibliothèque » de carnets.
// Elles sont facultatives : une ancienne tâche garde ces champs vides (NULL).
const EXTRA_COLUMNS = [
    ['content', 'TEXT'],
    ['cover', 'varchar(30)'],
    ['icon', 'varchar(30)'],
];

// Migration « ajouter si absent » : ne supprime et ne modifie aucune donnée existante.
function migrate() {
    return new Promise((acc, rej) => {
        db.all('PRAGMA table_info(todo_items)', async (err, columns) => {
            if (err) return rej(err);
            const existing = columns.map(column => column.name);
            try {
                for (const [name, type] of EXTRA_COLUMNS) {
                    if (existing.includes(name)) continue;
                    await new Promise((ok, fail) =>
                        db.run(
                            `ALTER TABLE todo_items ADD COLUMN ${name} ${type}`,
                            e => (e ? fail(e) : ok()),
                        ),
                    );
                }
                acc();
            } catch (e) {
                rej(e);
            }
        });
    });
}

// Les champs vides (NULL) sont simplement absents : une ancienne tâche garde sa forme d'origine.
function toItem(row) {
    const item = {
        id: row.id,
        name: row.name,
        completed: row.completed === 1,
    };
    for (const field of ['content', 'cover', 'icon']) {
        if (row[field] !== null && row[field] !== undefined) {
            item[field] = row[field];
        }
    }
    return item;
}

function init() {
    const dirName = require('path').dirname(location);
    if (!fs.existsSync(dirName)) {
        fs.mkdirSync(dirName, { recursive: true });
    }

    return new Promise((acc, rej) => {
        db = new sqlite3.Database(location, err => {
            if (err) return rej(err);

            if (process.env.NODE_ENV !== 'test')
                console.log(`Using sqlite database at ${location}`);

            db.run(
                'CREATE TABLE IF NOT EXISTS todo_items (id varchar(36), name varchar(255), completed boolean)',
                (err, result) => {
                    if (err) return rej(err);
                    migrate().then(acc, rej);
                },
            );
        });
    });
}

async function teardown() {
    return new Promise((acc, rej) => {
        db.close(err => {
            if (err) rej(err);
            else acc();
        });
    });
}

// La liste ne contient pas le texte des carnets (il peut être long) : voir getItem.
async function getItems() {
    return new Promise((acc, rej) => {
        db.all(
            'SELECT id, name, completed, cover, icon FROM todo_items',
            (err, rows) => {
                if (err) return rej(err);
                acc(rows.map(toItem));
            },
        );
    });
}

async function getItem(id) {
    return new Promise((acc, rej) => {
        db.all('SELECT * FROM todo_items WHERE id=?', [id], (err, rows) => {
            if (err) return rej(err);
            acc(rows.map(toItem)[0]);
        });
    });
}

async function storeItem(item) {
    return new Promise((acc, rej) => {
        db.run(
            'INSERT INTO todo_items (id, name, completed, content, cover, icon) VALUES (?, ?, ?, ?, ?, ?)',
            [
                item.id,
                item.name,
                item.completed ? 1 : 0,
                item.content === undefined ? null : item.content,
                item.cover === undefined ? null : item.cover,
                item.icon === undefined ? null : item.icon,
            ],
            err => {
                if (err) return rej(err);
                acc();
            },
        );
    });
}

// content, cover et icon sont facultatifs : s'ils sont absents, la valeur enregistrée est conservée.
async function updateItem(id, item) {
    return new Promise((acc, rej) => {
        db.run(
            'UPDATE todo_items SET name=?, completed=?, content=COALESCE(?, content), cover=COALESCE(?, cover), icon=COALESCE(?, icon) WHERE id = ?',
            [
                item.name,
                item.completed ? 1 : 0,
                item.content === undefined ? null : item.content,
                item.cover === undefined ? null : item.cover,
                item.icon === undefined ? null : item.icon,
                id,
            ],
            err => {
                if (err) return rej(err);
                acc();
            },
        );
    });
}

async function removeItem(id) {
    return new Promise((acc, rej) => {
        db.run('DELETE FROM todo_items WHERE id = ?', [id], err => {
            if (err) return rej(err);
            acc();
        });
    });
}

module.exports = {
    init,
    teardown,
    getItems,
    getItem,
    storeItem,
    updateItem,
    removeItem,
};
