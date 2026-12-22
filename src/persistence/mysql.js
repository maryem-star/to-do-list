const waitPort = require('wait-port');
const fs = require('fs');
const mysql = require('mysql2');

const {
    MYSQL_HOST: HOST,
    MYSQL_HOST_FILE: HOST_FILE,
    MYSQL_USER: USER,
    MYSQL_USER_FILE: USER_FILE,
    MYSQL_PASSWORD: PASSWORD,
    MYSQL_PASSWORD_FILE: PASSWORD_FILE,
    MYSQL_DB: DB,
    MYSQL_DB_FILE: DB_FILE,
} = process.env;

let pool;

async function init() {
    const host = HOST_FILE ? fs.readFileSync(HOST_FILE) : HOST;
    const user = USER_FILE ? fs.readFileSync(USER_FILE) : USER;
    const password = PASSWORD_FILE ? fs.readFileSync(PASSWORD_FILE) : PASSWORD;
    const database = DB_FILE ? fs.readFileSync(DB_FILE) : DB;

    await waitPort({ 
        host, 
        port: 3306,
        timeout: 10000,
        waitForDns: true,
    });

    pool = mysql.createPool({
        connectionLimit: 5,
        host,
        user,
        password,
        database,
        charset: 'utf8mb4',
    });

    return new Promise((acc, rej) => {
        pool.query(
            'CREATE TABLE IF NOT EXISTS todo_items (id varchar(36), name varchar(255), completed boolean) DEFAULT CHARSET utf8mb4',
            err => {
                if (err) return rej(err);

                migrate().then(() => {
                    console.log(`Connected to mysql db at host ${HOST}`);
                    acc();
                }, rej);
            },
        );
    });
}

// Colonnes ajoutées pour la « Bibliothèque » de carnets (facultatives, vides pour les anciennes tâches).
const EXTRA_COLUMNS = [
    ['content', 'TEXT NULL'],
    ['cover', 'varchar(30) NULL'],
    ['icon', 'varchar(30) NULL'],
];

// Migration « ajouter si absent » : ne supprime et ne modifie aucune donnée existante.
function migrate() {
    return new Promise((acc, rej) => {
        pool.query('SHOW COLUMNS FROM todo_items', async (err, columns) => {
            if (err) return rej(err);
            const existing = columns.map(column => column.Field);
            try {
                for (const [name, type] of EXTRA_COLUMNS) {
                    if (existing.includes(name)) continue;
                    await new Promise((ok, fail) =>
                        pool.query(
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

async function teardown() {
    return new Promise((acc, rej) => {
        pool.end(err => {
            if (err) rej(err);
            else acc();
        });
    });
}

// La liste ne contient pas le texte des carnets (il peut être long) : voir getItem.
async function getItems() {
    return new Promise((acc, rej) => {
        pool.query(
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
        pool.query('SELECT * FROM todo_items WHERE id=?', [id], (err, rows) => {
            if (err) return rej(err);
            acc(rows.map(toItem)[0]);
        });
    });
}

async function storeItem(item) {
    return new Promise((acc, rej) => {
        pool.query(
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
        pool.query(
            'UPDATE todo_items SET name=?, completed=?, content=COALESCE(?, content), cover=COALESCE(?, cover), icon=COALESCE(?, icon) WHERE id=?',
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
        pool.query('DELETE FROM todo_items WHERE id = ?', [id], err => {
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
