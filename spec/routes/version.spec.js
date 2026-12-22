const version = require('../../src/routes/version');
const pkg = require('../../package.json');

test('it exposes the application version and the host name', () => {
    const res = { send: jest.fn() };

    version({}, res);

    const body = res.send.mock.calls[0][0];
    expect(body.version).toBe(pkg.version);
    expect(typeof body.hostname).toBe('string');
    expect(body.hostname.length).toBeGreaterThan(0);
    expect(body.environment).toBeDefined();
});
