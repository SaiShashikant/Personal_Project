import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function loadEnv(moduleUrl: string = import.meta.url): void {
  const directory = dirname(fileURLToPath(moduleUrl));
  const candidates = [
    resolve(directory, '../../../../.env'),
    resolve(directory, '../../../.env'),
    resolve(directory, '../../.env'),
  ];
  const file = candidates.find((candidate) => existsSync(candidate));
  if (!file) {
    return;
  }

  for (const line of readFileSync(file, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) {
      continue;
    }
    const separator = trimmed.indexOf('=');
    const key = trimmed.slice(0, separator).trim();
    let value = trimmed.slice(separator + 1).trim();
    if (
      value.length >= 2 &&
      (value[0] === '"' || value[0] === "'") &&
      value.at(-1) === value[0]
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}
