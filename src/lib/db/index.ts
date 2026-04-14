import Dexie, { type Table } from 'dexie';

// ─── Record shapes ────────────────────────────────────────────────

export interface WorkflowRecord {
  id: string;
  name: string;
  description: string;
  model: string;
  nodes: unknown[];
  edges: unknown[];
  createdAt: number;
  updatedAt: number;
}

/** Named version snapshot (user-triggered, not auto-save) */
export interface SnapshotRecord {
  id: string;
  workflowId: string;
  label: string;          // e.g. "v2 – before refactor"
  nodes: unknown[];
  edges: unknown[];
  createdAt: number;
}

/** Per-workflow undo/redo stack — one row per workflow */
export interface UndoStackRecord {
  workflowId: string;     // primary key
  stack: { nodes: unknown[]; edges: unknown[] }[];
  pointer: number;        // index of "current" state in stack
}

// ─── Database class ───────────────────────────────────────────────

class AgentArchitectDB extends Dexie {
  workflows!:   Table<WorkflowRecord,   string>;  // PK = id
  snapshots!:   Table<SnapshotRecord,   string>;  // PK = id
  undoStacks!:  Table<UndoStackRecord,  string>;  // PK = workflowId

  // abstractTypes lives here too (replaces localStorage)
  abstractTypes!: Table<{
    id: string;
    name: string;
    description: string;
    partialConfig: Record<string, unknown>;
    createdAt: string;
  }, string>;

  constructor() {
    super('agent-architect');
    this.version(1).stores({
      workflows:    'id, name, updatedAt',
      snapshots:    'id, workflowId, createdAt',
      undoStacks:   'workflowId',
      abstractTypes: 'id, name',
    });
  }
}

export const db = new AgentArchitectDB();

// ─── Helpers ─────────────────────────────────────────────────────

export function newId(): string {
  return crypto.randomUUID();
}

export function now(): number {
  return Date.now();
}
