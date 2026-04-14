<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { DecisionNodeData } from '$lib/export/types';

  type $$Props = NodeProps<DecisionNodeData>;
  export let data: DecisionNodeData;
  export let selected: boolean = false;
</script>

<div class="node decision-node" class:selected>
  <Handle type="target" position={Position.Left} />

  <div class="diamond-wrap">
    <div class="diamond">
      <span class="icon">⬡</span>
    </div>
  </div>

  <div class="node-body">
    <div class="label">Decision</div>
    <code class="condition">{data.config.condition || 'condition'}</code>
  </div>

  <!-- two outputs: true (top-right) and false (bottom-right) -->
  <Handle type="source" position={Position.Right} id="true"  style="top: 30%;" />
  <Handle type="source" position={Position.Right} id="false" style="top: 70%;" />
</div>

<style>
  .node {
    border: 2px solid #f59e0b;
    border-radius: 10px;
    background: rgba(15, 23, 42, 0.92);
    backdrop-filter: blur(10px);
    min-width: 160px;
    color: #e2e8f0;
    transition: box-shadow 0.2s, border-color 0.2s;
    font-size: 12px;
  }
  .node.selected,
  .node:hover {
    border-color: #fbbf24;
    box-shadow: 0 0 0 2px rgba(251, 191, 36, 0.35), 0 0 20px rgba(245, 158, 11, 0.3);
  }
  .diamond-wrap {
    display: flex;
    justify-content: center;
    padding: 10px 12px 4px;
  }
  .diamond {
    width: 36px;
    height: 36px;
    background: rgba(245, 158, 11, 0.15);
    border: 1px solid rgba(245, 158, 11, 0.4);
    transform: rotate(45deg);
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
  }
  .icon { transform: rotate(-45deg); font-size: 16px; }
  .node-body { padding: 4px 12px 10px; text-align: center; }
  .label { font-weight: 600; font-size: 12px; color: #fbbf24; margin-bottom: 4px; }
  .condition {
    display: block;
    font-size: 10px;
    color: #8b949e;
    background: rgba(245, 158, 11, 0.06);
    border: 1px solid rgba(245, 158, 11, 0.2);
    border-radius: 4px;
    padding: 2px 6px;
    word-break: break-all;
  }
</style>
