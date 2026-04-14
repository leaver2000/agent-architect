<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { ToolNodeData } from '$lib/export/types';
  import { updateNodeConfig } from '$lib/store/graph.svelte';

  type $$Props = NodeProps<ToolNodeData>;
  export let data: ToolNodeData;
  export let selected: boolean = false;
  export let id: string;

  let editing = false;

  function enterEdit(e: MouseEvent) {
    e.stopPropagation();
    editing = true;
  }

  function exitEdit() { editing = false; }

  function clickOutside(el: HTMLElement) {
    function handle(e: PointerEvent) {
      if (!el.contains(e.target as Node)) exitEdit();
    }
    document.addEventListener('pointerdown', handle, true);
    return { destroy() { document.removeEventListener('pointerdown', handle, true); } };
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="node tool-node" class:selected class:editing ondblclick={!editing ? enterEdit : undefined}>
  <Handle type="target" position={Position.Left} />

  {#if editing}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="edit-shell" use:clickOutside onpointerdown={(e) => e.stopPropagation()} onclick={(e) => e.stopPropagation()}>
      <div class="edit-header">
        <span class="icon">🔧</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input
          class="edit-name"
          value={data.config.tool_name}
          placeholder="tool_name…"
          autofocus
          oninput={(e) => updateNodeConfig(id, { tool_name: e.currentTarget.value })}
          onkeydown={(e) => { e.stopPropagation(); if (e.key === 'Escape') exitEdit(); }}
        />
      </div>
      <div class="edit-desc-wrap">
        <span class="edit-field-label">Description</span>
        <textarea
          class="edit-desc"
          value={data.config.description}
          placeholder="What does this tool do?"
          rows="4"
          oninput={(e) => updateNodeConfig(id, { description: e.currentTarget.value })}
          onkeydown={(e) => { e.stopPropagation(); if (e.key === 'Escape') exitEdit(); }}
        ></textarea>
      </div>
      <div class="edit-footer">
        <span class="edit-hint">Esc · click outside</span>
        <button class="done-btn" onclick={exitEdit}>Done</button>
      </div>
    </div>

  {:else}
    <div class="node-header">
      <span class="icon">🔧</span>
      <span class="node-title">{data.config.tool_name || 'Tool'}</span>
      <span class="dblclick-hint" title="Double-click to edit">✎</span>
    </div>
    <div class="node-body">
      {#if data.config.description}
        <p class="desc">{data.config.description.slice(0, 80)}{data.config.description.length > 80 ? '…' : ''}</p>
      {/if}
      {#if Object.keys(data.config.parameters).length > 0}
        <div class="params">
          <span class="param-label">params:</span>
          {#each Object.keys(data.config.parameters).slice(0, 3) as key}
            <span class="param-badge">{key}</span>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  <Handle type="source" position={Position.Right} />
</div>

<style>
  .node {
    border: 2px solid #22c55e; border-radius: 10px;
    background: rgba(15,23,42,0.92); backdrop-filter: blur(10px);
    min-width: 180px; max-width: 240px; color: #e2e8f0;
    transition: box-shadow 0.2s, border-color 0.2s, max-width 0.15s; font-size: 12px;
  }
  .node.selected, .node:hover { border-color: #4ade80; box-shadow: 0 0 0 2px rgba(74,222,128,0.35), 0 0 20px rgba(34,197,94,0.3); }
  .node.editing { max-width: 300px; border-color: #4ade80; box-shadow: 0 0 0 2px rgba(74,222,128,0.4), 0 0 24px rgba(34,197,94,0.25); }

  .node-header { display: flex; align-items: center; gap: 8px; padding: 9px 12px; border-bottom: 1px solid rgba(34,197,94,0.25); background: rgba(34,197,94,0.07); border-radius: 8px 8px 0 0; }
  .icon { font-size: 14px; }
  .node-title { font-weight: 600; font-size: 13px; color: #f0f6fc; flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .dblclick-hint { font-size: 11px; color: rgba(148,163,184,0.4); opacity: 0; transition: opacity 0.15s; }
  .node:hover .dblclick-hint { opacity: 1; }

  .node-body { padding: 8px 12px 10px; }
  .desc { color: #8b949e; font-size: 11px; line-height: 1.4; margin: 0 0 6px; }
  .params { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .param-label { font-size: 10px; color: #64748b; }
  .param-badge { font-size: 10px; padding: 1px 6px; border-radius: 4px; background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3); color: #86efac; }

  /* Edit mode */
  .edit-shell { display: flex; flex-direction: column; border-radius: 8px; overflow: hidden; }
  .edit-header { display: flex; align-items: center; gap: 8px; padding: 9px 12px; background: rgba(34,197,94,0.08); border-bottom: 1px solid rgba(34,197,94,0.2); }
  .edit-name { flex: 1; font-size: 13px; font-weight: 600; color: #f0f6fc; background: transparent; border: none; border-bottom: 1px solid rgba(34,197,94,0.5); outline: none; padding: 2px 4px; }
  .edit-name:focus { border-bottom-color: #22c55e; }
  .edit-desc-wrap { padding: 10px 12px; display: flex; flex-direction: column; gap: 4px; background: rgba(34,197,94,0.03); }
  .edit-field-label { font-size: 10px; font-weight: 600; color: #22c55e; text-transform: uppercase; letter-spacing: 0.06em; }
  .edit-desc { font-size: 11px; line-height: 1.5; color: #e2e8f0; background: rgba(0,0,0,0.25); border: 1px solid rgba(34,197,94,0.3); border-radius: 6px; padding: 6px 8px; resize: vertical; outline: none; font-family: inherit; width: 100%; box-sizing: border-box; }
  .edit-desc:focus { border-color: #22c55e; }
  .edit-footer { display: flex; align-items: center; justify-content: space-between; padding: 7px 12px; border-top: 1px solid rgba(34,197,94,0.15); background: rgba(0,0,0,0.2); }
  .edit-hint { font-size: 10px; color: rgba(148,163,184,0.5); }
  .done-btn { font-size: 11px; padding: 3px 10px; background: rgba(34,197,94,0.12); border: 1px solid rgba(34,197,94,0.35); color: #86efac; border-radius: 5px; cursor: pointer; }
  .done-btn:hover { background: rgba(34,197,94,0.25); }
</style>
