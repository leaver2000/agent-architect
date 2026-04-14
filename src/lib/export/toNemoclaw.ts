import type { AgentNode, AgentEdge, AgentConfig, ToolConfig, AbstractAgentDef, ClusterConfig } from './types';
import { expandClusters } from './expandClusters';

export function toNemoclawJson(
  nodes: AgentNode[],
  edges: AgentEdge[],
  name: string,
  abstractTypes: AbstractAgentDef[] = [],
): string {
  // Build the teams array from cluster nodes before expanding
  const clusterNodes = nodes.filter((n) => n.data.type === 'cluster');
  const teams = clusterNodes.map((cn) => {
    const cfg = cn.data.config as ClusterConfig;
    return {
      id: cn.id,
      name: cfg.clusterName,
      variant: cfg.variant,
      description: cfg.description,
      tiers: cfg.tiers.map((t, i) => ({
        index: i,
        role: t.roleLabel,
        count: t.count,
        agent_prefix: `${cn.id}_t${i}`,
        extends: t.extendsId,
      })),
    };
  });

  // Expand for the flat agents list
  const { nodes: expanded, edges: expandedEdges } = expandClusters(nodes, edges, abstractTypes);

  const agentNodes = expanded.filter((n) => n.data.type === 'agent');
  const toolNodes  = expanded.filter((n) => n.data.type === 'tool');
  const startNode  = expanded.find((n) => n.data.type === 'start');
  const endNode    = expanded.find((n) => n.data.type === 'end');

  let entryAgent = agentNodes[0]?.id ?? null;
  if (startNode) {
    const e = expandedEdges.find((e) => e.source === startNode.id);
    if (e) entryAgent = e.target;
  }

  const doc = {
    schema_version: '1.0',
    framework: 'nemoclaw',
    name,
    created: new Date().toISOString(),
    entry_agent: entryAgent,
    ...(teams.length > 0 ? { teams } : {}),
    ...(abstractTypes.length > 0
      ? {
          abstract_types: abstractTypes.map((a) => ({
            id: a.id,
            name: a.name,
            description: a.description,
            partial_config: a.partialConfig,
          })),
        }
      : {}),
    agents: agentNodes.map((n) => {
      const cfg = n.data.config as AgentConfig;
      return {
        id: n.id,
        type: 'llm_agent',
        config: {
          model: cfg.model,
          system_prompt: cfg.instructions,
          temperature: cfg.temperature,
          max_tokens: cfg.max_tokens,
          tools: cfg.tools,
          role: cfg.role,
        },
      };
    }),
    tools: toolNodes.map((n) => {
      const cfg = n.data.config as ToolConfig;
      return { id: n.id, name: cfg.tool_name, description: cfg.description };
    }),
    flow: {
      entry: entryAgent,
      exit: endNode?.id ?? null,
      edges: expandedEdges
        .filter((e) => e.source !== startNode?.id && e.target !== endNode?.id)
        .map((e) => ({
          from: e.source,
          to: e.target,
          condition: e.data?.condition ?? null,
          label: e.data?.label ?? null,
        })),
    },
    guardrails: { enabled: true, nemo_guardrails: true },
    observability: { opentelemetry: true, prometheus_metrics: true },
  };

  return JSON.stringify(doc, null, 2);
}
