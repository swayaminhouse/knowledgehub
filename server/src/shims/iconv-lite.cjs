const { Buffer } = require('node:buffer');

class TextDecoderStreamWrapper {
  constructor(encoding) {
    this.encoding = encoding;
    try {
      this.decoder = new TextDecoder(encoding);
    } catch {
      this.decoder = null;
    }
  }

  write(buf) {
    if (!buf || buf.length === 0) return '';
    if (this.decoder) {
      return this.decoder.decode(buf, { stream: true });
    }
    return Buffer.from(buf).toString(this.encoding || 'utf8');
  }

  end() {
    if (this.decoder) {
      return this.decoder.decode();
    }
    return '';
  }
}

class TextEncoderWrapper {
  constructor(encoding) {
    this.encoding = encoding;
  }

  write(str) {
    return Buffer.from(str || '', this.encoding || 'utf8');
  }

  end() {
    return Buffer.alloc(0);
  }
}

function normalizeEncoding(enc) {
  const clean = ('' + (enc || 'utf8')).toLowerCase().replace(/[^0-9a-z]/g, '');
  if (clean === 'utf8') return 'utf-8';
  return clean;
}

const iconv = {
  encodingExists(enc) {
    if (!enc) return false;
    try {
      new TextDecoder(normalizeEncoding(enc));
      return true;
    } catch {
      return Buffer.isEncoding(enc);
    }
  },

  getDecoder(encoding) {
    const norm = normalizeEncoding(encoding);
    try {
      return new TextDecoderStreamWrapper(norm);
    } catch (e) {
      throw new Error(`Encoding not recognized: '${encoding}' (searched as: '${norm}')`);
    }
  },

  getEncoder(encoding) {
    const norm = normalizeEncoding(encoding);
    return new TextEncoderWrapper(norm);
  },

  decode(buf, encoding) {
    if (!buf) return '';
    try {
      return new TextDecoder(normalizeEncoding(encoding)).decode(buf);
    } catch {
      return Buffer.from(buf).toString(encoding || 'utf8');
    }
  },

  encode(str, encoding) {
    return Buffer.from(str || '', encoding || 'utf8');
  }
};

module.exports = iconv;
module.exports.default = iconv;
