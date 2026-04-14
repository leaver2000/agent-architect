<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { StartNodeData } from '$lib/export/types';

  type $$Props = NodeProps<StartNodeData>;
  export let data: StartNodeData;
  export let selected: boolean = false;
</script>

<div class="node start-node" class:selected>
  <Handle type="source" position={Position.Right} />
  <div class="inner">
    <span class="icon">▶</span>
    <span class="label">Start</span>
  </div>
  {#if data.config.description}
    <div class="desc">{data.config.description}</div>
  {/if}
</div>

<style>
  .node {
    border: 2px solid var(--node-io, #a855f7);
    border-radius: 24px;
    background: rgba(168, 85, 247, 0.08);
    backdrop-filter: blur(8px);
    min-width: 110px;
    color: #e2e8f0;
    transition: box-shadow 0.2s;
  }
  .node.selected,
  .node:hover {
    box-shadow: 0 0 0 2px #c084fc, 0 0 18px rgba(168, 85, 247, 0.4);
  }
  .inner {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 10px 16px;
  }
  .icon { font-size: 12px; color: #c084fc; }
  .label { font-weight: 600; font-size: 13px; color: #e2e8f0; }
  .desc {
    font-size: 10px;
    color: #8b949e;
    padding: 0 12px 8px;
    text-align: center;
  }
</style>
