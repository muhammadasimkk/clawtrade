import { Annotation, END, START, StateGraph } from "@langchain/langgraph";
import type { AgentDecisionPayload, TradeIntent } from "@clawtrade/shared-types";
import { agentDecisionPayloadSchema, tradeIntentSchema } from "@clawtrade/validation";
import { getProvider } from "./providers.js";

interface AgentState {
  task: "market-supervisor" | "entry-gate" | "exit-decider" | "incident-reconciler" | "learning-reflector";
  payload: Record<string, unknown>;
  decision?: AgentDecisionPayload;
  humanCheckpointRequired?: boolean;
}

export async function runAgentGraph(state: AgentState) {
  const provider = getProvider();
  const State = Annotation.Root({
    task: Annotation<AgentState["task"]>(),
    payload: Annotation<Record<string, unknown>>(),
    decision: Annotation<AgentDecisionPayload | undefined>(),
    humanCheckpointRequired: Annotation<boolean>()
  });

  const graph = new StateGraph(State) as any;

  graph.addNode("reason", async (current: AgentState) => {
    if (current.task === "entry-gate" || current.task === "exit-decider") {
      tradeIntentSchema.partial().parse(current.payload);
    }

    const decision = await provider.generateJson<AgentDecisionPayload>(
      `Agent=${current.task}\nPayload=${JSON.stringify(current.payload)}\n` +
        "You are bounded to risk-aware reasoning only. Never instruct exchange access. Produce a concise JSON decision."
    );

    return {
      ...current,
      decision: agentDecisionPayloadSchema.parse(decision),
      humanCheckpointRequired: current.task === "incident-reconciler"
    };
  });

  graph.addEdge(START, "reason");
  graph.addEdge("reason", END);

  return graph.compile().invoke({
    task: state.task,
    payload: state.payload,
    decision: undefined,
    humanCheckpointRequired: false
  });
}

export function normalizeTradeIntent(payload: unknown): TradeIntent {
  return tradeIntentSchema.parse(payload);
}
