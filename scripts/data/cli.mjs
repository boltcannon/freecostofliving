export function parseArgs(argv) {
  const flags = {};

  for (const argument of argv) {
    if (!argument.startsWith('--')) continue;
    const [key, value] = argument.slice(2).split('=');
    flags[key] = value ?? true;
  }

  return flags;
}

export function requireFlag(flags, key) {
  const value = flags[key];
  if (!value || value === true) {
    throw new Error(`Missing required flag --${key}=...`);
  }
  return String(value);
}
