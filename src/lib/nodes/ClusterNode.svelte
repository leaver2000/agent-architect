<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeProps } from '@xyflow/svelte';
  import type { ClusterNodeData, ClusterVariant } from '$lib/export/types';

  type $$Props = NodeProps<ClusterNodeData>;
  export let data: ClusterNodeData;
  export let selected: boolean = false;

  const variantColor: Record<ClusterVariant, string> = {
    enterprise:  '#f59e0b',
    integration: '#06b6d4',
    monitoring:  '#f97316',
    custom:      '#3b82f6',
  };

  const variantIcon: Record<ClusterVariant, string> = {
    enterprise:  '🏢',
    integration: '🔗',
    monitoring:  '📡',
    custom:      '◈',
  };

  // Tier colors by index
  const tierColors = ['#a855f7', '#3b82f6', '#22c55e', '#f59e0b', '#06b6d4', '#f97316'];

  $: accent = variantColor[data.config.variant] ?? '#3b82f6';
  $: totalAgents = data.config.tiers.reduce((sum, t) => sum + Math.max(1, t.count), 0);
</script>

<div class="node cluster-node" class:selected style="--accent: {accent}">
  <Handle type="target" position={Position.Left} />

  <!-- Header -->
  <div class="node-header">
    <span class="cluster-icon">{variantIcon[data.config.variant]}</span>
    <span class="cluster-name">{data.config.clusterName || 'Cluster'}</span>
    <span class="variant-badge" style="color: {accent}; border-color: {accent}40; background: {accent}12">
      {data.config.variant}
    </span>
  </div>

  <!-- Tier hierarchy -->
  <div class="tiers">
    {#each data.config.tiers as tier, i}
      <div class="tier-row">
        {#if i > 0}
          <div class="tier-connector">
            <div class="connector-line" style="border-color: {tierColors[i - 1] ?? '#444'}40"></div>
          </div>
        {/if}
        <div class="tier-card" style="border-left-color: {tierColors[i] ?? '#3b82f6'}">
          <div class="tier-left">
            <span class="tier-dot" style="background: {tierColors[i] ?? '#3b82f6'}"></span>
            <span class="tier-label">{tier.roleLabel}</span>
          </div>
          <div class="tier-right">
            <span class="tier-count">×{Math.max(1, tier.count)}</span>
            {#if tier.extendsId}
              <span class="extends-dot" title="Extends abstract type">⬡</span>
            {/if}
            {#if tier.configOverrides.model}
              <span class="model-chip">{tier.configOverrides.model.split('-').slice(0, 2).join('-')}</span>
            {/if}
          </div>
        </div>
      </div>
    {/each}
  </div>

  <!-- Footer -->
  <div class="cluster-footer">
    <span class="total-count">{totalAgents} agents total</span>
    {#if data.config.description}
      <span class="cluster-desc">{data.config.description.slice(0, 40)}{data.config.description.length > 40 ? '…' : ''}</span>
    {/if}
  </div>

  <Handle type="source" position={Position.Right} />
</div>

<style>
  .node {
    border: 2px solid var(--accent, #3b82f6);
    border-radius: 12px;
    background: rgba(13, 17, 23, 0.94);
    backdrop-filter: blur(12px);
    min-width: 260px;
    max-width: 320px;
    color: #e2e8f0;
    font-size: 12px;
    transition: box-shadow 0.2s, border-color 0.2s;
  }
  .node.selected,
  .node:hover {
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 50%, transparent),
                0 0 24px color-mix(in srgb, var(--accent) 25%, transparent);
  }

  /* Header */
  .node-header {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 13px 8px;
    border-bottom: 1px solid color-mix(in srgb, var(--accent) 20%, transparent);
    background: color-mix(in srgb, var(--accent) 6%, transparent);
    border-radius: 10px 10px 0 0;
  }
  .cluster-icon { font-size: 15px; }
  .cluster-name {
    flex: 1;
    font-weight: 700;
    font-size: 13px;
    color: #f0f6fc;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .variant-badge {
    font-size: 9px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    padding: 2px 6px;
    border-radius: 99px;
    border: 1px solid;
    white-space: nowrap;
  }

  /* Tiers */
  .tiers {
    padding: 8px 10px 4px;
    display: flex;
    flex-direction: column;
  }

  .tier-row { display: flex; flex-direction: column; }

  .tier-connector {
    display: flex;
    justify-content: flex-start;
    padding-left: 17px;
    height: 10px;
  }
  .connector-line {
    width: 0;
    height: 100%;
    border-left: 2px dashed;
    opacity: 0.5;
  }

  .tier-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 8px 5px 10px;
    border-left: 3px solid;
    border-radius: 0 6px 6px 0;
    background: rgba(255,255,255,0.03);
    gap: 6px;
    transition: background 0.15s;
  }
  .tier-card:hover { background: rgba(255,255,255,0.06); }

  .tier-left { display: flex; align-items: center; gap: 6px; min-width: 0; }
  .tier-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    flex-shrink: 0;
  }
  .tier-label {
    font-weight: 500;
    color: #c9d1d9;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 12px;
  }

  .tier-right { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
  .tier-count {
    font-weight: 700;
    color: #8b949e;
    font-size: 11px;
    min-width: 20px;
    text-align: right;
  }
  .extends-dot {
    font-size: 10px;
    color: #a855f7;
    opacity: 0.8;
    cursor: default;
  }
  .model-chip {
    font-size: 9px;
    padding: 1px 5px;
    border-radius: 4px;
    background: rgba(59,130,246,0.12);
    border: 1px solid rgba(59,130,246,0.25);
    color: #93c5fd;
    white-space: nowrap;
  }

  /* Footer */
  .cluster-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 13px 9px;
    border-top: 1px solid rgba(255,255,255,0.05);
  }
  .total-count {
    font-size: 10px;
    color: var(--accent, #3b82f6);
    font-weight: 600;
  }
  .cluster-desc {
    font-size: 10px;
    color: #8b949e;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
    text-align: right;
  }
</style>
