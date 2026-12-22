const os = require('os');
const path = require('path');
const fs = require('fs');

const dbFile = path.join(os.tmpdir(), `todo-library-${process.pid}.db`);
process.env.SQLITE_DB_LOCATION = dbFile;

jest.mock('uuid', () => ({ v4: () => require('crypto').randomUUID() }));

const app = require('../src/app');
const db = require('../src/persistence');

let server;
let base;

async function call(method, url, body) {
    const options = { method, headers: {} };
    if (body !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }
    const response = await fetch(base + url, options);
    const text = await response.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch (e) {}
    return { status: response.status, json, text };
}

beforeAll(async () => {
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
    await db.init();
    await new Promise(resolve => {
        server = app.listen(0, resolve);
    });
    base = `http://127.0.0.1:${server.address().port}`;
});

afterAll(async () => {
    await new Promise(resolve => server.close(resolve));
    await db.teardown();
    if (fs.existsSync(dbFile)) fs.unlinkSync(dbFile);
});

test('create a notebook, open it, write in it, and find the text again', async () => {
    let res = await call('POST', '/items', {
        name: 'Mon journal',
        cover: 'lavande',
        icon: 'nuage',
        content: '',
    });
    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ name: 'Mon journal', cover: 'lavande', icon: 'nuage', content: '' });
    const id = res.json.id;

    // Sauvegarde automatique : le titre est renvoyé avec le texte
    res = await call('PUT', `/items/${id}`, {
        name: 'Mon journal',
        completed: false,
        content: 'Ligne 1\nLigne 2 avec des accents é è ç ✨',
    });
    expect(res.status).toBe(200);

    // Équivalent d'un F5 : on relit depuis le serveur
    res = await call('GET', `/items/${id}`);
    expect(res.status).toBe(200);
    expect(res.json.content).toBe('Ligne 1\nLigne 2 avec des accents é è ç ✨');
    expect(res.json.cover).toBe('lavande');
    expect(res.json.icon).toBe('nuage');
});

test('the library list shows cover and icon but not the text', async () => {
    const res = await call('GET', '/items');
    expect(res.status).toBe(200);
    const journal = res.json.find(item => item.name === 'Mon journal');
    expect(journal.cover).toBe('lavande');
    expect(journal.icon).toBe('nuage');
    expect(journal).not.toHaveProperty('content');
});

test('changing the cover and marking as done keeps the text', async () => {
    const list = await call('GET', '/items');
    const id = list.json.find(item => item.name === 'Mon journal').id;

    const res = await call('PUT', `/items/${id}`, {
        name: 'Mon journal',
        completed: true,
        cover: 'violet',
        icon: 'etoile',
    });
    expect(res.status).toBe(200);
    expect(res.json).toMatchObject({ completed: true, cover: 'violet', icon: 'etoile' });
    expect(res.json.content).toBe('Ligne 1\nLigne 2 avec des accents é è ç ✨');
});

test('an old-style task (name only) still works and gets no cover', async () => {
    let res = await call('POST', '/items', { name: 'Tâche à l\'ancienne' });
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ id: expect.any(String), name: 'Tâche à l\'ancienne', completed: false });

    const id = res.json.id;
    res = await call('PUT', `/items/${id}`, { name: 'Tâche à l\'ancienne', completed: true });
    expect(res.status).toBe(200);
    expect(res.json.completed).toBe(true);
    expect(res.json).not.toHaveProperty('cover');
});

test('invalid cover, icon and text are refused with a JSON error', async () => {
    let res = await call('POST', '/items', { name: 'X', cover: 'noir' });
    expect(res.status).toBe(400);
    expect(res.json.error).toBeDefined();

    res = await call('POST', '/items', { name: 'X', icon: 'voiture' });
    expect(res.status).toBe(400);

    res = await call('POST', '/items', { name: 'X', content: 'a'.repeat(20001) });
    expect(res.status).toBe(400);

    res = await call('PUT', '/items/inconnu', { name: 'X', completed: false, cover: 'noir' });
    expect(res.status).toBe(400);
});

test('a text of exactly 20 000 characters is accepted', async () => {
    const res = await call('POST', '/items', { name: 'Gros carnet', content: 'é'.repeat(20000) });
    expect(res.status).toBe(200);

    const read = await call('GET', `/items/${res.json.id}`);
    expect(read.json.content.length).toBe(20000);
});

test('HTML typed by the user is returned as plain text, never interpreted by the API', async () => {
    const html = '<script>alert("x")</script><b>gras</b>';
    const created = await call('POST', '/items', { name: 'Carnet <i>HTML</i>', content: html });
    const read = await call('GET', `/items/${created.json.id}`);

    expect(read.json.content).toBe(html);
    expect(read.json.name).toBe('Carnet <i>HTML</i>');
});

test('unknown notebook: 404', async () => {
    const res = await call('GET', '/items/nexistepas');
    expect(res.status).toBe(404);
});

test('deleting a notebook removes it', async () => {
    const created = await call('POST', '/items', { name: 'À supprimer', cover: 'rose' });
    let res = await call('DELETE', `/items/${created.json.id}`);
    expect(res.status).toBe(200);

    res = await call('GET', `/items/${created.json.id}`);
    expect(res.status).toBe(404);
});

test('/health, /version and /metrics are unchanged', async () => {
    expect((await call('GET', '/health')).json).toEqual({ status: 'ok' });
    expect((await call('GET', '/version')).json.version).toBe(require('../package.json').version);
    const metrics = await call('GET', '/metrics');
    expect(metrics.status).toBe(200);
    expect(metrics.text).toContain('todo_items{state="open"}');
});
