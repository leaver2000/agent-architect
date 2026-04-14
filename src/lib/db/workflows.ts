import { db, newId, now, type WorkflowRecord, type SnapshotRecord } from './index';
import type { AgentNode, AgentEdge } from '$lib/export/types';

const MAX_UNDO = 60;

// ─── Workflow CRUD ────────────────────────────────────────────────

export async function getAllWorkflows(): Promise<WorkflowRecord[]> {
  return db.workflows.orderBy('updatedAt').reverse().toArray();
}

export async function getWorkflow(id: string): Promise<WorkflowRecord | undefined> {
  return db.workflows.get(id);
}

export async function createWorkflow(
  name = 'Untitled Workflow',
  description = '',
  nodes: AgentNode[] = [],
  edges: AgentEdge[] = [],
  model = 'claude-sonnet-4-6',
): Promise<WorkflowRecord> {
  const record: WorkflowRecord = {
    id: newId(),
    name,
    description,
    model,
    nodes: nodes as unknown[],
    edges: edges as unknown[],
    createdAt: now(),
    updatedAt: now(),
  };
  await db.workflows.add(record);
  // Seed undo stack with initial empty state
  await db.undoStacks.put({ workflowId: record.id, stack: [{ nodes: [], edges: [] }], pointer: 0 });
  return record;
}

export async function saveWorkflow(
  id: string,
  nodes: AgentNode[],
  edges: AgentEdge[],
  meta?: { name?: string; description?: string; model?: string },
): Promise<void> {
  await db.workflows.update(id, {
    nodes: nodes as unknown[],
    edges: edges as unknown[],
    updatedAt: now(),
    ...(meta?.name        !== undefined ? { name:        meta.name        } : {}),
    ...(meta?.description !== undefined ? { description: meta.description } : {}),
    ...(meta?.model       !== undefined ? { model:       meta.model       } : {}),
  });
}

export async function deleteWorkflow(id: string): Promise<void> {
  await db.transaction('rw', [db.workflows, db.snapshots, db.undoStacks], async () => {
    await db.workflows.delete(id);
    await db.snapshots.where('workflowId').equals(id).delete();
    await db.undoStacks.delete(id);
  });
}

export async function renameWorkflow(id: string, name: string): Promise<void> {
  await db.workflows.update(id, { name, updatedAt: now() });
}

// ─── Undo / redo ─────────────────────────────────────────────────

export async function pushUndoEntry(
  workflowId: string,
  nodes: AgentNode[],
  edges: AgentEdge[],
): Promise<{ pointer: number; stackLen: number }> {
  const existing = await db.undoStacks.get(workflowId);
  let stack = existing?.stack ?? [];
  let pointer = existing?.pointer ?? -1;

  // Truncate anything after current pointer (redo states)
  stack = stack.slice(0, pointer + 1);

  // Append new entry
  stack.push({ nodes: nodes as unknown[], edges: edges as unknown[] });

  // Bound stack size
  if (stack.length > MAX_UNDO) {
    stack = stack.slice(stack.length - MAX_UNDO);
  }
  pointer = stack.length - 1;

  await db.undoStacks.put({ workflowId, stack, pointer });
  return { pointer, stackLen: stack.length };
}

export async function getUndoEntry(
  workflowId: string,
  direction: 'undo' | 'redo',
): Promise<{ nodes: AgentNode[]; edges: AgentEdge[]; pointer: number; stackLen: number } | null> {
  const record = await db.undoStacks.get(workflowId);
  if (!record) return null;

  const newPointer = direction === 'undo' ? record.pointer - 1 : record.pointer + 1;
  if (newPointer < 0 || newPointer >= record.stack.length) return null;

  await db.undoStacks.update(workflowId, { pointer: newPointer });
  const entry = record.stack[newPointer];
  return {
    nodes: entry.nodes as AgentNode[],
    edges: entry.edges as AgentEdge[],
    pointer: newPointer,
    stackLen: record.stack.length,
  };
}

export async function getUndoState(
  workflowId: string,
): Promise<{ pointer: number; stackLen: number }> {
  const record = await db.undoStacks.get(workflowId);
  return { pointer: record?.pointer ?? 0, stackLen: record?.stack.length ?? 1 };
}

// ─── Named snapshots (versions) ──────────────────────────────────

export async function createSnapshot(
  workflowId: string,
  label: string,
  nodes: AgentNode[],
  edges: AgentEdge[],
): Promise<SnapshotRecord> {
  const record: SnapshotRecord = {
    id: newId(),
    workflowId,
    label,
    nodes: nodes as unknown[],
    edges: edges as unknown[],
    createdAt: now(),
  };
  await db.snapshots.add(record);
  return record;
}

export async function getSnapshots(workflowId: string): Promise<SnapshotRecord[]> {
  return db.snapshots
    .where('workflowId').equals(workflowId)
    .reverse()
    .sortBy('createdAt');
}

export async function restoreSnapshot(
  snapshotId: string,
): Promise<{ nodes: AgentNode[]; edges: AgentEdge[] } | null> {
  const snap = await db.snapshots.get(snapshotId);
  if (!snap) return null;
  return { nodes: snap.nodes as AgentNode[], edges: snap.edges as AgentEdge[] };
}

export async function deleteSnapshot(id: string): Promise<void> {
  await db.snapshots.delete(id);
}
