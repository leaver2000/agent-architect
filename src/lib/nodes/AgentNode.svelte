<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { AgentNodeData } from '$lib/export/types';
  import { updateNodeConfig } from '$lib/store/graph.svelte';

  type $$Props = NodeProps<AgentNodeData>;
  export let data: AgentNodeData;
  export let selected: boolean = false;
  export let id: string;

  let editing = false;

  function enterEdit(e: MouseEvent) {
    e.stopPropagation();
    editing = true;
  }

  function exitEdit() {
    editing = false;
  }

  // Close on pointer-down outside the node element
  function clickOutside(el: HTMLElement) {
    function handle(e: PointerEvent) {
      if (!el.contains(e.target as Node)) exitEdit();
    }
    document.addEventListener('pointerdown', handle, true);
    return { destroy() { document.removeEventListener('pointerdown', handle, true); } };
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="node agent-node"
  class:selected
  class:editing
  ondblclick={!editing ? enterEdit : undefined}
>
  <Handle type="target" position={Position.Left} />

  {#if editing}
    <!-- Edit mode: capture pointer events so SvelteFlow doesn't drag -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="edit-shell"
      use:clickOutside
      onpointerdown={(e) => e.stopPropagation()}
      onclick={(e) => e.stopPropagation()}
    >
      <div class="edit-header">
        <span class="icon">🤖</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input
          class="edit-name"
          value={data.config.role}
          placeholder="Agent name…"
          autofocus
          oninput={(e) => updateNodeConfig(id, { role: e.currentTarget.value })}
          onkeydown={(e) => { e.stopPropagation(); if (e.key === 'Escape') exitEdit(); }}
        />
      </div>

      <div class="edit-model-wrap">
        <span class="edit-field-label">Model</span>
        <input
          class="edit-model"
          list="agent-model-opts"
          value={data.config.model}
          placeholder="claude-sonnet-4-6"
          oninput={(e) => updateNodeConfig(id, { model: e.currentTarget.value })}
          onkeydown={(e) => { e.stopPropagation(); if (e.key === 'Escape') exitEdit(); }}
        />
        <datalist id="agent-model-opts">
          <option value="claude-opus-4-6" />
          <option value="claude-sonnet-4-6" />
          <option value="claude-haiku-4-5-20251001" />
          <option value="gpt-4o" />
          <option value="gpt-4o-mini" />
          <option value="gemini-2.0-flash" />
          <option value="gemini-2.5-pro" />
          <option value="llama-3.3-70b" />
        </datalist>
      </div>

      <div class="edit-soul-wrap">
        <span class="edit-field-label">Soul</span>
        <textarea
          class="edit-soul"
          value={data.config.soul}
          placeholder="Who is this agent? Its identity, personality, purpose…"
          rows="4"
          oninput={(e) => updateNodeConfig(id, { soul: e.currentTarget.value })}
          onkeydown={(e) => { e.stopPropagation(); if (e.key === 'Escape') exitEdit(); }}
        ></textarea>
      </div>

      <div class="edit-footer">
        <span class="edit-hint">Esc · click outside</span>
        <button class="done-btn" onclick={exitEdit}>Done</button>
      </div>
    </div>

  {:else}
    <!-- View mode -->
    <div class="node-header">
      <span class="icon">🤖</span>
      <span class="node-title">{data.config.role || 'Agent'}</span>
      <span class="dblclick-hint" title="Double-click to edit">✎</span>
    </div>

    <div class="node-body">
      <div class="meta-row">
        <span class="chip model">{data.config.model}</span>
        <span class="chip temp">t={data.config.temperature}</span>
      </div>

      {#if data.config.soul}
        <p class="soul-preview">{data.config.soul.slice(0, 80)}{data.config.soul.length > 80 ? '…' : ''}</p>
      {/if}

      {#if data.config.tools.length > 0}
        <div class="tools">
          {#each data.config.tools.slice(0, 3) as tool}
            <span class="tool-badge">{tool}</span>
          {/each}
          {#if data.config.tools.length > 3}
            <span class="tool-badge more">+{data.config.tools.length - 3}</span>
          {/if}
        </div>
      {/if}

      {#if !data.config.soul && data.config.instructions}
        <p class="instructions">{data.config.instructions.slice(0, 60)}{data.config.instructions.length > 60 ? '…' : ''}</p>
      {/if}
    </div>
  {/if}

  <Handle type="source" position={Position.Right} />
</div>

<style>
  .node {
    border: 2px solid #3b82f6;
    border-radius: 10px;
    background: rgba(15, 23, 42, 0.92);
    backdrop-filter: blur(10px);
    min-width: 200px;
    max-width: 260px;
    color: #e2e8f0;
    transition: box-shadow 0.2s, border-color 0.2s, max-width 0.15s;
    font-size: 12px;
    cursor: default;
  }
  .node.selected,
  .node:hover { border-color: #60a5fa; box-shadow: 0 0 0 2px rgba(96,165,250,0.35), 0 0 20px rgba(59,130,246,0.3); }
  .node.editing { max-width: 320px; border-color: #a855f7; box-shadow: 0 0 0 2px rgba(168,85,247,0.4), 0 0 24px rgba(168,85,247,0.25); }

  /* ── View mode ──────────────────────────────────────────────────── */
  .node-header {
    display: flex; align-items: center; gap: 8px;
    padding: 9px 12px;
    border-bottom: 1px solid rgba(59,130,246,0.25);
    background: rgba(59,130,246,0.07);
    border-radius: 8px 8px 0 0;
  }
  .icon { font-size: 14px; }
  .node-title {
    font-weight: 600; font-size: 13px; color: #f0f6fc;
    flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .dblclick-hint { font-size: 11px; color: rgba(148,163,184,0.4); opacity: 0; transition: opacity 0.15s; }
  .node:hover .dblclick-hint { opacity: 1; }

  .node-body { padding: 8px 12px 10px; }
  .meta-row { display: flex; gap: 6px; margin-bottom: 6px; }
  .chip { font-size: 10px; padding: 2px 7px; border-radius: 99px; background: rgba(59,130,246,0.12); border: 1px solid rgba(59,130,246,0.3); color: #93c5fd; }
  .chip.temp { background: rgba(99,102,241,0.12); border-color: rgba(99,102,241,0.3); color: #a5b4fc; }
  .soul-preview { color: #c4b5fd; font-size: 11px; line-height: 1.4; margin: 0 0 6px; font-style: italic; }
  .tools { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
  .tool-badge { font-size: 10px; padding: 1px 6px; border-radius: 4px; background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3); color: #86efac; }
  .tool-badge.more { background: rgba(100,116,139,0.15); border-color: rgba(100,116,139,0.3); color: #94a3b8; }
  .instructions { color: #8b949e; font-size: 11px; line-height: 1.4; margin: 0; }

  /* ── Edit mode ──────────────────────────────────────────────────── */
  .edit-shell {
    display: flex; flex-direction: column; gap: 0;
    border-radius: 8px; overflow: hidden;
  }

  .edit-header {
    display: flex; align-items: center; gap: 8px;
    padding: 9px 12px;
    background: rgba(168,85,247,0.1);
    border-bottom: 1px solid rgba(168,85,247,0.25);
  }

  .edit-name {
    flex: 1;
    font-size: 13px; font-weight: 600; color: #f0f6fc;
    background: transparent;
    border: none; border-bottom: 1px solid rgba(168,85,247,0.5);
    outline: none; padding: 2px 4px;
  }
  .edit-name:focus { border-bottom-color: #a855f7; }

  .edit-model-wrap {
    padding: 8px 12px 0;
    display: flex; flex-direction: column; gap: 4px;
  }
  .edit-model {
    font-size: 11px; color: #93c5fd;
    background: rgba(59,130,246,0.1);
    border: 1px solid rgba(59,130,246,0.3);
    border-radius: 6px; padding: 4px 8px;
    outline: none; width: 100%; box-sizing: border-box;
  }
  .edit-model:focus { border-color: #3b82f6; }

  .edit-soul-wrap {
    padding: 8px 12px 0;
    display: flex; flex-direction: column; gap: 4px;
    background: rgba(168,85,247,0.04);
  }

  .edit-field-label {
    font-size: 10px; font-weight: 600; color: #a855f7;
    text-transform: uppercase; letter-spacing: 0.06em;
  }

  .edit-soul {
    font-size: 11px; line-height: 1.5; color: #e2e8f0;
    background: rgba(0,0,0,0.25);
    border: 1px solid rgba(168,85,247,0.3);
    border-radius: 6px; padding: 6px 8px;
    resize: vertical; outline: none;
    font-family: inherit; width: 100%; box-sizing: border-box;
  }
  .edit-soul:focus { border-color: #a855f7; }

  .edit-footer {
    display: flex; align-items: center; justify-content: space-between;
    padding: 7px 12px;
    border-top: 1px solid rgba(168,85,247,0.15);
    background: rgba(0,0,0,0.2);
  }
  .edit-hint { font-size: 10px; color: rgba(148,163,184,0.5); }
  .done-btn {
    font-size: 11px; padding: 3px 10px;
    background: rgba(168,85,247,0.15); border: 1px solid rgba(168,85,247,0.35);
    color: #d8b4fe; border-radius: 5px; cursor: pointer;
  }
  .done-btn:hover { background: rgba(168,85,247,0.28); }
</style>
