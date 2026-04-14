<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { DecisionNodeData } from '$lib/export/types';
  import { updateNodeConfig } from '$lib/store/graph.svelte';

  type $$Props = NodeProps<DecisionNodeData>;
  export let data: DecisionNodeData;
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
<div class="node decision-node" class:selected class:editing ondblclick={!editing ? enterEdit : undefined}>
  <Handle type="target" position={Position.Left} />

  {#if editing}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="edit-shell" use:clickOutside onpointerdown={(e) => e.stopPropagation()} onclick={(e) => e.stopPropagation()}>
      <div class="edit-header">
        <span class="diamond-sm">⬡</span>
        <span class="edit-title">Decision Condition</span>
      </div>
      <div class="edit-body">
        <!-- svelte-ignore a11y_autofocus -->
        <textarea
          class="edit-condition"
          value={data.config.condition}
          placeholder="e.g. result.confidence > 0.8"
          rows="4"
          autofocus
          oninput={(e) => updateNodeConfig(id, { condition: e.currentTarget.value })}
          onkeydown={(e) => { e.stopPropagation(); if (e.key === 'Escape') exitEdit(); }}
        ></textarea>
      </div>
      <div class="edit-footer">
        <span class="edit-hint">Esc · click outside</span>
        <button class="done-btn" onclick={exitEdit}>Done</button>
      </div>
    </div>

  {:else}
    <div class="diamond-wrap">
      <div class="diamond">
        <span class="icon">⬡</span>
      </div>
    </div>
    <div class="node-body">
      <div class="label">Decision</div>
      <code class="condition">{data.config.condition || 'condition'}</code>
      <span class="dblclick-hint" title="Double-click to edit">✎ edit</span>
    </div>
    <Handle type="source" position={Position.Right} id="true"  style="top: 30%;" />
    <Handle type="source" position={Position.Right} id="false" style="top: 70%;" />
  {/if}

  {#if editing}
    <Handle type="source" position={Position.Right} id="true"  style="top: 30%;" />
    <Handle type="source" position={Position.Right} id="false" style="top: 70%;" />
  {/if}
</div>

<style>
  .node {
    border: 2px solid #f59e0b; border-radius: 10px;
    background: rgba(15,23,42,0.92); backdrop-filter: blur(10px);
    min-width: 160px; color: #e2e8f0;
    transition: box-shadow 0.2s, border-color 0.2s; font-size: 12px;
  }
  .node.selected, .node:hover { border-color: #fbbf24; box-shadow: 0 0 0 2px rgba(251,191,36,0.35), 0 0 20px rgba(245,158,11,0.3); }
  .node.editing { border-color: #fbbf24; box-shadow: 0 0 0 2px rgba(251,191,36,0.4), 0 0 24px rgba(245,158,11,0.25); }

  /* View mode */
  .diamond-wrap { display: flex; justify-content: center; padding: 10px 12px 4px; }
  .diamond { width: 36px; height: 36px; background: rgba(245,158,11,0.15); border: 1px solid rgba(245,158,11,0.4); transform: rotate(45deg); display: flex; align-items: center; justify-content: center; border-radius: 4px; }
  .icon { transform: rotate(-45deg); font-size: 16px; }
  .node-body { padding: 4px 12px 10px; text-align: center; }
  .label { font-weight: 600; font-size: 12px; color: #fbbf24; margin-bottom: 4px; }
  .condition { display: block; font-size: 10px; color: #8b949e; background: rgba(245,158,11,0.06); border: 1px solid rgba(245,158,11,0.2); border-radius: 4px; padding: 2px 6px; word-break: break-all; }
  .dblclick-hint { display: block; margin-top: 5px; font-size: 10px; color: rgba(148,163,184,0.4); opacity: 0; transition: opacity 0.15s; }
  .node:hover .dblclick-hint { opacity: 1; }

  /* Edit mode */
  .edit-shell { display: flex; flex-direction: column; border-radius: 8px; overflow: hidden; min-width: 220px; }
  .edit-header { display: flex; align-items: center; gap: 8px; padding: 9px 12px; background: rgba(245,158,11,0.08); border-bottom: 1px solid rgba(245,158,11,0.2); }
  .diamond-sm { font-size: 16px; color: #fbbf24; }
  .edit-title { font-size: 12px; font-weight: 600; color: #fbbf24; }
  .edit-body { padding: 10px 12px; background: rgba(245,158,11,0.03); }
  .edit-condition { font-size: 11px; font-family: monospace; line-height: 1.5; color: #e2e8f0; background: rgba(0,0,0,0.25); border: 1px solid rgba(245,158,11,0.3); border-radius: 6px; padding: 6px 8px; resize: vertical; outline: none; width: 100%; box-sizing: border-box; }
  .edit-condition:focus { border-color: #f59e0b; }
  .edit-footer { display: flex; align-items: center; justify-content: space-between; padding: 7px 12px; border-top: 1px solid rgba(245,158,11,0.15); background: rgba(0,0,0,0.2); }
  .edit-hint { font-size: 10px; color: rgba(148,163,184,0.5); }
  .done-btn { font-size: 11px; padding: 3px 10px; background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.35); color: #fcd34d; border-radius: 5px; cursor: pointer; }
  .done-btn:hover { background: rgba(245,158,11,0.25); }
</style>
