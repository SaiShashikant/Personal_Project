import { Inject, Injectable } from '@nestjs/common';
import { HealthIndicatorService } from '@nestjs/terminus';
import {
  checkGemini,
  checkLangfuse,
  checkPinecone,
  checkSupabase,
  checkUpstash,
} from './dependency-probes.js';
import { PROBE_PORTS, type ProbePorts } from './probe-ports.js';

const CHECK_TIMEOUT_MS = 12_000;

@Injectable()
export class DependencyHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    @Inject(PROBE_PORTS) private readonly ports: ProbePorts,
  ) {}

  supabase() {
    return this.healthIndicatorService
      .check('supabase')
      .attempt(() => checkSupabase(this.ports))
      .withTimeout(CHECK_TIMEOUT_MS);
  }

  gemini() {
    return this.healthIndicatorService
      .check('gemini')
      .attempt(() => checkGemini(this.ports))
      .withTimeout(CHECK_TIMEOUT_MS);
  }

  upstash() {
    return this.healthIndicatorService
      .check('upstash')
      .attempt(() => checkUpstash(this.ports))
      .withTimeout(CHECK_TIMEOUT_MS);
  }

  pinecone() {
    return this.healthIndicatorService
      .check('pinecone')
      .attempt(() => checkPinecone(this.ports))
      .withTimeout(CHECK_TIMEOUT_MS);
  }

  langfuse() {
    return this.healthIndicatorService
      .check('langfuse')
      .attempt(() => checkLangfuse(this.ports))
      .withTimeout(CHECK_TIMEOUT_MS);
  }
}
