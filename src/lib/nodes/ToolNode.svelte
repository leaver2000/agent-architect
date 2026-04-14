<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { ToolNodeData } from '$lib/export/types';

  type $$Props = NodeProps<ToolNodeData>;
  export let data: ToolNodeData;
  export let selected: boolean = false;
</script>

<div class="node tool-node" class:selected>
  <Handle type="target" position={Position.Left} />

  <div class="node-header">
    <span class="icon">🔧</span>
    <span class="node-title">{data.config.tool_name || 'Tool'}</span>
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

  <Handle type="source" position={Position.Right} />
</div>

<style>
  .node {
    border: 2px solid #22c55e;
    border-radius: 10px;
    background: rgba(15, 23, 42, 0.92);
    backdrop-filter: blur(10px);
    min-width: 180px;
    max-width: 240px;
    color: #e2e8f0;
    transition: box-shadow 0.2s, border-color 0.2s;
    font-size: 12px;
  }
  .node.selected,
  .node:hover {
    border-color: #4ade80;
    box-shadow: 0 0 0 2px rgba(74, 222, 128, 0.35), 0 0 20px rgba(34, 197, 94, 0.3);
  }
  .node-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 12px;
    border-bottom: 1px solid rgba(34, 197, 94, 0.25);
    background: rgba(34, 197, 94, 0.07);
    border-radius: 8px 8px 0 0;
  }
  .icon { font-size: 14px; }
  .node-title {
    font-weight: 600;
    font-size: 13px;
    color: #f0f6fc;
    flex: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .node-body { padding: 8px 12px 10px; }
  .desc { color: #8b949e; font-size: 11px; line-height: 1.4; margin: 0 0 6px; }
  .params { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .param-label { font-size: 10px; color: #64748b; }
  .param-badge {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(34, 197, 94, 0.1);
    border: 1px solid rgba(34, 197, 94, 0.3);
    color: #86efac;
  }
</style>
