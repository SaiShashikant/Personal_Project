import { Module } from '@nestjs/common';
import { createEdgeStore } from '@sai/shared-types';
import { EDGE_STORE, EdgeService } from '../edge/edge.service.js';
import { ConversationService } from './conversation.service.js';
import { GraphController } from './graph.controller.js';
import { GRAPH_BOOKER, GRAPH_CHECKPOINTER, GRAPH_RESPONDER, GRAPH_RETRIEVER } from './graph.tokens.js';
import { retrieveFromMcp } from './retrieve-from-mcp.js';

export { GRAPH_BOOKER, GRAPH_CHECKPOINTER, GRAPH_RESPONDER, GRAPH_RETRIEVER } from './graph.tokens.js';

@Module({
  controllers: [GraphController],
  providers: [
    ConversationService,
    EdgeService,
    { provide: EDGE_STORE, useFactory: () => createEdgeStore(process.env) },
    { provide: GRAPH_CHECKPOINTER, useValue: null },
    { provide: GRAPH_RESPONDER, useValue: null },
    { provide: GRAPH_BOOKER, useValue: null },
    { provide: GRAPH_RETRIEVER, useFactory: () => (process.env.VITEST ? null : retrieveFromMcp) },
  ],
})
export class GraphModule {}
