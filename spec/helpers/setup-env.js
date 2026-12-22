// Exécuté avant chaque fichier de test : évite d'écrire dans /etc/todos
// (inaccessible sans droits root, par exemple dans Jenkins).
const os = require('os');
const path = require('path');

process.env.NODE_ENV = 'test';
if (!process.env.SQLITE_DB_LOCATION) {
    process.env.SQLITE_DB_LOCATION = path.join(os.tmpdir(), 'todo-unit-test.db');
}
