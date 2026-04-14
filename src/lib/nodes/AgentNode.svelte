<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { AgentNodeData } from '$lib/export/types';

  type $$Props = NodeProps<AgentNodeData>;
  export let data: AgentNodeData;
  export let selected: boolean = false;
</script>

<div class="node agent-node" class:selected>
  <Handle type="target" position={Position.Left} />

  <div class="node-header">
    <span class="icon">🤖</span>
    <span class="node-title">{data.config.role || 'Agent'}</span>
  </div>

  <div class="node-body">
    <div class="meta-row">
      <span class="chip model">{data.config.model}</span>
      <span class="chip temp">t={data.config.temperature}</span>
    </div>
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
    {#if data.config.instructions}
      <p class="instructions">{data.config.instructions.slice(0, 60)}{data.config.instructions.length > 60 ? '…' : ''}</p>
    {/if}
  </div>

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
    transition: box-shadow 0.2s, border-color 0.2s;
    font-size: 12px;
  }
  .node.selected,
  .node:hover {
    border-color: #60a5fa;
    box-shadow: 0 0 0 2px rgba(96, 165, 250, 0.35), 0 0 20px rgba(59, 130, 246, 0.3);
  }
  .node-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 12px;
    border-bottom: 1px solid rgba(59, 130, 246, 0.25);
    background: rgba(59, 130, 246, 0.07);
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
  .meta-row { display: flex; gap: 6px; margin-bottom: 6px; }
  .chip {
    font-size: 10px;
    padding: 2px 7px;
    border-radius: 99px;
    background: rgba(59, 130, 246, 0.12);
    border: 1px solid rgba(59, 130, 246, 0.3);
    color: #93c5fd;
  }
  .chip.temp { background: rgba(99, 102, 241, 0.12); border-color: rgba(99,102,241,0.3); color: #a5b4fc; }
  .tools { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px; }
  .tool-badge {
    font-size: 10px;
    padding: 1px 6px;
    border-radius: 4px;
    background: rgba(34, 197, 94, 0.1);
    border: 1px solid rgba(34, 197, 94, 0.3);
    color: #86efac;
  }
  .tool-badge.more { background: rgba(100,116,139,0.15); border-color: rgba(100,116,139,0.3); color: #94a3b8; }
  .instructions {
    color: #8b949e;
    font-size: 11px;
    line-height: 1.4;
    margin: 0;
  }
</style>
