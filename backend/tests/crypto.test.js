const assert = require('assert');
const { encryptAES, decryptAES, sha3Hash } = require('../encryption/crypto');

const key = '0'.repeat(64);
const plain = 'candidate:1:anonymous:true';

const { iv, ciphertext } = encryptAES(plain, key);
const decrypted = decryptAES(ciphertext, iv, key);

assert.strictEqual(decrypted, plain, 'AES decrypt should match original');
assert.ok(sha3Hash('test').startsWith('0x'), 'SHA-3 hash should be 0x-prefixed');

console.log('crypto.test.js passed');
