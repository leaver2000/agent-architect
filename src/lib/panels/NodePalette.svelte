<script lang="ts">
  import type { NodeData } from '$lib/export/types';
  import AbstractTypesPanel from './AbstractTypesPanel.svelte';

  const items: { type: NodeData['type']; label: string; icon: string; desc: string; color: string }[] = [
    { type: 'start',    label: 'Start',    icon: '▶',  desc: 'Entry point',       color: '#a855f7' },
    { type: 'agent',    label: 'Agent',    icon: '🤖', desc: 'LLM agent',         color: '#3b82f6' },
    { type: 'cluster',  label: 'Cluster',  icon: '◈',  desc: 'Agent cluster',     color: '#f59e0b' },
    { type: 'tool',     label: 'Tool',     icon: '🔧', desc: 'External tool',     color: '#22c55e' },
    { type: 'decision', label: 'Decision', icon: '⬡',  desc: 'Conditional route', color: '#f59e0b' },
    { type: 'end',      label: 'End',      icon: '⏹',  desc: 'Exit point',        color: '#a855f7' },
  ];

  function onDragStart(event: DragEvent, type: NodeData['type']) {
    if (!event.dataTransfer) return;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('application/agentarchitect', type);
  }
</script>

<aside class="palette panel-glass">
  <div class="palette-header">
    <span class="palette-title">Nodes</span>
    <span class="palette-hint">drag to canvas</span>
  </div>

  <div class="palette-list">
    {#each items as item}
      <div
        class="palette-item"
        draggable="true"
        role="button"
        tabindex="0"
        aria-label="Drag {item.label} node"
        style="--accent: {item.color}"
        ondragstart={(e) => onDragStart(e, item.type)}
        onkeydown={(e) => e.key === 'Enter' && e.currentTarget.dispatchEvent(new DragEvent('dragstart'))}
      >
        <span class="item-icon">{item.icon}</span>
        <div class="item-text">
          <span class="item-label">{item.label}</span>
          <span class="item-desc">{item.desc}</span>
        </div>
        <span class="drag-handle">⋮⋮</span>
      </div>
    {/each}
  </div>

  <div class="palette-footer">
    <span class="tip">Connect nodes by dragging between handles</span>
  </div>

  <!-- Abstract type library -->
  <AbstractTypesPanel />
</aside>

<style>
  .palette {
    width: 200px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    border-right: 1px solid var(--border);
    background: var(--surface-glass);
    backdrop-filter: blur(14px);
    z-index: 10;
    overflow-y: auto;
    overflow-x: hidden;
  }

  .palette-header {
    padding: 14px 14px 10px;
    border-bottom: 1px solid var(--border);
    display: flex;
    align-items: baseline;
    gap: 8px;
    flex-shrink: 0;
  }
  .palette-title {
    font-weight: 700;
    font-size: 12px;
    color: var(--text-strong);
    text-transform: uppercase;
    letter-spacing: 0.08em;
  }
  .palette-hint { font-size: 10px; color: var(--text-muted); }

  .palette-list {
    padding: 10px 8px;
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex-shrink: 0;
  }

  .palette-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 9px;
    border-radius: 8px;
    border: 1px solid transparent;
    background: rgba(255,255,255,0.02);
    cursor: grab;
    user-select: none;
    transition: background 0.15s, border-color 0.15s, box-shadow 0.15s;
  }
  .palette-item:hover {
    background: rgba(255,255,255,0.05);
    border-color: var(--accent, var(--border));
    box-shadow: 0 0 8px color-mix(in srgb, var(--accent, #3b82f6) 30%, transparent);
  }
  .palette-item:active { cursor: grabbing; }

  .item-icon { font-size: 16px; width: 22px; text-align: center; flex-shrink: 0; }
  .item-text { flex: 1; min-width: 0; }
  .item-label { display: block; font-size: 12px; font-weight: 600; color: var(--text-strong); }
  .item-desc  { display: block; font-size: 10px; color: var(--text-muted); }
  .drag-handle { font-size: 10px; color: var(--text-muted); opacity: 0; transition: opacity 0.15s; }
  .palette-item:hover .drag-handle { opacity: 1; }

  .palette-footer {
    padding: 10px 14px;
    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    flex-shrink: 0;
  }
  .tip { font-size: 10px; color: var(--text-muted); line-height: 1.4; }
</style>
