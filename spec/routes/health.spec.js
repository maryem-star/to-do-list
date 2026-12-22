const db = require('../../src/persistence');
const health = require('../../src/routes/health');

jest.mock('../../src/persistence', () => ({
    getItem: jest.fn(),
}));

function makeRes() {
    return { send: jest.fn(), status: jest.fn().mockReturnThis() };
}

test('it reports ok when the database answers', async () => {
    db.getItem.mockResolvedValue(undefined);
    const res = makeRes();

    await health({}, res);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.send).toHaveBeenCalledWith({ status: 'ok' });
});

test('it reports 503 when the database is unreachable', async () => {
    db.getItem.mockRejectedValue(new Error('db down'));
    const res = makeRes();

    await health({}, res);

    expect(res.status).toHaveBeenCalledWith(503);
    expect(res.send).toHaveBeenCalledWith({ status: 'error' });
});
