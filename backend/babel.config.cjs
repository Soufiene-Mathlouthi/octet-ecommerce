// Utilisé uniquement par Jest pour transformer les imports ES modules (nécessaire pour jest.mock).
module.exports = { presets: [['@babel/preset-env', { targets: { node: 'current' } }]] };
