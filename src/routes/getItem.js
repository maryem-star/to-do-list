const db = require('../persistence');

// Renvoie un carnet complet, avec son texte.
module.exports = async (req, res) => {
    const item = await db.getItem(req.params.id);

    if (!item) {
        return res.status(404).send({ error: 'Carnet introuvable.' });
    }
    res.send(item);
};
