const metrics = require('../src/metrics');
const EventEmitter = require('events');

beforeEach(() => metrics.reset());

test('it renders Prometheus metrics with item counts', async () => {
    const db = {
        getItems: jest.fn().mockResolvedValue([
            { id: '1', completed: true },
            { id: '2', completed: false },
            { id: '3', completed: false },
        ]),
    };

    const text = await metrics.render(db);

    expect(text).toContain('todo_app_info{version="');
    expect(text).toContain('todo_uptime_seconds ');
    expect(text).toContain('todo_items{state="open"} 2');
    expect(text).toContain('todo_items{state="completed"} 1');
});

test('it keeps serving metrics when the database fails', async () => {
    const db = { getItems: jest.fn().mockRejectedValue(new Error('down')) };

    const text = await metrics.render(db);

    expect(text).toContain('todo_uptime_seconds ');
    expect(text).not.toContain('todo_items');
});

test('it counts requests by method, route and status', async () => {
    const res = new EventEmitter();
    res.statusCode = 200;
    const req = { method: 'GET', route: { path: '/items' } };
    const next = jest.fn();

    metrics.middleware(req, res, next);
    res.emit('finish');

    expect(next).toHaveBeenCalled();
    const text = await metrics.render({ getItems: async () => [] });
    expect(text).toContain(
        'todo_http_requests_total{method="GET",route="/items",status="200"} 1',
    );
});
