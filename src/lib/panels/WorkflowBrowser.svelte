<script lang="ts">
  import { onMount } from 'svelte';
  import { fly } from 'svelte/transition';
  import { graph, nodesStore, edgesStore, loadWorkflow, newWorkflow } from '$lib/store/graph.svelte';
  import {
    getAllWorkflows, deleteWorkflow, renameWorkflow,
    createSnapshot, getSnapshots, restoreSnapshot, deleteSnapshot,
  } from '$lib/db/workflows';
  import { getNodes, getEdges } from '$lib/store/graph.svelte';
  import type { WorkflowRecord, SnapshotRecord } from '$lib/db/index';

  let { open = $bindable(false) }: { open: boolean } = $props();

  let workflows = $state<WorkflowRecord[]>([]);
  let snapshots = $state<SnapshotRecord[]>([]);
  let selectedId = $state<string | null>(null);
  let renamingId = $state<string | null>(null);
  let renameVal  = $state('');
  let snapshotLabel = $state('');
  let view = $state<'workflows' | 'versions'>('workflows');
  let loading = $state(false);

  async function refresh() {
    workflows = await getAllWorkflows();
    if (selectedId) snapshots = await getSnapshots(selectedId);
  }

  onMount(refresh);

  $effect(() => { if (open) refresh(); });

  async function openWorkflow(id: string) {
    await loadWorkflow(id);
    open = false;
  }

  async function handleNew() {
    await newWorkflow();
    await refresh();
    open = false;
  }

  async function handleDelete(id: string, e: MouseEvent) {
    e.stopPropagation();
    if (!confirm('Delete this workflow? This cannot be undone.')) return;
    await deleteWorkflow(id);
    if (graph.currentWorkflowId === id) await newWorkflow();
    await refresh();
  }

  function startRename(wf: WorkflowRecord, e: MouseEvent) {
    e.stopPropagation();
    renamingId = wf.id;
    renameVal  = wf.name;
  }

  async function commitRename(id: string) {
    if (renameVal.trim()) {
      await renameWorkflow(id, renameVal.trim());
      if (graph.currentWorkflowId === id) graph.workflowName = renameVal.trim();
    }
    renamingId = null;
    await refresh();
  }

  async function openVersions(id: string, e: MouseEvent) {
    e.stopPropagation();
    selectedId = id;
    snapshots  = await getSnapshots(id);
    view = 'versions';
  }

  async function handleSnapshot() {
    if (!graph.currentWorkflowId || !snapshotLabel.trim()) return;
    await createSnapshot(graph.currentWorkflowId, snapshotLabel.trim(), getNodes(), getEdges());
    snapshotLabel = '';
    snapshots = await getSnapshots(graph.currentWorkflowId);
  }

  async function handleRestoreSnapshot(snapId: string) {
    if (!confirm('Restore this version? Current canvas will be overwritten.')) return;
    const result = await restoreSnapshot(snapId);
    if (!result) return;
    nodesStore.set(result.nodes);
    edgesStore.set(result.edges);
    graph.isDirty = true;
    open = false;
  }

  async function handleDeleteSnapshot(id: string, e: MouseEvent) {
    e.stopPropagation();
    await deleteSnapshot(id);
    if (selectedId) snapshots = await getSnapshots(selectedId);
  }

  function formatDate(ts: number): string {
    return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(ts);
  }
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_interactive_supports_focus -->
  <div
    class="overlay"
    role="dialog"
    aria-modal="true"
    aria-label="Workflow browser"
    tabindex="-1"
    onclick={(e) => e.target === e.currentTarget && (open = false)}
    onkeydown={(e) => e.key === 'Escape' && (open = false)}
    transition:fly={{ y: 20, duration: 180, opacity: 0 }}
  >
    <div class="modal panel-glass">

      <!-- Header -->
      <div class="modal-header">
        <div class="header-tabs">
          <button class="tab" class:active={view === 'workflows'} onclick={() => (view = 'workflows')}>
            Workflows
            <span class="count-badge">{workflows.length}</span>
          </button>
          <button class="tab" class:active={view === 'versions'} onclick={() => (view = 'versions')}>
            Versions
            {#if graph.currentWorkflowId}
              <span class="count-badge">{snapshots.length}</span>
            {/if}
          </button>
        </div>
        <button class="icon-btn" onclick={() => (open = false)}>✕</button>
      </div>

      <!-- ─── Workflows view ─── -->
      {#if view === 'workflows'}
        <div class="toolbar">
          <button class="primary" onclick={handleNew}>+ New Workflow</button>
        </div>

        <div class="list">
          {#each workflows as wf (wf.id)}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <div
              class="list-item"
              class:active={wf.id === graph.currentWorkflowId}
              role="button"
              tabindex="0"
              onclick={() => openWorkflow(wf.id)}
              onkeydown={(e) => e.key === 'Enter' && openWorkflow(wf.id)}
            >
              <div class="item-left">
                <span class="item-icon">⬡</span>
                <div class="item-text">
                  {#if renamingId === wf.id}
                    <!-- svelte-ignore a11y_click_events_have_key_events a11y_autofocus -->
                    <input
                      class="rename-input"
                      bind:value={renameVal}
                      onclick={(e) => e.stopPropagation()}
                      onkeydown={(e) => {
                        e.stopPropagation();
                        if (e.key === 'Enter') commitRename(wf.id);
                        if (e.key === 'Escape') { renamingId = null; }
                      }}
                      onblur={() => commitRename(wf.id)}
                      autofocus
                    />
                  {:else}
                    <span class="item-name">{wf.name}</span>
                  {/if}
                  <span class="item-meta">
                    {(wf.nodes as unknown[]).length} nodes · {formatDate(wf.updatedAt)}
                  </span>
                </div>
              </div>
              <div class="item-actions">
                {#if wf.id === graph.currentWorkflowId}
                  <span class="current-badge">current</span>
                {/if}
                <button class="icon-btn" title="Rename" onclick={(e) => startRename(wf, e)}>✎</button>
                <button class="icon-btn" title="Versions" onclick={(e) => openVersions(wf.id, e)}>⧖</button>
                <button class="icon-btn danger" title="Delete" onclick={(e) => handleDelete(wf.id, e)}>✕</button>
              </div>
            </div>
          {:else}
            <div class="empty-state">No workflows yet. Create one to get started.</div>
          {/each}
        </div>

      <!-- ─── Versions view ─── -->
      {:else}
        <div class="toolbar versions-toolbar">
          <span class="versions-for">
            Versions for: <strong>{workflows.find(w => w.id === (selectedId ?? graph.currentWorkflowId))?.name ?? 'current workflow'}</strong>
          </span>
        </div>

        <!-- Create snapshot -->
        <div class="snapshot-create">
          <input
            type="text"
            placeholder="Version label, e.g. &quot;v1 – stable baseline&quot;"
            bind:value={snapshotLabel}
            onkeydown={(e) => e.key === 'Enter' && handleSnapshot()}
          />
          <button
            class="primary"
            onclick={handleSnapshot}
            disabled={!snapshotLabel.trim() || !graph.currentWorkflowId}
          >
            Save Version
          </button>
        </div>

        <div class="list">
          {#each snapshots as snap (snap.id)}
            <div class="list-item version-item">
              <div class="item-left">
                <span class="item-icon version-icon">⧗</span>
                <div class="item-text">
                  <span class="item-name">{snap.label}</span>
                  <span class="item-meta">{formatDate(snap.createdAt)}</span>
                </div>
              </div>
              <div class="item-actions">
                <button class="restore-btn" onclick={() => handleRestoreSnapshot(snap.id)}>Restore</button>
                <button class="icon-btn danger" onclick={(e) => handleDeleteSnapshot(snap.id, e)}>✕</button>
              </div>
            </div>
          {:else}
            <div class="empty-state">
              No saved versions yet.<br />
              <span class="hint-text">Use the form above to save a named version of the current canvas.</span>
            </div>
          {/each}
        </div>
      {/if}

    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.55);
    backdrop-filter: blur(4px);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .modal {
    width: min(640px, 92vw);
    max-height: 80vh;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 24px 64px rgba(0,0,0,0.6);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 16px 0 0;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .header-tabs { display: flex; }
  .tab {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 13px 18px;
    background: transparent;
    border: none;
    border-bottom: 2px solid transparent;
    color: var(--text-muted);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    border-radius: 0;
  }
  .tab:hover { color: var(--text); }
  .tab.active { color: #60a5fa; border-bottom-color: #3b82f6; }

  .count-badge {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 99px;
    background: var(--surface-2);
    color: var(--text-muted);
  }
  .tab.active .count-badge { background: rgba(59,130,246,0.15); color: #93c5fd; }

  .icon-btn {
    background: transparent; border: none; color: var(--text-muted);
    padding: 4px 8px; font-size: 13px; border-radius: 6px; cursor: pointer;
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--text); }
  .icon-btn.danger:hover { color: #fca5a5; background: rgba(239,68,68,0.1); }

  .toolbar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
    flex-shrink: 0;
  }
  .versions-toolbar { justify-content: flex-start; }
  .versions-for { font-size: 12px; color: var(--text-muted); }
  .versions-for strong { color: var(--text); }

  .snapshot-create {
    display: flex;
    gap: 8px;
    padding: 10px 16px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .snapshot-create input { flex: 1; font-size: 12px; }

  .list {
    flex: 1;
    overflow-y: auto;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }

  .list-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 12px;
    border-radius: 8px;
    border: 1px solid transparent;
    cursor: pointer;
    transition: background 0.12s, border-color 0.12s;
    gap: 8px;
  }
  .list-item:hover { background: rgba(255,255,255,0.04); border-color: var(--border); }
  .list-item.active { background: rgba(59,130,246,0.08); border-color: rgba(59,130,246,0.3); }
  .version-item { cursor: default; }
  .version-item:hover { background: rgba(255,255,255,0.03); }

  .item-left { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
  .item-icon { font-size: 16px; color: #60a5fa; flex-shrink: 0; }
  .version-icon { color: #a855f7; }
  .item-text { min-width: 0; }
  .item-name {
    display: block; font-weight: 600; font-size: 13px; color: var(--text-strong);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .item-meta { display: block; font-size: 11px; color: var(--text-muted); }

  .item-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }

  .current-badge {
    font-size: 10px; padding: 2px 7px; border-radius: 99px;
    background: rgba(59,130,246,0.15); border: 1px solid rgba(59,130,246,0.3); color: #93c5fd;
  }

  .rename-input {
    font-size: 13px; font-weight: 600; color: var(--text-strong);
    background: var(--surface-2); border: 1px solid #3b82f6;
    border-radius: 4px; padding: 2px 6px; width: 100%;
  }

  .restore-btn {
    font-size: 11px; padding: 3px 10px;
    background: rgba(168,85,247,0.1); border: 1px solid rgba(168,85,247,0.3);
    color: #d8b4fe; border-radius: 6px;
  }
  .restore-btn:hover { background: rgba(168,85,247,0.2); }

  .empty-state {
    text-align: center; padding: 32px 16px;
    color: var(--text-muted); font-size: 13px; line-height: 1.6;
  }
  .hint-text { font-size: 11px; }
</style>
