import { createServer } from 'node:http';
import { loadEnv } from './load-env.js';
import { ingestPortfolioProject, ingestRequirementsDocument, ingestResumeDocument } from './ingest.js';
import { startIndexWorker } from './queue/index-queue.js';

loadEnv();

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  throw new Error('REDIS_URL is required');
}

const worker = startIndexWorker(redisUrl, async (job) => {
  const ingest =
    job.documentId === 'project-requirements'
      ? ingestRequirementsDocument
      : job.documentId === 'sai-resume'
        ? ingestResumeDocument
        : job.documentId === 'architecture-portfolio'
          ? ingestPortfolioProject
          : null;
  if (!ingest) {
    throw new Error(`Unknown document ${job.documentId}`);
  }
  const count = await ingest();
  console.log(`Indexed ${count} chunks into Pinecone`);
});

worker.on('failed', (_job, error) => {
  console.error(error.message);
});

const port = Number(process.env.PORT ?? 8080);
createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/plain' });
  response.end('ok');
}).listen(port, '0.0.0.0', () => {
  console.log(`Index worker listening on ${port}`);
});
