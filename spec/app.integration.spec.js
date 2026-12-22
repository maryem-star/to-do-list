const os = require('os');
const path = require('path');
const fs = require('fs');

// Base de données dédiée à ce fichier, pour ne pas gêner les autres tests.
const dbFile = path.join(os.tmpdir(), `todo-integration-${process.pid}.db`);
process.env.SQLITE_DB_LOCATION = dbFile;

jest.mock('uuid', () => ({ v4: () => require('crypto').randomUUID() }));

const app = require('../src/app');
const db = require('../src/persistence');

let server;
let base;

async function call(method, url, body, rawBody) {
    const options = { method, headers: {} };
    if (body !== undefined || rawBody !== undefined) {
        options.headers['Content-Type'] = 'application/json';
        options.body = rawBody !== undefined ? rawBody : JSON.stringify(body);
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

test('GET /health answers ok', async () => {
    const res = await call('GET', '/health');
    expect(res.status).toBe(200);
    expect(res.json).toEqual({ status: 'ok' });
});

test('GET /version exposes the version', async () => {
    const res = await call('GET', '/version');
    expect(res.status).toBe(200);
    expect(res.json.version).toBe(require('../package.json').version);
});

test('the front-end page is still served', async () => {
    const res = await call('GET', '/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('<title>Todo App</title>');
});

test('full CRUD cycle keeps working', async () => {
    let res = await call('GET', '/items');
    expect(res.status).toBe(200);
    expect(res.json).toEqual([]);

    res = await call('POST', '/items', { name: 'Ma tâche' });
    expect(res.status).toBe(200);
    expect(res.json.name).toBe('Ma tâche');
    expect(res.json.completed).toBe(false);
    const id = res.json.id;

    res = await call('GET', '/items');
    expect(res.json).toHaveLength(1);

    res = await call('PUT', `/items/${id}`, { name: 'Ma tâche', completed: true });
    expect(res.status).toBe(200);
    expect(res.json.completed).toBe(true);

    res = await call('DELETE', `/items/${id}`);
    expect(res.status).toBe(200);

    res = await call('GET', '/items');
    expect(res.json).toEqual([]);
});

test('invalid input is rejected with a JSON error', async () => {
    let res = await call('POST', '/items', { name: '   ' });
    expect(res.status).toBe(400);
    expect(res.json.error).toBeDefined();

    res = await call('POST', '/items', undefined, '{not json');
    expect(res.status).toBe(400);
    expect(res.json.error).toBeDefined();

    res = await call('PUT', '/items/inconnu', { name: 'X', completed: true });
    expect(res.status).toBe(404);
});

test('GET /metrics exposes Prometheus metrics', async () => {
    await call('POST', '/items', { name: 'Pour les métriques' });
    const res = await call('GET', '/metrics');
    expect(res.status).toBe(200);
    expect(res.text).toContain('todo_items{state="open"}');
    expect(res.text).toContain('todo_http_requests_total{method="POST",route="/items",status="200"}');
});
