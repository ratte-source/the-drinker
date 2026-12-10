const fs = require('node:fs');
const path = require('node:path');

/**
 * Stores the user's TheCocktailDB API key in the app's user-data folder.
 * `crypto` is Electron's safeStorage (OS-level encryption: DPAPI on Windows, Keychain on macOS,
 * libsecret on Linux). When the OS offers no encryption, the key is stored as plain text and
 * `encrypted` reports false so the UI can say so.
 */
function createKeyStore({ file, crypto }) {
  let key = null;
  let loaded = false;

  function canEncrypt() {
    try {
      return crypto.isEncryptionAvailable();
    } catch {
      return false;
    }
  }

  function read() {
    if (loaded) return key;
    loaded = true;
    try {
      const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (saved.encrypted && canEncrypt())
        key = crypto.decryptString(Buffer.from(saved.value, 'base64'));
      else if (!saved.encrypted && typeof saved.value === 'string') key = saved.value;
    } catch {
      key = null;
    }
    return key;
  }

  function write(value) {
    const encrypted = canEncrypt();
    const stored = encrypted ? crypto.encryptString(value).toString('base64') : value;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify({ encrypted, value: stored }), { mode: 0o600 });
    fs.renameSync(tmp, file);
    key = value;
    loaded = true;
  }

  function clear() {
    fs.rmSync(file, { force: true });
    key = null;
    loaded = true;
  }

  return {
    get: read,
    set: write,
    clear,
    status: () => ({ hasKey: Boolean(read()), encrypted: canEncrypt() }),
  };
}

module.exports = { createKeyStore };
