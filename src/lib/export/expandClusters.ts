import type { AgentNode, AgentEdge, AbstractAgentDef, ClusterConfig, ClusterTier } from './types';
import { resolveEffectiveConfig } from './types';

type Expanded = { nodes: AgentNode[]; edges: AgentEdge[] };

/**
 * Replaces cluster nodes with their constituent agent nodes and
 * rewires all external edges. Used by LangGraph/CrewAI/NemoClaw exporters.
 * Canonical JSON does NOT call this — it preserves clusters as-is.
 */
export function expandClusters(
  nodes: AgentNode[],
  edges: AgentEdge[],
  abstractTypes: AbstractAgentDef[],
): Expanded {
  const resultNodes: AgentNode[] = [];
  const resultEdges: AgentEdge[] = [...edges];
  // Map clusterId → { firstAgentIds, lastAgentIds } for edge rewiring
  const clusterBoundary = new Map<string, { first: string[]; last: string[] }>();

  for (const node of nodes) {
    if (node.data.type !== 'cluster') {
      resultNodes.push(node);
      continue;
    }

    const cfg = node.data.config as ClusterConfig;
    const tierAgentIds: string[][] = []; // [tierIndex][agentIndex] = id

    // Generate synthetic agent nodes for each tier × count
    for (let ti = 0; ti < cfg.tiers.length; ti++) {
      const tier: ClusterTier = cfg.tiers[ti];
      const agentIds: string[] = [];
      for (let ai = 0; ai < Math.max(1, tier.count); ai++) {
        const agentId = `${node.id}_t${ti}_a${ai}`;
        agentIds.push(agentId);
        const effectiveCfg = resolveEffectiveConfig(
          tier.configOverrides,
          tier.extendsId,
          abstractTypes,
        );
        effectiveCfg.role = effectiveCfg.role || `${cfg.clusterName} ${tier.roleLabel} ${ai + 1}`;

        resultNodes.push({
          id: agentId,
          type: 'agent',
          position: {
            x: node.position.x + ti * 240,
            y: node.position.y + ai * 140,
          },
          data: { type: 'agent', config: effectiveCfg },
        } as AgentNode);
      }
      tierAgentIds.push(agentIds);
    }

    // Internal edges: each agent in tier[i] → all agents in tier[i+1]
    for (let ti = 0; ti < tierAgentIds.length - 1; ti++) {
      for (const srcId of tierAgentIds[ti]) {
        for (const tgtId of tierAgentIds[ti + 1]) {
          resultEdges.push({
            id: `${srcId}_to_${tgtId}`,
            source: srcId,
            target: tgtId,
            data: { label: `${cfg.tiers[ti].roleLabel} → ${cfg.tiers[ti + 1].roleLabel}` },
          } as AgentEdge);
        }
      }
    }

    // Record boundaries for external edge rewiring
    clusterBoundary.set(node.id, {
      first: tierAgentIds[0] ?? [],
      last: tierAgentIds[tierAgentIds.length - 1] ?? [],
    });
  }

  // Rewire external edges that pointed to/from the cluster node
  const rewiredEdges: AgentEdge[] = resultEdges.map((e) => {
    let { source, target } = e;
    const srcBoundary = clusterBoundary.get(source);
    const tgtBoundary = clusterBoundary.get(target);

    if (srcBoundary) {
      // Edge leaving cluster → use last-tier agents (we'll fan-out below)
      source = srcBoundary.last[0] ?? source;
    }
    if (tgtBoundary) {
      // Edge entering cluster → use first-tier agents
      target = tgtBoundary.first[0] ?? target;
    }
    return { ...e, source, target };
  });

  // Fan-out: for clusters with multiple first/last agents, duplicate external edges
  const fanOutEdges: AgentEdge[] = [];
  for (const e of rewiredEdges) {
    // Check if original source was a cluster with multiple last-tier agents
    const originalEdge = edges.find((orig) => orig.id === e.id);
    if (originalEdge) {
      const srcBoundary = clusterBoundary.get(originalEdge.source);
      if (srcBoundary && srcBoundary.last.length > 1) {
        for (const agentId of srcBoundary.last.slice(1)) {
          fanOutEdges.push({ ...e, id: `${e.id}_fan_${agentId}`, source: agentId });
        }
      }
    }
  }

  return {
    nodes: resultNodes,
    edges: [...rewiredEdges, ...fanOutEdges].filter(
      // Remove edges that still reference unexpanded cluster ids
      (e) => !clusterBoundary.has(e.source) && !clusterBoundary.has(e.target),
    ),
  };
}
