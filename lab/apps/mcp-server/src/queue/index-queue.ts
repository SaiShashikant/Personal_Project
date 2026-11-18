import { Queue, Worker } from 'bullmq';
import { Redis } from 'ioredis';

export const INDEX_QUEUE = 'document-index';

export interface IndexJob {
  documentId: string;
}

export interface IndexQueue {
  enqueue(job: IndexJob): Promise<void>;
}

export function memoryIndexQueue(handler: (job: IndexJob) => Promise<void>): IndexQueue {
  return {
    async enqueue(job) {
      await handler(job);
    },
  };
}

export function bullIndexQueue(redisUrl: string): IndexQueue {
  const queue = new Queue<IndexJob>(INDEX_QUEUE, { connection: redisClient(redisUrl) });
  return {
    async enqueue(job) {
      await queue.add('index', job, { removeOnComplete: 100 });
    },
  };
}

export function startIndexWorker(redisUrl: string, handler: (job: IndexJob) => Promise<void>): Worker<IndexJob> {
  return new Worker<IndexJob>(
    INDEX_QUEUE,
    async (job) => {
      await handler(job.data);
    },
    { connection: redisClient(redisUrl) },
  );
}

function redisClient(redisUrl: string): Redis {
  return new Redis(redisUrl, { maxRetriesPerRequest: null, enableReadyCheck: false });
}
