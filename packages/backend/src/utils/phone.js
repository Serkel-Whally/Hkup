function normalizeGhanaPhone(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.replace(/[\s()-]/g, '').trim();
  return /^(?:0[2-9]\d{8}|(?:\+?233)[2-9]\d{8})$/.test(normalized)
    ? normalized
    : null;
}

module.exports = { normalizeGhanaPhone };
