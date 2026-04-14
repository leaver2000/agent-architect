import type { AgentNode, AgentEdge, AbstractAgentDef, CanonicalGraph, AgentNodeData } from './types';

export function toCanonicalJson(
  nodes: AgentNode[],
  edges: AgentEdge[],
  name: string,
  description: string,
  abstractTypes: AbstractAgentDef[] = [],
): string {
  const graph: CanonicalGraph = {
    version: '1.0',
    metadata: {
      name,
      description,
      created: new Date().toISOString().split('T')[0],
    },
    abstractTypes,
    nodes: nodes.map((n) => {
      const data = n.data;
      const nodeName =
        data.type === 'agent'
          ? data.config.role
          : data.type === 'tool'
            ? data.config.tool_name
            : data.type === 'cluster'
              ? data.config.clusterName
              : data.type;
      return {
        id: n.id,
        type: data.type,
        name: nodeName,
        position: { x: Math.round(n.position.x), y: Math.round(n.position.y) },
        config: data.config,
        ...(data.type === 'agent' && (data as AgentNodeData).extendsId
          ? { extendsId: (data as AgentNodeData).extendsId }
          : {}),
      };
    }),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      condition: e.data?.condition ?? null,
      label: e.data?.label ?? '',
    })),
  };
  return JSON.stringify(graph, null, 2);
}
