import { writable, get } from 'svelte/store';
import type { AgentNode, AgentEdge, NodeData, ClusterConfig, ClusterTier, AgentNodeData, AbstractAgentDef } from '$lib/export/types';
import { defaultConfig } from '$lib/export/types';
import { abstractTypesStore, saveAbstractTypes, setAbstractTypes } from './abstractTypes.svelte';
import {
  createWorkflow, saveWorkflow, getWorkflow, pushUndoEntry, getUndoEntry, getUndoState,
} from '$lib/db/workflows';

// ─── SvelteFlow requires writable stores for nodes/edges ─────────
export const nodesStore = writable<AgentNode[]>([]);
export const edgesStore  = writable<AgentEdge[]>([]);

// ─── App-level reactive state ─────────────────────────────────────
class GraphMeta {
  currentWorkflowId   = $state<string | null>(null);
  workflowName        = $state('Untitled Workflow');
  workflowDescription = $state('');
  workflowModel       = $state('claude-sonnet-4-6');
  selectedId          = $state<string | null>(null);
  isDirty             = $state(false);
  autoSaveStatus      = $state<'saved' | 'saving' | 'dirty'>('saved');
  canUndo             = $state(false);
  canRedo             = $state(false);
}
export const graph = new GraphMeta();

// ─── Convenience getters ─────────────────────────────────────────
export const getNodes = () => get(nodesStore);
export const getEdges  = () => get(edgesStore);

// ─── Auto-save (debounced 1.5s) ──────────────────────────────────
let autoSaveTimer: ReturnType<typeof setTimeout> | null = null;

function scheduleAutoSave() {
  graph.autoSaveStatus = 'dirty';
  if (autoSaveTimer) clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(async () => {
    if (!graph.currentWorkflowId) return;
    graph.autoSaveStatus = 'saving';
    await saveWorkflow(graph.currentWorkflowId, get(nodesStore), get(edgesStore), {
      name: graph.workflowName,
      description: graph.workflowDescription,
      model: graph.workflowModel,
    });
    graph.autoSaveStatus = 'saved';
    graph.isDirty = false;
  }, 1500);
}

// ─── Undo/redo timer (debounced 800ms for config edits) ──────────
let undoTimer: ReturnType<typeof setTimeout> | null = null;

async function pushUndo(immediate = false) {
  if (!graph.currentWorkflowId) return;
  const push = async () => {
    const { pointer, stackLen } = await pushUndoEntry(
      graph.currentWorkflowId!,
      get(nodesStore),
      get(edgesStore),
    );
    graph.canUndo = pointer > 0;
    graph.canRedo = pointer < stackLen - 1;
  };
  if (immediate) {
    await push();
  } else {
    if (undoTimer) clearTimeout(undoTimer);
    undoTimer = setTimeout(push, 800);
  }
}

async function refreshUndoState() {
  if (!graph.currentWorkflowId) return;
  const { pointer, stackLen } = await getUndoState(graph.currentWorkflowId);
  graph.canUndo = pointer > 0;
  graph.canRedo = pointer < stackLen - 1;
}

// ─── Workflow lifecycle ──────────────────────────────────────────
export async function initWorkflow(id: string, name: string, description: string, nodes: AgentNode[], edges: AgentEdge[], model = 'claude-sonnet-4-6') {
  nodesStore.set(nodes);
  edgesStore.set(edges);
  graph.currentWorkflowId   = id;
  graph.workflowName        = name;
  graph.workflowDescription = description;
  graph.workflowModel       = model;
  graph.isDirty             = false;
  graph.autoSaveStatus      = 'saved';
  await refreshUndoState();
}

export async function newWorkflow(): Promise<string> {
  const record = await createWorkflow();
  await initWorkflow(record.id, record.name, record.description, [], []);
  return record.id;
}

export async function loadWorkflow(id: string): Promise<void> {
  const record = await getWorkflow(id);
  if (!record) return;
  await initWorkflow(
    record.id,
    record.name,
    record.description,
    record.nodes as AgentNode[],
    record.edges as AgentEdge[],
    record.model ?? 'claude-sonnet-4-6',
  );
}

export function markNameDirty() {
  graph.isDirty = true;
  scheduleAutoSave();
}

// ─── Node CRUD ───────────────────────────────────────────────────
export async function addNode(type: NodeData['type'], position: { x: number; y: number }): Promise<string> {
  const id = `${type}_${Date.now()}`;
  nodesStore.update((ns) => [...ns, { id, type, position, data: defaultConfig(type) } as AgentNode]);
  graph.isDirty = true;
  scheduleAutoSave();
  await pushUndo(true);
  return id;
}

export async function removeNode(id: string): Promise<void> {
  nodesStore.update((ns) => ns.filter((n) => n.id !== id));
  edgesStore.update((es) => es.filter((e) => e.source !== id && e.target !== id));
  if (graph.selectedId === id) graph.selectedId = null;
  graph.isDirty = true;
  scheduleAutoSave();
  await pushUndo(true);
}

export function selectNode(id: string | null) {
  graph.selectedId = id;
}

// ─── Generic config update ────────────────────────────────────────
export function updateNodeConfig(id: string, patch: Partial<Record<string, unknown>>) {
  nodesStore.update((ns) =>
    ns.map((n) => n.id !== id ? n : { ...n, data: { ...n.data, config: { ...n.data.config, ...patch } } }),
  );
  graph.isDirty = true;
  scheduleAutoSave();
  pushUndo();   // debounced — config edits push after 800ms quiet
}

// ─── Agent-specific: set extendsId ───────────────────────────────
export function setAgentExtendsId(nodeId: string, extendsId: string | null, registry: AbstractAgentDef[]) {
  nodesStore.update((ns) =>
    ns.map((n) => {
      if (n.id !== nodeId || n.data.type !== 'agent') return n;
      const data = n.data as AgentNodeData;
      if (!extendsId) return { ...n, data: { ...data, extendsId: null } };
      const abs = registry.find((a) => a.id === extendsId);
      if (!abs) return { ...n, data: { ...data, extendsId } };
      return {
        ...n,
        data: {
          ...data, extendsId,
          config: { ...data.config, ...abs.partialConfig,
            tools: [...new Set([...data.config.tools, ...(abs.partialConfig.tools ?? [])])],
          },
        },
      };
    }),
  );
  graph.isDirty = true;
  scheduleAutoSave();
}

// ─── Cluster mutators ─────────────────────────────────────────────
export function updateClusterConfig(id: string, patch: Partial<ClusterConfig>) {
  nodesStore.update((ns) =>
    ns.map((n) => n.id !== id || n.data.type !== 'cluster' ? n
      : { ...n, data: { ...n.data, config: { ...n.data.config, ...patch } } }),
  );
  graph.isDirty = true;
  scheduleAutoSave();
  pushUndo();
}

export function updateClusterTier(nodeId: string, tierId: string, patch: Partial<ClusterTier>) {
  nodesStore.update((ns) =>
    ns.map((n) => {
      if (n.id !== nodeId || n.data.type !== 'cluster') return n;
      const cfg = n.data.config as ClusterConfig;
      return { ...n, data: { ...n.data, config: { ...cfg,
        tiers: cfg.tiers.map((t) => t.id === tierId ? { ...t, ...patch } : t),
      }}};
    }),
  );
  graph.isDirty = true;
  scheduleAutoSave();
  pushUndo();
}

export async function addClusterTier(nodeId: string) {
  nodesStore.update((ns) =>
    ns.map((n) => {
      if (n.id !== nodeId || n.data.type !== 'cluster') return n;
      const cfg = n.data.config as ClusterConfig;
      return { ...n, data: { ...n.data, config: { ...cfg,
        tiers: [...cfg.tiers, { id: `tier_${Date.now()}`, roleLabel: 'New Tier', count: 1, extendsId: null, configOverrides: {} }],
      }}};
    }),
  );
  graph.isDirty = true;
  scheduleAutoSave();
  await pushUndo(true);
}

export async function removeClusterTier(nodeId: string, tierId: string) {
  nodesStore.update((ns) =>
    ns.map((n) => {
      if (n.id !== nodeId || n.data.type !== 'cluster') return n;
      const cfg = n.data.config as ClusterConfig;
      if (cfg.tiers.length <= 1) return n;
      return { ...n, data: { ...n.data, config: { ...cfg,
        tiers: cfg.tiers.filter((t) => t.id !== tierId),
      }}};
    }),
  );
  graph.isDirty = true;
  scheduleAutoSave();
  await pushUndo(true);
}

export function moveClusterTier(nodeId: string, tierId: string, direction: 'up' | 'down') {
  nodesStore.update((ns) =>
    ns.map((n) => {
      if (n.id !== nodeId || n.data.type !== 'cluster') return n;
      const cfg = n.data.config as ClusterConfig;
      const idx = cfg.tiers.findIndex((t) => t.id === tierId);
      if (idx < 0) return n;
      const newIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (newIdx < 0 || newIdx >= cfg.tiers.length) return n;
      const tiers = [...cfg.tiers];
      [tiers[idx], tiers[newIdx]] = [tiers[newIdx], tiers[idx]];
      return { ...n, data: { ...n.data, config: { ...cfg, tiers } } };
    }),
  );
  graph.isDirty = true;
  scheduleAutoSave();
}

// ─── Undo / redo ─────────────────────────────────────────────────
export async function undo(): Promise<void> {
  if (!graph.currentWorkflowId || !graph.canUndo) return;
  const result = await getUndoEntry(graph.currentWorkflowId, 'undo');
  if (!result) return;
  nodesStore.set(result.nodes);
  edgesStore.set(result.edges);
  graph.canUndo = result.pointer > 0;
  graph.canRedo = result.pointer < result.stackLen - 1;
  scheduleAutoSave();
}

export async function redo(): Promise<void> {
  if (!graph.currentWorkflowId || !graph.canRedo) return;
  const result = await getUndoEntry(graph.currentWorkflowId, 'redo');
  if (!result) return;
  nodesStore.set(result.nodes);
  edgesStore.set(result.edges);
  graph.canUndo = result.pointer > 0;
  graph.canRedo = result.pointer < result.stackLen - 1;
  scheduleAutoSave();
}

// ─── Called when an edge is added via canvas drag ─────────────────
export async function onEdgeAdded() {
  graph.isDirty = true;
  scheduleAutoSave();
  await pushUndo(true);
}

// ─── Load from canonical JSON (import) ──────────────────────────
export async function importFromJson(raw: string): Promise<void> {
  try {
    const data = JSON.parse(raw) as {
      abstractTypes?: AbstractAgentDef[];
      nodes?: { id: string; type: string; position: { x: number; y: number }; config: Record<string, unknown>; extendsId?: string | null }[];
      edges?: { id: string; source: string; target: string; condition: string | null; label: string }[];
      metadata?: { name?: string; description?: string; model?: string };
    };
    if (data.abstractTypes?.length) await setAbstractTypes(data.abstractTypes);
    const nodes = (data.nodes ?? []).map((n) => ({
      id: n.id, type: n.type, position: n.position,
      data: { type: n.type, config: n.config, ...(n.extendsId !== undefined ? { extendsId: n.extendsId } : {}) },
    })) as AgentNode[];
    const edges = (data.edges ?? []).map((e) => ({
      id: e.id, source: e.source, target: e.target,
      data: { condition: e.condition, label: e.label },
    })) as AgentEdge[];
    const name = data.metadata?.name ?? 'Imported Workflow';
    const description = data.metadata?.description ?? '';
    const model = data.metadata?.model ?? 'claude-sonnet-4-6';
    // Save as a new workflow in DB
    const record = await createWorkflow(name, description, nodes, edges, model);
    await initWorkflow(record.id, name, description, nodes, edges, model);
    await pushUndo(true);
  } catch {
    console.error('Failed to import workflow JSON');
  }
}
