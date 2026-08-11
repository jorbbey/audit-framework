const crypto = require('crypto');

const generateHash = (logRecord) => {
  const serialised = JSON.stringify(logRecord);
  return crypto.createHash('sha256').update(serialised).digest('hex');
};

module.exports = { generateHash };