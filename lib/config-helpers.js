/** Unwraps reactive/schematic config values before apply() reads them. */
export function unwrapConfigValue(val) {
  while (typeof val === 'function') {
    val = val();
  }
  if (val && typeof val === 'object' && typeof val.get === 'function') {
    return unwrapConfigValue(val.get());
  }
  return val;
}

export function unwrapConfig(cfg) {
  if (!cfg || typeof cfg !== 'object') return {};
  const out = {};
  for (const [k, v] of Object.entries(cfg)) {
    const unwrapped = unwrapConfigValue(v);
    if (Array.isArray(unwrapped)) {
      out[k] = unwrapped.map(unwrapConfigValue).filter(x => typeof x === 'string');
    } else {
      out[k] = unwrapped;
    }
  }
  return out;
}
