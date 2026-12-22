const db = require('../persistence');
const { MAX_NAME_LENGTH, validateNotebookFields } = require('../validation');

module.exports = async (req, res) => {
    const name = req.body?.name;

    if (typeof name !== 'string' || !name.trim()) {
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

    await db.updateItem(req.params.id, {
        name: req.body.name,
        completed: req.body.completed,
        ...extra.value,
    });
    const item = await db.getItem(req.params.id);

    if (!item) {
        return res.status(404).send({ error: 'Tâche introuvable.' });
    }
    res.send(item);
};
