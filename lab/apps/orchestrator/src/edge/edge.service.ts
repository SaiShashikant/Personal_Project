import { Inject, Injectable } from '@nestjs/common';
import {
  consumeRateLimit,
  readSemanticCache,
  writeSemanticCache,
  type KeyValueStore,
} from '@sai/shared-types';
import type { RetrievalPassage, TurnTrace } from '@sai/shared-types';
import type { SceneAction, WorkerName } from '../graph/conversation-graph.js';

export const EDGE_STORE = 'EDGE_STORE';

export interface CachedAnswer {
  message: string;
  sceneAction: SceneAction | null;
  worker: Exclude<WorkerName, 'booking'>;
  passages?: RetrievalPassage[];
  reranker?: string | null;
  trace?: TurnTrace;
}

@Injectable()
export class EdgeService {
  constructor(@Inject(EDGE_STORE) private readonly store: KeyValueStore) {}

  allow(ip: string): Promise<{ allowed: boolean; remaining: number }> {
    return consumeRateLimit(this.store, ip);
  }

  readAnswer(query: string): Promise<CachedAnswer | null> {
    return readSemanticCache<CachedAnswer>(this.store, query);
  }

  writeAnswer(query: string, answer: CachedAnswer): Promise<void> {
    return writeSemanticCache(this.store, query, answer);
  }
}
