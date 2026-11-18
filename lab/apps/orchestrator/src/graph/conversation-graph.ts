import { AIMessage, type BaseMessage } from '@langchain/core/messages';
import {
  Annotation,
  END,
  START,
  StateGraph,
  getWriter,
  interrupt,
  isGraphInterrupt,
  messagesStateReducer,
  type Command,
} from '@langchain/langgraph';
import type { BaseCheckpointSaver } from '@langchain/langgraph-checkpoint';
import type { AgentNodeBadge, CopilotStateStreamEvent, RetrievalPassage } from '@sai/shared-types';

export const ConversationState = Annotation.Root({
  messages: Annotation<BaseMessage[]>({
    reducer: messagesStateReducer,
    default: () => [],
  }),
  sceneAction: Annotation<SceneAction | null>({
    reducer: (_current, update) => update,
    default: () => null,
  }),
  badge: Annotation<AgentNodeBadge>({
    reducer: (_current, update) => update,
    default: () => 'idle',
  }),
});

export interface RetrievedContext {
  reranker: string;
  passages: RetrievalPassage[];
}

export type ConversationResponder = (
  messages: BaseMessage[],
  context?: RetrievedContext | null,
) => Promise<string>;
export type ConversationRetriever = (query: string) => Promise<RetrievedContext>;
export type WorkerName = 'rag' | 'scene' | 'booking';

export interface SceneAction {
  targetNodeId: string;
  action: 'focus';
}

export interface BookingInterrupt {
  tool: 'book_intro_call';
  summary: string;
}

export interface ThreadSnapshot {
  messages: BaseMessage[];
  sceneAction: SceneAction | null;
  badge: AgentNodeBadge;
  interrupted: boolean;
  interrupt: BookingInterrupt | null;
}

type GraphStateReader = {
  getState: (config: { configurable: { thread_id: string } }) => Promise<{
    values: { messages?: BaseMessage[]; sceneAction?: SceneAction | null; badge?: AgentNodeBadge };
    tasks?: { interrupts?: { value?: BookingInterrupt }[] }[];
  }>;
};

export function messageText(message: { content: unknown }): string {
  const { content } = message;
  if (typeof content === 'string') {
    return content;
  }
  if (!Array.isArray(content)) {
    return '';
  }
  return content
    .map((part) => {
      if (typeof part === 'string') {
        return part;
      }
      if (typeof part === 'object' && part !== null && 'text' in part && typeof part.text === 'string') {
        return part.text;
      }
      return '';
    })
    .join('');
}

export function routeByText(text: string): WorkerName {
  const normalized = text.toLowerCase();
  if (/\bbook\b|\bintro call\b|\bschedule\b/.test(normalized)) {
    return 'booking';
  }
  if (/\b(what|how|why|explain|describe|tell|detail|details)\b/.test(normalized)) {
    return 'rag';
  }
  if (/\bkovaad\b|\bseg[- ]pace\b|\bscene\b|\b3d\b|\bshow the\b/.test(normalized)) {
    return 'scene';
  }
  return 'rag';
}

export function buildConversationGraph(options: {
  checkpointer: BaseCheckpointSaver;
  respond: ConversationResponder;
  retrieve?: ConversationRetriever;
  bookIntroCall?: (summary: string) => Promise<void> | void;
}) {
  const bookIntroCall = options.bookIntroCall ?? (() => undefined);
  const supervisor = async () => {
    emitBadge({ badge: 'routing' });
    return { badge: 'routing' as const };
  };
  const rag = async (state: typeof ConversationState.State) => {
    emitBadge({ badge: 'retrieving' });
    const query = lastHumanText(state.messages);
    let retrieved: RetrievedContext | null = null;
    if (options.retrieve) {
      try {
        retrieved = await options.retrieve(query);
      } catch {
        retrieved = { reranker: 'unavailable', passages: [] };
      }
    }
    emitBadge({
      badge: 'reranking',
      ...(retrieved ? { passages: retrieved.passages, reranker: retrieved.reranker } : {}),
    });
    const message = await options.respond(state.messages, retrieved);
    const sceneAction = { targetNodeId: sceneTarget(query), action: 'focus' as const };
    emitBadge({ badge: 'synthesizing', message, sceneAction });
    emitBadge({ badge: 'completed', message, sceneAction });
    return {
      messages: [new AIMessage(message)],
      sceneAction,
      badge: 'completed' as const,
    };
  };
  const scene = async (state: typeof ConversationState.State) => {
    const targetNodeId = sceneTarget(lastHumanText(state.messages));
    const sceneAction = { targetNodeId, action: 'focus' as const };
    const label = targetNodeId === 'kovaad' ? 'Ko-VaaD architecture (kovaad.ai)' : targetNodeId === 'seg-pace' ? 'SEG-PACE architecture' : 'Systems Lab control room architecture';
    const message = `Focusing the ${label}.`;
    emitBadge({ badge: 'synthesizing', message, sceneAction });
    emitBadge({ badge: 'completed', message, sceneAction });
    return {
      messages: [new AIMessage(message)],
      sceneAction,
      badge: 'completed' as const,
    };
  };
  const booking = async (state: typeof ConversationState.State) => {
    const summary = lastHumanText(state.messages);
    let approved: boolean;
    try {
      approved = interrupt<BookingInterrupt, boolean>({
        tool: 'book_intro_call',
        summary,
      });
    } catch (error) {
      if (!isGraphInterrupt(error)) {
        throw error;
      }
      emitBadge({ badge: 'interrupted', message: summary });
      throw error;
    }
    const message = approved === true ? 'Intro call booked.' : 'Intro call was not booked.';
    if (approved === true) {
      await bookIntroCall(summary);
    }
    emitBadge({ badge: 'completed', message });
    return {
      messages: [new AIMessage(message)],
      badge: 'completed' as const,
    };
  };

  return new StateGraph(ConversationState)
    .addNode('supervisor', supervisor)
    .addNode('rag', rag)
    .addNode('scene', scene)
    .addNode('booking', booking)
    .addEdge(START, 'supervisor')
    .addConditionalEdges('supervisor', (state) => routeByText(lastHumanText(state.messages)))
    .addEdge('rag', END)
    .addEdge('scene', END)
    .addEdge('booking', END)
    .compile({ checkpointer: options.checkpointer });
}

export async function readSnapshot(graph: GraphStateReader, threadId: string): Promise<ThreadSnapshot> {
  const snapshot = await graph.getState({ configurable: { thread_id: threadId } });
  const interrupts = (snapshot.tasks ?? []).flatMap((task) => task.interrupts ?? []);
  const interrupt = interrupts[0]?.value ?? null;
  return {
    messages: snapshot.values.messages ?? [],
    sceneAction: snapshot.values.sceneAction ?? null,
    badge: snapshot.values.badge ?? 'idle',
    interrupted: interrupts.length > 0,
    interrupt,
  };
}

export async function readThread(graph: GraphStateReader, threadId: string): Promise<BaseMessage[]> {
  return (await readSnapshot(graph, threadId)).messages;
}

type ConversationGraph = ReturnType<typeof buildConversationGraph>;
type StreamInput = { messages: BaseMessage[] } | Command;

export async function collectBadgeStream(
  graph: ConversationGraph,
  threadId: string,
  input: StreamInput,
): Promise<CopilotStateStreamEvent[]> {
  const events: CopilotStateStreamEvent[] = [];
  for await (const event of iterateBadgeStream(graph, threadId, input)) {
    events.push(event);
  }
  return events;
}

export async function* iterateBadgeStream(
  graph: ConversationGraph,
  threadId: string,
  input: StreamInput,
): AsyncGenerator<CopilotStateStreamEvent> {
  const stream = await openCustomStream(graph, threadId, input);
  try {
    for await (const chunk of stream) {
      const event = toBadgeEvent(threadId, chunk);
      if (event) {
        yield event;
      }
    }
  } catch (error) {
    if (!isGraphInterrupt(error)) {
      throw error;
    }
  }
}

function openCustomStream(graph: ConversationGraph, threadId: string, input: StreamInput) {
  return graph.stream(input as never, {
    configurable: { thread_id: threadId },
    streamMode: 'custom',
  });
}

function emitBadge(chunk: {
  badge: AgentNodeBadge;
  message?: string;
  sceneAction?: SceneAction;
  passages?: RetrievalPassage[];
  reranker?: string;
}): void {
  getWriter()?.(chunk);
}

function toBadgeEvent(threadId: string, chunk: unknown): CopilotStateStreamEvent | null {
  if (typeof chunk !== 'object' || chunk === null || !('badge' in chunk)) {
    return null;
  }
  const badge = chunk.badge;
  if (!isBadge(badge)) {
    return null;
  }
  const message = 'message' in chunk && typeof chunk.message === 'string' ? chunk.message : undefined;
  const sceneAction = 'sceneAction' in chunk ? sceneActionFrom(chunk.sceneAction) : undefined;
  const passages = 'passages' in chunk ? passagesFrom(chunk.passages) : undefined;
  const reranker = 'reranker' in chunk && typeof chunk.reranker === 'string' ? chunk.reranker : undefined;
  return {
    threadId,
    badge,
    message,
    sceneAction,
    passages,
    reranker,
    timestamp: new Date().toISOString(),
  };
}

function passagesFrom(value: unknown): RetrievalPassage[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const passages = value.flatMap((item) => {
    if (typeof item !== 'object' || item === null) {
      return [];
    }
    const record = item as { citation?: unknown; text?: unknown; score?: unknown };
    if (typeof record.citation !== 'string' || typeof record.text !== 'string' || typeof record.score !== 'number') {
      return [];
    }
    return [{ citation: record.citation, text: record.text, score: record.score }];
  });
  return passages;
}

function isBadge(value: unknown): value is AgentNodeBadge {
  return (
    value === 'idle' ||
    value === 'routing' ||
    value === 'retrieving' ||
    value === 'reranking' ||
    value === 'synthesizing' ||
    value === 'interrupted' ||
    value === 'completed'
  );
}

function sceneActionFrom(value: unknown): SceneAction | undefined {
  if (typeof value !== 'object' || value === null || !('targetNodeId' in value) || !('action' in value)) {
    return undefined;
  }
  if (typeof value.targetNodeId !== 'string' || value.action !== 'focus') {
    return undefined;
  }
  return { targetNodeId: value.targetNodeId, action: 'focus' };
}

function lastHumanText(messages: BaseMessage[]): string {
  const human = [...messages].reverse().find((message) => message.getType() === 'human');
  return human ? messageText(human) : '';
}

function sceneTarget(text: string): string {
  const normalized = text.toLowerCase();
  if (normalized.includes('kovaad')) {
    return 'kovaad';
  }
  if (/seg[- ]pace/.test(normalized)) {
    return 'seg-pace';
  }
  return 'architecture';
}
