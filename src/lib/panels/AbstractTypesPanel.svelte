<script lang="ts">
  import {
    abstractTypesStore,
    addAbstractType,
    updateAbstractType,
    removeAbstractType,
  } from '$lib/store/abstractTypes.svelte';
  import type { AbstractAgentDef } from '$lib/export/types';

  const MODELS = [
    '',  // "— not set —"
    'claude-opus-4-6',
    'claude-sonnet-4-6',
    'claude-haiku-4-5-20251001',
    'gpt-4o',
    'gpt-4-turbo',
    'gemini-2.0-flash',
    'llama-3.3-70b',
  ];

  let collapsed = $state(true);
  let editingId = $state<string | null>(null);
  let showNew   = $state(false);

  // Draft state for new or editing
  let draft = $state<{
    name: string;
    description: string;
    model: string;
    instructions: string;
    temperature: string; // string so the input works; '' means "not set"
    max_tokens: string;
    tools: string;        // comma-separated
  }>({
    name: '',
    description: '',
    model: '',
    instructions: '',
    temperature: '',
    max_tokens: '',
    tools: '',
  });

  function resetDraft() {
    draft = { name: '', description: '', model: '', instructions: '', temperature: '', max_tokens: '', tools: '' };
  }

  function defToPartial(def: AbstractAgentDef) {
    return {
      name: def.name,
      description: def.description,
      model: def.partialConfig.model ?? '',
      instructions: def.partialConfig.instructions ?? '',
      temperature: def.partialConfig.temperature !== undefined ? String(def.partialConfig.temperature) : '',
      max_tokens: def.partialConfig.max_tokens !== undefined ? String(def.partialConfig.max_tokens) : '',
      tools: (def.partialConfig.tools ?? []).join(', '),
    };
  }

  function draftToPartial() {
    const partial: AbstractAgentDef['partialConfig'] = {};
    if (draft.model)        partial.model        = draft.model;
    if (draft.instructions) partial.instructions = draft.instructions;
    if (draft.temperature !== '') partial.temperature = parseFloat(draft.temperature);
    if (draft.max_tokens  !== '') partial.max_tokens  = parseInt(draft.max_tokens);
    if (draft.tools) partial.tools = draft.tools.split(',').map((t) => t.trim()).filter(Boolean);
    return partial;
  }

  function startNew() {
    resetDraft();
    editingId = null;
    showNew   = true;
  }

  function startEdit(def: AbstractAgentDef) {
    draft     = defToPartial(def);
    editingId = def.id;
    showNew   = false;
  }

  function cancelEdit() {
    editingId = null;
    showNew   = false;
    resetDraft();
  }

  function saveNew() {
    if (!draft.name.trim()) return;
    addAbstractType({ name: draft.name.trim(), description: draft.description, partialConfig: draftToPartial() });
    showNew = false;
    resetDraft();
  }

  function saveEdit() {
    if (!editingId || !draft.name.trim()) return;
    updateAbstractType(editingId, { name: draft.name.trim(), description: draft.description, partialConfig: draftToPartial() });
    editingId = null;
    resetDraft();
  }
</script>

<div class="abs-panel">
  <button class="section-toggle" onclick={() => (collapsed = !collapsed)}>
    <span class="toggle-label">Abstract Types</span>
    <span class="toggle-count">{$abstractTypesStore.length}</span>
    <span class="chevron" class:open={!collapsed}>{collapsed ? '›' : '‹'}</span>
  </button>

  {#if !collapsed}
    <div class="abs-body">
      <!-- Existing types list -->
      {#each $abstractTypesStore as def (def.id)}
        <div class="abs-item">
          {#if editingId === def.id}
            <!-- Inline edit card -->
            <div class="edit-card">
              <div class="edit-field"><span class="field-label">Name</span>
                <input type="text" bind:value={draft.name} />
              </div>
              <div class="edit-field"><span class="field-label">Description</span>
                <textarea bind:value={draft.description} rows="2"></textarea>
              </div>
              <div class="edit-field"><span class="field-label">Model (optional)</span>
                <select bind:value={draft.model}>
                  {#each MODELS as m}<option value={m}>{m || '— not set —'}</option>{/each}
                </select>
              </div>
              <div class="edit-field"><span class="field-label">Instructions (optional)</span>
                <textarea bind:value={draft.instructions} rows="2"></textarea>
              </div>
              <div class="edit-field two-col">
                <div>
                  <span class="field-label">Temperature</span>
                  <input type="number" bind:value={draft.temperature} min="0" max="2" step="0.05" placeholder="(inherited)" />
                </div>
                <div>
                  <span class="field-label">Max Tokens</span>
                  <input type="number" bind:value={draft.max_tokens} min="256" step="256" placeholder="(inherited)" />
                </div>
              </div>
              <div class="edit-field"><span class="field-label">Tools (comma-separated)</span>
                <input type="text" bind:value={draft.tools} placeholder="web_search, code_exec" />
              </div>
              <div class="edit-actions">
                <button class="primary" onclick={saveEdit}>Save</button>
                <button onclick={cancelEdit}>Cancel</button>
              </div>
            </div>
          {:else}
            <div class="abs-row">
              <span class="abs-icon">⬡</span>
              <div class="abs-text">
                <span class="abs-name">{def.name}</span>
                {#if def.description}<span class="abs-desc">{def.description}</span>{/if}
              </div>
              <button class="icon-btn" onclick={() => startEdit(def)} title="Edit">✎</button>
              <button class="icon-btn danger" onclick={() => removeAbstractType(def.id)} title="Delete">✕</button>
            </div>
          {/if}
        </div>
      {/each}

      <!-- New type form -->
      {#if showNew}
        <div class="edit-card new-card">
          <div class="edit-field"><span class="field-label">Name *</span>
            <input type="text" bind:value={draft.name} placeholder="Senior Supervisor" />
          </div>
          <div class="edit-field"><span class="field-label">Description</span>
            <textarea bind:value={draft.description} rows="2"></textarea>
          </div>
          <div class="edit-field"><span class="field-label">Model (optional)</span>
            <select bind:value={draft.model}>
              {#each MODELS as m}<option value={m}>{m || '— not set —'}</option>{/each}
            </select>
          </div>
          <div class="edit-field"><span class="field-label">Instructions (optional)</span>
            <textarea bind:value={draft.instructions} rows="2"></textarea>
          </div>
          <div class="edit-field two-col">
            <div>
              <span class="field-label">Temperature</span>
              <input type="number" bind:value={draft.temperature} min="0" max="2" step="0.05" placeholder="(inherited)" />
            </div>
            <div>
              <span class="field-label">Max Tokens</span>
              <input type="number" bind:value={draft.max_tokens} min="256" step="256" placeholder="(inherited)" />
            </div>
          </div>
          <div class="edit-field"><span class="field-label">Tools (comma-separated)</span>
            <input type="text" bind:value={draft.tools} placeholder="web_search, code_exec" />
          </div>
          <div class="edit-actions">
            <button class="primary" onclick={saveNew} disabled={!draft.name.trim()}>Create</button>
            <button onclick={cancelEdit}>Cancel</button>
          </div>
        </div>
      {:else}
        <button class="add-abs-btn" onclick={startNew}>+ New Abstract Type</button>
      {/if}
    </div>
  {/if}
</div>

<style>
  .abs-panel {
    border-top: 1px solid var(--border);
    flex-shrink: 0;
  }

  .section-toggle {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 9px 12px;
    background: transparent;
    border: none;
    border-radius: 0;
    color: var(--text-muted);
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    cursor: pointer;
  }
  .section-toggle:hover { color: var(--text); background: rgba(255,255,255,0.03); }

  .toggle-label { flex: 1; text-align: left; }
  .toggle-count {
    font-size: 10px;
    padding: 1px 5px;
    border-radius: 99px;
    background: rgba(168,85,247,0.15);
    border: 1px solid rgba(168,85,247,0.3);
    color: #c084fc;
    min-width: 18px;
    text-align: center;
  }
  .chevron { font-size: 14px; transition: transform 0.15s; }
  .chevron.open { transform: rotate(90deg); }

  .abs-body {
    padding: 6px 8px 10px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    max-height: 400px;
    overflow-y: auto;
  }

  .abs-item { border-radius: 6px; overflow: hidden; }

  .abs-row {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 6px 8px;
    border: 1px solid rgba(168,85,247,0.15);
    border-radius: 6px;
    background: rgba(168,85,247,0.05);
  }
  .abs-icon { color: #a855f7; font-size: 12px; flex-shrink: 0; }
  .abs-text { flex: 1; min-width: 0; }
  .abs-name { display: block; font-weight: 600; font-size: 11px; color: #d8b4fe; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .abs-desc { display: block; font-size: 10px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .icon-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-size: 11px;
    padding: 2px 5px;
    border-radius: 4px;
    flex-shrink: 0;
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--text); }
  .icon-btn.danger:hover { color: #fca5a5; background: rgba(239,68,68,0.1); }

  .edit-card {
    border: 1px solid rgba(168,85,247,0.3);
    border-radius: 8px;
    background: rgba(168,85,247,0.06);
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .new-card { border-color: rgba(99,102,241,0.4); background: rgba(99,102,241,0.06); }

  .edit-field { display: flex; flex-direction: column; gap: 3px; }
  .field-label { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }
  .edit-field input, .edit-field select, .edit-field textarea {
    font-size: 11px;
    padding: 4px 7px;
    width: 100%;
  }

  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
  .two-col > div { display: flex; flex-direction: column; gap: 3px; }
  .two-col .field-label { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; }

  .edit-actions { display: flex; gap: 6px; justify-content: flex-end; margin-top: 4px; }
  .edit-actions button { font-size: 11px; padding: 4px 10px; }

  .add-abs-btn {
    width: 100%;
    background: rgba(168,85,247,0.08);
    border: 1px dashed rgba(168,85,247,0.3);
    color: #c084fc;
    font-size: 11px;
    padding: 7px;
    border-radius: 6px;
    text-align: center;
  }
  .add-abs-btn:hover { background: rgba(168,85,247,0.15); border-style: solid; }
</style>
