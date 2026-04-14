<script lang="ts">
  import { fly } from 'svelte/transition';
  import {
    graph, nodesStore,
    updateNodeConfig, selectNode, removeNode,
    updateClusterConfig, updateClusterTier, addClusterTier, removeClusterTier, moveClusterTier,
    setAgentExtendsId,
  } from '$lib/store/graph.svelte';
  import { abstractTypesStore } from '$lib/store/abstractTypes.svelte';
  import type { AgentConfig, ToolConfig, DecisionConfig, IOConfig, ClusterConfig, ClusterTier, AgentNodeData } from '$lib/export/types';

  const MODELS = [
    'claude-opus-4-6',
    'claude-sonnet-4-6',
    'claude-haiku-4-5-20251001',
    'gpt-4o',
    'gpt-4-turbo',
    'gemini-2.0-flash',
    'llama-3.3-70b',
  ];

  const CLUSTER_VARIANTS = ['enterprise', 'integration', 'monitoring', 'custom'] as const;

  // Reactive: auto-subscribes to both stores
  let node = $derived($nodesStore.find((n) => n.id === graph.selectedId) ?? null);

  function close() { selectNode(null); }
  function deleteNode() { if (node) removeNode(node.id); }

  // ─── Agent tools helper ──────────────────────────────────────────
  let toolInput = $state('');
  function addTool() {
    if (!toolInput.trim() || !node || node.data.type !== 'agent') return;
    const cfg = node.data.config as AgentConfig;
    updateNodeConfig(node.id, { tools: [...cfg.tools, toolInput.trim()] });
    toolInput = '';
  }
  function removeTool(tool: string) {
    if (!node || node.data.type !== 'agent') return;
    const cfg = node.data.config as AgentConfig;
    updateNodeConfig(node.id, { tools: cfg.tools.filter((t) => t !== tool) });
  }

  // ─── Cluster tier tools helper ───────────────────────────────────
  let tierToolInputs = $state<Record<string, string>>({});

  function addTierTool(tierId: string) {
    const val = (tierToolInputs[tierId] ?? '').trim();
    if (!val || !node || node.data.type !== 'cluster') return;
    const tier = (node.data.config as ClusterConfig).tiers.find((t) => t.id === tierId);
    if (!tier) return;
    const tools = [...new Set([...(tier.configOverrides.tools ?? []), val])];
    updateClusterTier(node.id, tierId, { configOverrides: { ...tier.configOverrides, tools } });
    tierToolInputs = { ...tierToolInputs, [tierId]: '' };
  }

  function removeTierTool(tierId: string, tool: string) {
    if (!node || node.data.type !== 'cluster') return;
    const tier = (node.data.config as ClusterConfig).tiers.find((t) => t.id === tierId);
    if (!tier) return;
    const tools = (tier.configOverrides.tools ?? []).filter((t) => t !== tool);
    updateClusterTier(node.id, tierId, { configOverrides: { ...tier.configOverrides, tools } });
  }

  // ─── Tier override field helpers ─────────────────────────────────
  function getTierField(tier: ClusterTier, field: keyof AgentConfig) {
    return (tier.configOverrides as Record<string, unknown>)[field] ?? '';
  }

  function setTierField(tierId: string, field: string, value: unknown) {
    if (!node || node.data.type !== 'cluster') return;
    const tier = (node.data.config as ClusterConfig).tiers.find((t) => t.id === tierId);
    if (!tier) return;
    updateClusterTier(node.id, tierId, {
      configOverrides: { ...tier.configOverrides, [field]: value },
    });
  }

  // Track which tiers have their overrides section open
  let expandedTiers = $state<Record<string, boolean>>({});
</script>

{#if node}
  <aside class="property-panel panel-glass" transition:fly={{ x: 320, duration: 200, opacity: 0.8 }}>
    <div class="panel-header">
      <div class="header-left">
        <span class="node-type-badge" data-type={node.data.type}>{node.data.type}</span>
        <span class="node-id">{node.id}</span>
      </div>
      <button class="icon-btn" onclick={close} aria-label="Close">✕</button>
    </div>

    <div class="panel-body">

      <!-- ═══════════════════ AGENT ═══════════════════════════════ -->
      {#if node.data.type === 'agent'}
        {@const cfg = node.data.config as AgentConfig}
        {@const agentData = node.data as AgentNodeData}

        <!-- Inheritance selector -->
        <div class="field">
          <label for="extends-select">Extends Abstract Type</label>
          <div class="extends-row">
            <select
              id="extends-select"
              value={agentData.extendsId ?? ''}
              onchange={(e) => setAgentExtendsId(node!.id, e.currentTarget.value || null, $abstractTypesStore)}
            >
              <option value="">— None —</option>
              {#each $abstractTypesStore as abs}
                <option value={abs.id}>{abs.name}</option>
              {/each}
            </select>
            {#if agentData.extendsId}
              {@const absName = $abstractTypesStore.find((a) => a.id === agentData.extendsId)?.name}
              {#if absName}
                <span class="extends-pill">⬡ {absName}</span>
              {/if}
            {/if}
          </div>
          {#if $abstractTypesStore.length === 0}
            <span class="hint">Define abstract types in the palette sidebar</span>
          {/if}
        </div>

        <div class="divider"></div>

        <div class="field">
          <label for="role">Name</label>
          <input id="role" type="text" value={cfg.role}
            oninput={(e) => updateNodeConfig(node!.id, { role: e.currentTarget.value })} />
        </div>
        <div class="field">
          <label for="model">Model</label>
          <select id="model" value={cfg.model}
            onchange={(e) => updateNodeConfig(node!.id, { model: e.currentTarget.value })}>
            {#each MODELS as m}<option value={m}>{m}</option>{/each}
          </select>
        </div>
        <div class="field">
          <label for="soul" class="soul-label">
            Soul
            <span class="soul-hint">Who is this agent? Its identity, personality, and purpose.</span>
          </label>
          <textarea id="soul" class="soul-textarea" value={cfg.soul}
            placeholder="e.g. You are an expert research analyst with 20 years of experience…"
            oninput={(e) => updateNodeConfig(node!.id, { soul: e.currentTarget.value })}></textarea>
        </div>
        <div class="field">
          <label for="instructions">System Prompt</label>
          <textarea id="instructions" value={cfg.instructions}
            placeholder="Technical instructions, output format, constraints…"
            oninput={(e) => updateNodeConfig(node!.id, { instructions: e.currentTarget.value })}></textarea>
        </div>
        <div class="field">
          <label for="temperature">Temperature: {cfg.temperature}</label>
          <input id="temperature" type="range" min="0" max="2" step="0.05" value={cfg.temperature}
            oninput={(e) => updateNodeConfig(node!.id, { temperature: parseFloat(e.currentTarget.value) })}
            style="width:100%; accent-color: #3b82f6;" />
        </div>
        <div class="field">
          <label for="max_tokens">Max Tokens</label>
          <input id="max_tokens" type="number" min="256" max="32768" step="256" value={cfg.max_tokens}
            oninput={(e) => updateNodeConfig(node!.id, { max_tokens: parseInt(e.currentTarget.value) })} />
        </div>
        <div class="field">
          <span class="field-label">Tools</span>
          <div class="tool-chips">
            {#each cfg.tools as tool}
              <span class="tool-chip">
                {tool}
                <button class="remove-chip" onclick={() => removeTool(tool)} aria-label="Remove {tool}">×</button>
              </span>
            {/each}
          </div>
          <div class="tool-add-row">
            <input type="text" placeholder="web_search, code_exec…" bind:value={toolInput}
              onkeydown={(e) => e.key === 'Enter' && addTool()} />
            <button onclick={addTool} class="add-btn">Add</button>
          </div>
        </div>

      <!-- ═══════════════════ TOOL ═════════════════════════════════ -->
      {:else if node.data.type === 'tool'}
        {@const cfg = node.data.config as ToolConfig}
        <div class="field">
          <label for="tool_name">Tool Name</label>
          <input id="tool_name" type="text" value={cfg.tool_name}
            oninput={(e) => updateNodeConfig(node!.id, { tool_name: e.currentTarget.value })} />
        </div>
        <div class="field">
          <label for="tool_desc">Description</label>
          <textarea id="tool_desc" value={cfg.description}
            oninput={(e) => updateNodeConfig(node!.id, { description: e.currentTarget.value })}></textarea>
        </div>

      <!-- ═══════════════════ DECISION ══════════════════════════════ -->
      {:else if node.data.type === 'decision'}
        {@const cfg = node.data.config as DecisionConfig}
        <div class="field">
          <label for="condition">Condition Expression</label>
          <textarea id="condition" value={cfg.condition}
            oninput={(e) => updateNodeConfig(node!.id, { condition: e.currentTarget.value })}></textarea>
          <span class="hint">Connect edges from the "true" and "false" source handles. Label each edge with its route value.</span>
        </div>

      <!-- ═══════════════════ START / END ═══════════════════════════ -->
      {:else if node.data.type === 'start' || node.data.type === 'end'}
        {@const cfg = node.data.config as IOConfig}
        <div class="field">
          <label for="io_desc">Description</label>
          <input id="io_desc" type="text" value={cfg.description}
            oninput={(e) => updateNodeConfig(node!.id, { description: e.currentTarget.value })} />
        </div>

      <!-- ═══════════════════ CLUSTER ═══════════════════════════════ -->
      {:else if node.data.type === 'cluster'}
        {@const cfg = node.data.config as ClusterConfig}

        <!-- Identity -->
        <div class="field">
          <label for="cluster-name">Cluster Name</label>
          <input id="cluster-name" type="text" value={cfg.clusterName}
            oninput={(e) => updateClusterConfig(node!.id, { clusterName: e.currentTarget.value })} />
        </div>
        <div class="field">
          <label for="cluster-variant">Variant</label>
          <select id="cluster-variant" value={cfg.variant}
            onchange={(e) => updateClusterConfig(node!.id, { variant: e.currentTarget.value as ClusterConfig['variant'] })}>
            {#each CLUSTER_VARIANTS as v}<option value={v}>{v}</option>{/each}
          </select>
        </div>
        <div class="field">
          <label for="cluster-desc">Description</label>
          <textarea id="cluster-desc" value={cfg.description}
            oninput={(e) => updateClusterConfig(node!.id, { description: e.currentTarget.value })}></textarea>
        </div>

        <div class="divider"></div>

        <!-- Tier editor -->
        <div class="section-label">
          <span>Tiers</span>
          <span class="total-chip">{cfg.tiers.reduce((s, t) => s + t.count, 0)} agents</span>
        </div>

        <div class="tiers-editor">
          {#each cfg.tiers as tier, i (tier.id)}
            <div class="tier-editor-card">
              <!-- Tier header row -->
              <div class="tier-header">
                <div class="tier-move-btns">
                  <button class="move-btn" onclick={() => moveClusterTier(node!.id, tier.id, 'up')}
                    disabled={i === 0} title="Move up">↑</button>
                  <button class="move-btn" onclick={() => moveClusterTier(node!.id, tier.id, 'down')}
                    disabled={i === cfg.tiers.length - 1} title="Move down">↓</button>
                </div>
                <span class="tier-index-badge">T{i}</span>
                <input class="tier-label-input" type="text" value={tier.roleLabel}
                  placeholder="Role label"
                  oninput={(e) => updateClusterTier(node!.id, tier.id, { roleLabel: e.currentTarget.value })} />
                <div class="tier-count-wrap">
                  <span class="count-prefix">×</span>
                  <input class="tier-count-input" type="number" min="1" max="100" value={tier.count}
                    oninput={(e) => updateClusterTier(node!.id, tier.id, { count: Math.max(1, parseInt(e.currentTarget.value) || 1) })} />
                </div>
                <button class="icon-btn danger" onclick={() => removeClusterTier(node!.id, tier.id)}
                  disabled={cfg.tiers.length <= 1} title="Remove tier">✕</button>
              </div>

              <!-- Extends abstract type -->
              <div class="tier-extends">
                <span class="field-label-sm">Extends</span>
                <select class="tier-extends-select" value={tier.extendsId ?? ''}
                  onchange={(e) => updateClusterTier(node!.id, tier.id, { extendsId: e.currentTarget.value || null })}>
                  <option value="">— None —</option>
                  {#each $abstractTypesStore as abs}
                    <option value={abs.id}>{abs.name}</option>
                  {/each}
                </select>
              </div>

              <!-- Config overrides (collapsible) -->
              <button class="toggle-overrides"
                onclick={() => { expandedTiers = { ...expandedTiers, [tier.id]: !expandedTiers[tier.id] }; }}>
                {expandedTiers[tier.id] ? '▾' : '▸'} Config Overrides
                {#if Object.keys(tier.configOverrides).length > 0}
                  <span class="override-count">{Object.keys(tier.configOverrides).length}</span>
                {/if}
              </button>

              {#if expandedTiers[tier.id]}
                <div class="tier-overrides">
                  <div class="override-field">
                    <span class="field-label-sm">Model</span>
                    <select value={getTierField(tier, 'model') as string}
                      onchange={(e) => setTierField(tier.id, 'model', e.currentTarget.value || undefined)}>
                      <option value="">— inherited —</option>
                      {#each MODELS as m}<option value={m}>{m}</option>{/each}
                    </select>
                  </div>
                  <div class="override-field">
                    <span class="field-label-sm">Instructions</span>
                    <textarea rows="2" value={getTierField(tier, 'instructions') as string}
                      oninput={(e) => setTierField(tier.id, 'instructions', e.currentTarget.value || undefined)}></textarea>
                  </div>
                  <div class="override-field two-col">
                    <div>
                      <span class="field-label-sm">Temperature</span>
                      <input type="number" min="0" max="2" step="0.05"
                        value={getTierField(tier, 'temperature') as number}
                        placeholder="inherited"
                        oninput={(e) => setTierField(tier.id, 'temperature', e.currentTarget.value ? parseFloat(e.currentTarget.value) : undefined)} />
                    </div>
                    <div>
                      <span class="field-label-sm">Max Tokens</span>
                      <input type="number" min="256" step="256"
                        value={getTierField(tier, 'max_tokens') as number}
                        placeholder="inherited"
                        oninput={(e) => setTierField(tier.id, 'max_tokens', e.currentTarget.value ? parseInt(e.currentTarget.value) : undefined)} />
                    </div>
                  </div>
                  <div class="override-field">
                    <span class="field-label-sm">Tools</span>
                    <div class="tool-chips">
                      {#each (tier.configOverrides.tools ?? []) as tool}
                        <span class="tool-chip">
                          {tool}
                          <button class="remove-chip" onclick={() => removeTierTool(tier.id, tool)}>×</button>
                        </span>
                      {/each}
                    </div>
                    <div class="tool-add-row">
                      <input type="text" placeholder="tool name"
                        value={tierToolInputs[tier.id] ?? ''}
                        oninput={(e) => { tierToolInputs = { ...tierToolInputs, [tier.id]: e.currentTarget.value }; }}
                        onkeydown={(e) => e.key === 'Enter' && addTierTool(tier.id)} />
                      <button onclick={() => addTierTool(tier.id)} class="add-btn">Add</button>
                    </div>
                  </div>
                </div>
              {/if}
            </div>
          {/each}
        </div>

        <button class="add-tier-btn" onclick={() => addClusterTier(node!.id)}>+ Add Tier</button>

      {/if}
    </div>

    <div class="panel-footer">
      <button class="danger-btn" onclick={deleteNode}>Delete Node</button>
    </div>
  </aside>
{/if}

<style>
  .property-panel {
    width: 300px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    border-left: 1px solid var(--border);
    overflow: hidden;
    z-index: 10;
  }

  .panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 14px;
    border-bottom: 1px solid var(--border);
    gap: 8px;
    flex-shrink: 0;
  }
  .header-left { display: flex; align-items: center; gap: 8px; min-width: 0; }

  .node-type-badge {
    font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 99px;
    text-transform: uppercase; letter-spacing: 0.06em;
  }
  .node-type-badge[data-type="agent"]    { background: rgba(59,130,246,0.15); color: #93c5fd; border: 1px solid rgba(59,130,246,0.3); }
  .node-type-badge[data-type="tool"]     { background: rgba(34,197,94,0.15);  color: #86efac; border: 1px solid rgba(34,197,94,0.3); }
  .node-type-badge[data-type="decision"] { background: rgba(245,158,11,0.15); color: #fcd34d; border: 1px solid rgba(245,158,11,0.3); }
  .node-type-badge[data-type="cluster"]  { background: rgba(245,158,11,0.15); color: #fcd34d; border: 1px solid rgba(245,158,11,0.3); }
  .node-type-badge[data-type="start"],
  .node-type-badge[data-type="end"]      { background: rgba(168,85,247,0.15); color: #d8b4fe; border: 1px solid rgba(168,85,247,0.3); }

  .node-id { font-size: 10px; color: var(--text-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .icon-btn {
    background: transparent; border: none; color: var(--text-muted);
    padding: 2px 6px; font-size: 12px; border-radius: 4px;
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--text); }
  .icon-btn.danger:hover { color: #fca5a5; background: rgba(239,68,68,0.1); }
  .icon-btn:disabled { opacity: 0.3; cursor: not-allowed; }

  .panel-body { flex: 1; overflow-y: auto; padding: 14px; }

  .field { margin-bottom: 12px; }

  .field-label {
    display: block; color: var(--text-muted); font-size: 11px; margin-bottom: 4px;
    text-transform: uppercase; letter-spacing: 0.05em;
  }
  .field-label-sm { display: block; color: var(--text-muted); font-size: 10px; margin-bottom: 3px; text-transform: uppercase; letter-spacing: 0.05em; }

  .hint { display: block; font-size: 10px; color: var(--text-muted); margin-top: 4px; line-height: 1.4; }

  /* Soul field */
  .soul-label { display: flex; flex-direction: column; gap: 2px; }
  .soul-hint { font-size: 10px; color: var(--text-muted); font-weight: 400; text-transform: none; letter-spacing: 0; }
  .soul-textarea {
    min-height: 90px;
    border-color: rgba(168, 85, 247, 0.35) !important;
    color: #c4b5fd !important;
  }
  .soul-textarea:focus { border-color: #a855f7 !important; }

  .divider { height: 1px; background: var(--border); margin: 4px 0 12px; }

  /* Extends row */
  .extends-row { display: flex; align-items: center; gap: 6px; }
  .extends-row select { flex: 1; }
  .extends-pill {
    font-size: 10px; padding: 2px 8px; border-radius: 99px;
    background: rgba(168,85,247,0.12); border: 1px solid rgba(168,85,247,0.3); color: #c084fc;
    white-space: nowrap;
  }

  /* Tool chips */
  .tool-chips { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 6px; }
  .tool-chip {
    display: flex; align-items: center; gap: 4px; font-size: 11px;
    padding: 2px 8px; background: rgba(34,197,94,0.1); border: 1px solid rgba(34,197,94,0.3);
    border-radius: 99px; color: #86efac;
  }
  .remove-chip {
    background: none; border: none; color: #86efac;
    padding: 0; font-size: 13px; line-height: 1; cursor: pointer; opacity: 0.6;
  }
  .remove-chip:hover { opacity: 1; }
  .tool-add-row { display: flex; gap: 6px; }
  .tool-add-row input { flex: 1; }
  .add-btn { flex-shrink: 0; }

  /* Cluster section label */
  .section-label {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 8px;
    font-size: 11px; font-weight: 700; color: var(--text-muted);
    text-transform: uppercase; letter-spacing: 0.07em;
  }
  .total-chip {
    font-size: 10px; padding: 2px 8px; border-radius: 99px;
    background: rgba(245,158,11,0.12); border: 1px solid rgba(245,158,11,0.3); color: #fcd34d;
  }

  /* Tier editor */
  .tiers-editor { display: flex; flex-direction: column; gap: 8px; margin-bottom: 8px; }

  .tier-editor-card {
    border: 1px solid rgba(245,158,11,0.2);
    border-radius: 8px;
    background: rgba(245,158,11,0.04);
    overflow: hidden;
  }

  .tier-header {
    display: flex; align-items: center; gap: 6px; padding: 7px 10px;
    border-bottom: 1px solid rgba(245,158,11,0.1);
  }
  .tier-move-btns { display: flex; flex-direction: column; gap: 1px; }
  .move-btn {
    background: transparent; border: none; color: var(--text-muted);
    font-size: 10px; padding: 0 3px; line-height: 1.4; cursor: pointer; border-radius: 2px;
  }
  .move-btn:hover:not(:disabled) { color: var(--text); background: var(--surface-2); }
  .move-btn:disabled { opacity: 0.25; cursor: not-allowed; }

  .tier-index-badge {
    font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 4px;
    background: rgba(245,158,11,0.15); color: #fcd34d; flex-shrink: 0;
  }
  .tier-label-input {
    flex: 1; font-size: 12px; padding: 3px 6px; min-width: 0;
  }
  .tier-count-wrap { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
  .count-prefix { color: var(--text-muted); font-size: 12px; }
  .tier-count-input { width: 44px; font-size: 12px; padding: 3px 5px; text-align: center; }

  /* Tier extends */
  .tier-extends {
    display: flex; align-items: center; gap: 8px; padding: 6px 10px;
    border-bottom: 1px solid rgba(245,158,11,0.08);
  }
  .tier-extends-select { flex: 1; font-size: 11px; }

  /* Config overrides toggle */
  .toggle-overrides {
    display: flex; align-items: center; gap: 5px;
    width: 100%; background: transparent; border: none;
    color: var(--text-muted); font-size: 11px; padding: 5px 10px;
    cursor: pointer; text-align: left;
  }
  .toggle-overrides:hover { color: var(--text); background: rgba(255,255,255,0.03); }
  .override-count {
    font-size: 10px; padding: 0 5px; border-radius: 99px;
    background: rgba(245,158,11,0.15); color: #fcd34d;
  }

  .tier-overrides {
    padding: 8px 10px;
    display: flex; flex-direction: column; gap: 7px;
    border-top: 1px solid rgba(245,158,11,0.08);
    background: rgba(0,0,0,0.15);
  }
  .override-field { display: flex; flex-direction: column; gap: 3px; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .two-col > div { display: flex; flex-direction: column; gap: 3px; }

  .add-tier-btn {
    width: 100%;
    background: rgba(245,158,11,0.07);
    border: 1px dashed rgba(245,158,11,0.3);
    color: #fcd34d;
    font-size: 11px;
    padding: 7px;
    border-radius: 6px;
    text-align: center;
    margin-bottom: 4px;
  }
  .add-tier-btn:hover { background: rgba(245,158,11,0.14); border-style: solid; }

  /* Footer */
  .panel-footer { padding: 12px 14px; border-top: 1px solid var(--border); flex-shrink: 0; }
  .danger-btn {
    width: 100%; background: rgba(239,68,68,0.1); border-color: rgba(239,68,68,0.3); color: #fca5a5;
  }
  .danger-btn:hover { background: rgba(239,68,68,0.2); border-color: #ef4444; }
</style>
