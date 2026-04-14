<script lang="ts">
  import { graph, getNodes, getEdges, undo, redo, markNameDirty, importFromJson } from '$lib/store/graph.svelte';
  import { toCanonicalJson } from '$lib/export/toJson';
  import { abstractTypesStore } from '$lib/store/abstractTypes.svelte';
  import ExportPanel from '$lib/panels/ExportPanel.svelte';
  import WorkflowBrowser from '$lib/panels/WorkflowBrowser.svelte';

  let exportOpen  = $state(false);
  let browserOpen = $state(false);

  const statusLabel: Record<string, string> = {
    saved:  '✓ Saved',
    saving: '⟳ Saving…',
    dirty:  '● Unsaved',
  };
  const statusClass: Record<string, string> = {
    saved:  'status-saved',
    saving: 'status-saving',
    dirty:  'status-dirty',
  };

  function importJson() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      const text = await file.text();
      await importFromJson(text);
    };
    input.click();
  }

  function exportJson() {
    const json = toCanonicalJson(getNodes(), getEdges(), graph.workflowName, graph.workflowDescription, $abstractTypesStore);
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${graph.workflowName.toLowerCase().replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
</script>

<header class="topbar panel-glass">
  <!-- Brand -->
  <div class="brand">
    <span class="brand-icon">⬡</span>
    <span class="brand-name">Agent Architect</span>
  </div>

  <!-- Workflow name (click to open browser) -->
  <div class="workflow-area">
    <button class="workflow-name-btn" onclick={() => (browserOpen = true)} title="Browse workflows">
      <span class="workflow-name-text">{graph.workflowName}</span>
      <span class="wf-chevron">⌄</span>
    </button>
    <span class="auto-save-status {statusClass[graph.autoSaveStatus]}">
      {statusLabel[graph.autoSaveStatus]}
    </span>
  </div>

  <!-- Undo / redo -->
  <div class="undo-group">
    <button
      class="icon-action"
      title="Undo (Ctrl+Z)"
      disabled={!graph.canUndo}
      onclick={() => undo()}
    >↩</button>
    <button
      class="icon-action"
      title="Redo (Ctrl+Y)"
      disabled={!graph.canRedo}
      onclick={() => redo()}
    >↪</button>
  </div>

  <!-- Actions -->
  <nav class="actions">
    <button onclick={importJson} title="Import JSON">Import</button>
    <div class="divider"></div>
    <button class="primary" onclick={() => (exportOpen = true)}>Export ↗</button>
  </nav>
</header>

<ExportPanel    bind:open={exportOpen} />
<WorkflowBrowser bind:open={browserOpen} />

<style>
  .topbar {
    height: 48px;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 0 14px;
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
    z-index: 20;
  }

  .brand { display: flex; align-items: center; gap: 7px; flex-shrink: 0; }
  .brand-icon { font-size: 17px; color: #60a5fa; }
  .brand-name { font-weight: 700; font-size: 14px; color: var(--text-strong); white-space: nowrap; }

  .workflow-area {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .workflow-name-btn {
    display: flex;
    align-items: center;
    gap: 4px;
    background: transparent;
    border: 1px solid transparent;
    color: var(--text-strong);
    font-size: 13px;
    font-weight: 500;
    padding: 4px 8px;
    border-radius: 6px;
    max-width: 260px;
    cursor: pointer;
    transition: background 0.15s, border-color 0.15s;
  }
  .workflow-name-btn:hover { background: var(--surface-2); border-color: var(--border); }
  .workflow-name-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .wf-chevron { color: var(--text-muted); font-size: 10px; flex-shrink: 0; }

  .auto-save-status {
    font-size: 11px;
    white-space: nowrap;
    transition: color 0.3s;
  }
  .status-saved  { color: #4ade80; }
  .status-saving { color: #fbbf24; }
  .status-dirty  { color: var(--text-muted); }

  .undo-group { display: flex; gap: 2px; flex-shrink: 0; }
  .icon-action {
    background: transparent;
    border: 1px solid transparent;
    color: var(--text-muted);
    font-size: 15px;
    width: 30px;
    height: 28px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: background 0.12s, color 0.12s;
  }
  .icon-action:hover:not(:disabled) { background: var(--surface-2); color: var(--text); }
  .icon-action:disabled { opacity: 0.28; cursor: not-allowed; }

  .actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .divider { width: 1px; height: 20px; background: var(--border); margin: 0 2px; }
</style>
