// Métriques au format texte Prometheus, sans dépendance supplémentaire.
const pkg = require('../package.json');

const requestCounts = new Map();

function middleware(req, res, next) {
    res.on('finish', () => {
        // On regroupe par route déclarée pour éviter une explosion de labels.
        const route = req.route ? req.route.path : 'autre';
        const key = JSON.stringify([req.method, route, String(res.statusCode)]);
        requestCounts.set(key, (requestCounts.get(key) || 0) + 1);
    });
    next();
}

function escapeLabel(value) {
    return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

async function render(db) {
    const lines = [];

    lines.push('# HELP todo_app_info Informations sur l\'application.');
    lines.push('# TYPE todo_app_info gauge');
    lines.push(`todo_app_info{version="${escapeLabel(pkg.version)}"} 1`);

    lines.push('# HELP todo_uptime_seconds Durée de fonctionnement du processus.');
    lines.push('# TYPE todo_uptime_seconds gauge');
    lines.push(`todo_uptime_seconds ${Math.round(process.uptime())}`);

    lines.push('# HELP todo_http_requests_total Nombre de requêtes HTTP traitées.');
    lines.push('# TYPE todo_http_requests_total counter');
    for (const [key, count] of requestCounts) {
        const [method, route, status] = JSON.parse(key);
        lines.push(
            `todo_http_requests_total{method="${escapeLabel(method)}",route="${escapeLabel(route)}",status="${status}"} ${count}`,
        );
    }

    try {
        const items = await db.getItems();
        const completed = items.filter(item => item.completed).length;
        lines.push('# HELP todo_items Nombre de tâches par état.');
        lines.push('# TYPE todo_items gauge');
        lines.push(`todo_items{state="open"} ${items.length - completed}`);
        lines.push(`todo_items{state="completed"} ${completed}`);
    } catch (err) {
        // La base est indisponible : on garde les autres métriques.
    }

    return lines.join('\n') + '\n';
}

function handler(db) {
    return async (req, res) => {
        res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
        res.send(await render(db));
    };
}

function reset() {
    requestCounts.clear();
}

module.exports = { middleware, handler, render, reset };
