module.exports = {
    testEnvironment: 'node',
    setupFiles: ['<rootDir>/spec/helpers/setup-env.js'],
    collectCoverageFrom: ['src/**/*.js', '!src/static/**'],
    coverageDirectory: 'coverage',
};
