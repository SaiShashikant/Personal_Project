import type { BaseCheckpointSaver } from '@langchain/langgraph-checkpoint';
import type { ConversationResponder, ConversationRetriever } from './conversation-graph.js';

export const GRAPH_CHECKPOINTER = 'GRAPH_CHECKPOINTER';
export const GRAPH_RESPONDER = 'GRAPH_RESPONDER';
export const GRAPH_BOOKER = 'GRAPH_BOOKER';
export const GRAPH_RETRIEVER = 'GRAPH_RETRIEVER';

export type GraphRetriever = ConversationRetriever | null;

export type GraphCheckpointer = BaseCheckpointSaver | null;
export type GraphResponder = ConversationResponder | null;
