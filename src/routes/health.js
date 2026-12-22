const db = require('../persistence');

// Sonde de santé : vérifie que le serveur répond ET que la base est joignable.
module.exports = async (req, res) => {
    try {
        await db.getItem('__health_check__');
        res.send({ status: 'ok' });
    } catch (err) {
        res.status(503).send({ status: 'error' });
    }
};
