const db = require('../persistence');
const {v4 : uuid} = require('uuid');
const { MAX_NAME_LENGTH, validateNotebookFields } = require('../validation');

module.exports = async (req, res) => {
    const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';

    if (!name) {
        return res.status(400).send({ error: 'Le nom de la tâche est obligatoire.' });
    }
    if (name.length > MAX_NAME_LENGTH) {
        return res
            .status(400)
            .send({ error: `Le nom ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.` });
    }

    const extra = validateNotebookFields(req.body);
    if (extra.error) {
        return res.status(400).send({ error: extra.error });
    }

    // Les champs facultatifs absents ne sont pas ajoutés : un appel « ancien style »
    // ({ name }) crée exactement la même tâche qu'avant.
    const item = {
        id: uuid(),
        name,
        completed: false,
        ...extra.value,
    };

    await db.storeItem(item);
    res.send(item);
};
