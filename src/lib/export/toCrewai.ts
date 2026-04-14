import yaml from 'js-yaml';
import type { AgentNode, AgentEdge, AgentConfig, AbstractAgentDef } from './types';
import { expandClusters } from './expandClusters';

export function toCrewaiYaml(
  nodes: AgentNode[],
  edges: AgentEdge[],
  abstractTypes: AbstractAgentDef[] = [],
): { agents: string; tasks: string } {
  const { nodes: expanded, edges: expandedEdges } = expandClusters(nodes, edges, abstractTypes);
  const agentNodes = expanded.filter((n) => n.data.type === 'agent');

  const agentsDoc: Record<string, unknown> = {};
  for (const n of agentNodes) {
    const cfg = n.data.config as AgentConfig;
    agentsDoc[n.id] = {
      role: cfg.role,
      goal: cfg.instructions,
      backstory: `Expert in: ${cfg.role}. Executes tasks with precision and thoroughness.`,
      llm: cfg.model,
      tools: cfg.tools,
      verbose: true,
    };
  }

  const tasksDoc: Record<string, unknown> = {};
  for (const n of agentNodes) {
    const cfg = n.data.config as AgentConfig;
    const incomingEdges = expandedEdges.filter((e) => e.target === n.id);
    const contextTasks  = incomingEdges
      .map((e) => `task_${e.source}`)
      .filter((t) => !t.includes('start'));
    tasksDoc[`task_${n.id}`] = {
      description: cfg.instructions || cfg.role,
      agent: n.id,
      expected_output: `Completed output from ${cfg.role}`,
      ...(contextTasks.length > 0 ? { context: contextTasks } : {}),
    };
  }

  return {
    agents: yaml.dump(agentsDoc, { lineWidth: 100 }),
    tasks:  yaml.dump(tasksDoc,  { lineWidth: 100 }),
  };
}
