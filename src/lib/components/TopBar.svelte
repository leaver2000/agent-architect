<script lang="ts">
  import { graph, getNodes, getEdges, undo, redo, markNameDirty, importFromJson } from '$lib/store/graph.svelte';
  import { toCanonicalJson } from '$lib/export/toJson';
  import { abstractTypesStore } from '$lib/store/abstractTypes.svelte';
  import ExportPanel from '$lib/panels/ExportPanel.svelte';
  import WorkflowBrowser from '$lib/panels/WorkflowBrowser.svelte';

  let exportOpen  = $state(false);
  let browserOpen = $state(false);

  // ── Inline name editing ──────────────────────────────────────────
  let editingName = $state(false);
  let nameVal     = $state('');

  function startEditName() {
    nameVal = graph.workflowName;
    editingName = true;
  }

  function commitName() {
    const trimmed = nameVal.trim();
    if (trimmed && trimmed !== graph.workflowName) {
      graph.workflowName = trimmed;
      markNameDirty();
    }
    editingName = false;
  }

  // ── Settings popover (model + description) ───────────────────────
  let settingsOpen = $state(false);
  let modelVal     = $state('');
  let descVal      = $state('');

  function openSettings() {
    modelVal = graph.workflowModel;
    descVal  = graph.workflowDescription;
    settingsOpen = true;
  }

  function commitSettings() {
    graph.workflowModel       = modelVal.trim() || 'claude-sonnet-4-6';
    graph.workflowDescription = descVal;
    markNameDirty();
    settingsOpen = false;
  }

  // ── Status labels ────────────────────────────────────────────────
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

  // ── Import / Export ──────────────────────────────────────────────
  function handleImport() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      await importFromJson(await file.text());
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

  <!-- Workflow area -->
  <div class="workflow-area">
    <!-- Inline-editable name -->
    {#if editingName}
      <!-- svelte-ignore a11y_autofocus -->
      <input
        class="name-edit-input"
        bind:value={nameVal}
        onblur={commitName}
        onkeydown={(e) => {
          e.stopPropagation();
          if (e.key === 'Enter') commitName();
          if (e.key === 'Escape') editingName = false;
        }}
        autofocus
      />
    {:else}
      <button class="workflow-name-btn" onclick={startEditName} title="Click to rename">
        <span class="workflow-name-text">{graph.workflowName}</span>
      </button>
    {/if}

    <!-- Browse workflows -->
    <button class="icon-action browse-btn" onclick={() => (browserOpen = true)} title="Browse workflows">⌄</button>

    <!-- Settings popover -->
    <div class="settings-anchor">
      <button class="icon-action" onclick={openSettings} title="Workflow settings">⚙</button>

      {#if settingsOpen}
        <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
        <div
          class="settings-popover panel-glass"
          role="dialog"
          aria-label="Workflow settings"
        >
          <div class="popover-title">Workflow Settings</div>

          <div class="settings-field">
            <span class="field-label">Name</span>
            <input
              class="settings-input"
              value={graph.workflowName}
              oninput={(e) => { graph.workflowName = (e.currentTarget as HTMLInputElement).value; markNameDirty(); }}
            />
          </div>

          <div class="settings-field">
            <span class="field-label">Default Model</span>
            <input
              class="settings-input"
              list="model-opts"
              bind:value={modelVal}
              placeholder="claude-sonnet-4-6"
            />
            <datalist id="model-opts">
              <option value="claude-opus-4-6" />
              <option value="claude-sonnet-4-6" />
              <option value="claude-haiku-4-5-20251001" />
              <option value="gpt-4o" />
              <option value="gpt-4o-mini" />
              <option value="gemini-2.0-flash" />
              <option value="gemini-2.5-pro" />
            </datalist>
          </div>

          <div class="settings-field">
            <span class="field-label">Description</span>
            <textarea
              class="settings-textarea"
              bind:value={descVal}
              rows="3"
              placeholder="Describe this workflow…"
            ></textarea>
          </div>

          <div class="popover-footer">
            <button class="primary" onclick={commitSettings}>Save</button>
            <button onclick={() => settingsOpen = false}>Cancel</button>
          </div>
        </div>
      {/if}
    </div>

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
    <button onclick={handleImport} title="Import JSON">Import</button>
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
    gap: 4px;
    min-width: 0;
  }

  /* Inline name editing */
  .workflow-name-btn {
    display: flex;
    align-items: center;
    background: transparent;
    border: 1px solid transparent;
    color: var(--text-strong);
    font-size: 13px;
    font-weight: 500;
    padding: 4px 8px;
    border-radius: 6px;
    max-width: 220px;
    cursor: text;
    transition: background 0.15s, border-color 0.15s;
  }
  .workflow-name-btn:hover { background: var(--surface-2); border-color: var(--border); }
  .workflow-name-text { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .name-edit-input {
    font-size: 13px;
    font-weight: 500;
    color: var(--text-strong);
    background: var(--surface-2);
    border: 1px solid #3b82f6;
    border-radius: 6px;
    padding: 3px 8px;
    max-width: 220px;
    min-width: 120px;
    outline: none;
  }

  .browse-btn {
    font-size: 11px;
    color: var(--text-muted);
    padding: 4px 6px;
  }

  /* Settings popover */
  .settings-anchor {
    position: relative;
  }

  .settings-popover {
    position: absolute;
    top: calc(100% + 8px);
    left: 0;
    width: 300px;
    border-radius: 10px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    box-shadow: 0 12px 40px rgba(0,0,0,0.5);
    z-index: 200;
  }

  .popover-title {
    font-size: 12px;
    font-weight: 600;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .settings-field {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .field-label {
    font-size: 11px;
    color: var(--text-muted);
    font-weight: 500;
  }

  .settings-input {
    font-size: 12px;
    padding: 5px 8px;
    border-radius: 6px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text);
    outline: none;
    width: 100%;
    box-sizing: border-box;
  }
  .settings-input:focus { border-color: #3b82f6; }

  .settings-textarea {
    font-size: 12px;
    padding: 5px 8px;
    border-radius: 6px;
    background: var(--surface-2);
    border: 1px solid var(--border);
    color: var(--text);
    outline: none;
    width: 100%;
    box-sizing: border-box;
    resize: vertical;
    font-family: inherit;
    line-height: 1.4;
  }
  .settings-textarea:focus { border-color: #3b82f6; }

  .popover-footer {
    display: flex;
    gap: 6px;
    justify-content: flex-end;
  }

  /* Auto-save status */
  .auto-save-status {
    font-size: 11px;
    white-space: nowrap;
    transition: color 0.3s;
    margin-left: 6px;
  }
  .status-saved  { color: #4ade80; }
  .status-saving { color: #fbbf24; }
  .status-dirty  { color: var(--text-muted); }

  /* Undo/redo */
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

  /* Actions */
  .actions { display: flex; align-items: center; gap: 6px; flex-shrink: 0; }
  .divider { width: 1px; height: 20px; background: var(--border); margin: 0 2px; }
</style>
