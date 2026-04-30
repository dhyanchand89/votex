const crypto = require('crypto');
const { keccak256 } = require('js-sha3');

// AES-256-CBC encryption
function encryptAES(plainText, keyHex) {
  // keyHex: 64 hex chars => 32 bytes
  const key = Buffer.from(keyHex, 'hex');
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(plainText, 'utf8', 'base64');
  encrypted += cipher.final('base64');
  // return iv + ciphertext (base64) as object
  return {
    iv: iv.toString('hex'),
    ciphertext: encrypted
  };
}

function decryptAES(ciphertextBase64, ivHex, keyHex) {
  const key = Buffer.from(keyHex, 'hex');
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  let decrypted = decipher.update(ciphertextBase64, 'base64', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

function sha3Hash(input) {
  // returns 0x-prefixed keccak256 hex
  const hash = keccak256(input);
  return '0x' + hash;
}

module.exports = { encryptAES, decryptAES, sha3Hash };
