// CommonJS wrapper for lunar library
const lunar = require('./lunar-dist/index.js');

module.exports = {
  Solar: lunar.Solar,
  Lunar: lunar.Lunar
};
