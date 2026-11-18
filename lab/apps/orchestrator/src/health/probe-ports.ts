import { queryPostgres, type ProbeEnv, type ProbePorts } from './dependency-probes.js';

export const PROBE_PORTS = 'PROBE_PORTS';

export type { ProbePorts };

export function createProbePorts(env: ProbeEnv = process.env): ProbePorts {
  return {
    env,
    fetch: globalThis.fetch.bind(globalThis),
    query: queryPostgres,
  };
}
