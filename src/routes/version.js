const os = require('os');
const pkg = require('../../package.json');

// Permet de voir quelle version tourne et sur quel serveur après un déploiement.
module.exports = (req, res) => {
    res.send({
        name: pkg.name,
        version: pkg.version,
        commit: process.env.APP_COMMIT || null,
        environment: process.env.APP_ENV || 'development',
        hostname: os.hostname(),
        node: process.version,
        uptimeSeconds: Math.round(process.uptime()),
    });
};
