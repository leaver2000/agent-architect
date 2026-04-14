import type { Node, Edge } from '@xyflow/svelte';

// ─── Agent node config ───────────────────────────────────────────
export type AgentConfig = {
  role: string;
  soul: string;
  instructions: string;
  model: string;
  tools: string[];
  temperature: number;
  max_tokens: number;
};

export type ToolConfig = {
  tool_name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type DecisionConfig = {
  condition: string;
};

export type IOConfig = {
  description: string;
};

// ─── Abstract Agent Type (user-defined template) ─────────────────
export type AbstractAgentDef = {
  id: string;
  name: string;
  description: string;
  partialConfig: Partial<AgentConfig>;
  createdAt: string;
};

// ─── Cluster types ───────────────────────────────────────────────
export type ClusterVariant = 'enterprise' | 'integration' | 'monitoring' | 'custom';

export type ClusterTier = {
  id: string;
  roleLabel: string;
  count: number;
  extendsId: string | null;
  configOverrides: Partial<AgentConfig>;
};

export type ClusterConfig = {
  clusterName: string;
  variant: ClusterVariant;
  description: string;
  tiers: ClusterTier[];
};

// ─── Node data discriminated union ──────────────────────────────
export type AgentNodeData    = { type: 'agent';    config: AgentConfig; extendsId?: string | null };
export type ToolNodeData     = { type: 'tool';     config: ToolConfig };
export type DecisionNodeData = { type: 'decision'; config: DecisionConfig };
export type StartNodeData    = { type: 'start';    config: IOConfig };
export type EndNodeData      = { type: 'end';      config: IOConfig };
export type ClusterNodeData  = { type: 'cluster';  config: ClusterConfig };

export type NodeData =
  | AgentNodeData
  | ToolNodeData
  | DecisionNodeData
  | StartNodeData
  | EndNodeData
  | ClusterNodeData;

// ─── SvelteFlow extended types ───────────────────────────────────
export type AgentNode = Node<NodeData>;
export type AgentEdge = Edge<{ condition?: string | null; label?: string }>;

// ─── Canonical JSON export format ───────────────────────────────
export type CanonicalNode = {
  id: string;
  type: NodeData['type'];
  name: string;
  position: { x: number; y: number };
  config: AgentConfig | ToolConfig | DecisionConfig | IOConfig | ClusterConfig;
  extendsId?: string | null;
};

export type CanonicalEdge = {
  id: string;
  source: string;
  target: string;
  condition: string | null;
  label: string;
};

export type CanonicalGraph = {
  version: '1.0';
  metadata: {
    name: string;
    description: string;
    created: string;
  };
  abstractTypes: AbstractAgentDef[];
  nodes: CanonicalNode[];
  edges: CanonicalEdge[];
};

// ─── Default configs ─────────────────────────────────────────────
export function defaultConfig(type: NodeData['type']): NodeData {
  switch (type) {
    case 'agent':
      return {
        type: 'agent',
        config: {
          role: 'New Agent',
          soul: '',
          instructions: '',
          model: 'claude-opus-4-6',
          tools: [],
          temperature: 0.7,
          max_tokens: 4096,
        },
        extendsId: null,
      };
    case 'tool':
      return {
        type: 'tool',
        config: {
          tool_name: 'new_tool',
          description: 'A tool that does something.',
          parameters: {},
        },
      };
    case 'decision':
      return { type: 'decision', config: { condition: 'true' } };
    case 'start':
      return { type: 'start', config: { description: 'Workflow entry' } };
    case 'end':
      return { type: 'end', config: { description: 'Workflow exit' } };
    case 'cluster':
      return {
        type: 'cluster',
        config: {
          clusterName: 'New Cluster',
          variant: 'custom',
          description: '',
          tiers: [
            {
              id: 'tier_0',
              roleLabel: 'Manager',
              count: 1,
              extendsId: null,
              configOverrides: { role: 'Manager', model: 'claude-opus-4-6' },
            },
            {
              id: 'tier_1',
              roleLabel: 'Supervisor',
              count: 3,
              extendsId: null,
              configOverrides: { role: 'Supervisor', model: 'claude-sonnet-4-6' },
            },
            {
              id: 'tier_2',
              roleLabel: 'Worker',
              count: 9,
              extendsId: null,
              configOverrides: { role: 'Worker', model: 'claude-haiku-4-5-20251001' },
            },
          ],
        },
      };
  }
}

// ─── Resolve effective config (merge abstract → overrides) ────────
export function resolveEffectiveConfig(
  overrides: Partial<AgentConfig>,
  extendsId: string | null,
  registry: AbstractAgentDef[],
): AgentConfig {
  const base: AgentConfig = {
    role: '',
    soul: '',
    instructions: '',
    model: 'claude-opus-4-6',
    tools: [],
    temperature: 0.7,
    max_tokens: 4096,
  };
  const abstractDef = extendsId ? registry.find((a) => a.id === extendsId) : null;
  return {
    ...base,
    ...(abstractDef?.partialConfig ?? {}),
    ...overrides,
    tools: [
      ...new Set([
        ...base.tools,
        ...(abstractDef?.partialConfig.tools ?? []),
        ...(overrides.tools ?? []),
      ]),
    ],
  };
}
