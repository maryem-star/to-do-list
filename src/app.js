const express = require('express');
const db = require('./persistence');
const metrics = require('./metrics');
const getItems = require('./routes/getItems');
const getItem = require('./routes/getItem');
const addItem = require('./routes/addItem');
const updateItem = require('./routes/updateItem');
const deleteItem = require('./routes/deleteItem');
const health = require('./routes/health');
const version = require('./routes/version');

const app = express();

app.disable('x-powered-by');
app.use(express.json());
app.use(metrics.middleware);
app.use(express.static(__dirname + '/static'));

app.get('/health', health);
app.get('/version', version);
app.get('/metrics', metrics.handler(db));

app.get('/items', getItems);
app.get('/items/:id', getItem);
app.post('/items', addItem);
app.put('/items/:id', updateItem);
app.delete('/items/:id', deleteItem);

// Gestion d'erreurs : réponse JSON propre au lieu d'une page d'erreur HTML.
app.use((err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) {
        console.error(err);
        return res.status(status).send({ error: 'Erreur interne du serveur.' });
    }
    res.status(status).send({ error: 'Requête invalide.' });
});

module.exports = app;
