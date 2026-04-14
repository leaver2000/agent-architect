<script lang="ts">
  import { graph, nodesStore, edgesStore } from '$lib/store/graph.svelte';
  import { abstractTypesStore } from '$lib/store/abstractTypes.svelte';
  import { toCanonicalJson } from '$lib/export/toJson';
  import { toLangGraph } from '$lib/export/toLangGraph';
  import { toCrewaiYaml } from '$lib/export/toCrewai';
  import { toNemoclawJson } from '$lib/export/toNemoclaw';

  type Tab = 'json' | 'langgraph' | 'crewai' | 'nemoclaw';

  let { open = $bindable(false) }: { open: boolean } = $props();

  let activeTab = $state<Tab>('json');
  let copied = $state(false);

  const tabs: { id: Tab; label: string; ext: string; lang: string }[] = [
    { id: 'json',      label: 'Canonical JSON', ext: 'json', lang: 'json' },
    { id: 'langgraph', label: 'LangGraph',      ext: 'py',   lang: 'python' },
    { id: 'crewai',    label: 'CrewAI',         ext: 'yaml', lang: 'yaml' },
    { id: 'nemoclaw',  label: 'NemoClaw',       ext: 'json', lang: 'json' },
  ];

  const output = $derived.by(() => {
    const nodes = $nodesStore;
    const edges = $edgesStore;
    const abstractTypes = $abstractTypesStore;
    const { workflowName, workflowDescription } = graph;
    switch (activeTab) {
      case 'json':
        return toCanonicalJson(nodes, edges, workflowName, workflowDescription, abstractTypes);
      case 'langgraph':
        return toLangGraph(nodes, edges, abstractTypes);
      case 'crewai': {
        const { agents, tasks } = toCrewaiYaml(nodes, edges, abstractTypes);
        return `# agents.yaml\n${agents}\n---\n# tasks.yaml\n${tasks}`;
      }
      case 'nemoclaw':
        return toNemoclawJson(nodes, edges, workflowName, abstractTypes);
    }
  });

  function download() {
    const tab = tabs.find((t) => t.id === activeTab)!;
    const blob = new Blob([output], { type: 'text/plain;charset=utf-8' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href     = url;
    a.download = `${graph.workflowName.toLowerCase().replace(/\s+/g, '_')}.${tab.ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copy() {
    await navigator.clipboard.writeText(output);
    copied = true;
    setTimeout(() => (copied = false), 2000);
  }
</script>

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events a11y_interactive_supports_focus -->
  <div
    class="overlay"
    role="dialog"
    aria-modal="true"
    aria-label="Export workflow"
    tabindex="-1"
    onclick={(e) => e.target === e.currentTarget && (open = false)}
    onkeydown={(e) => e.key === 'Escape' && (open = false)}
  >
    <div class="modal panel-glass">
      <div class="modal-header">
        <h2>Export Workflow</h2>
        <button class="icon-btn" onclick={() => (open = false)} aria-label="Close">✕</button>
      </div>

      <div class="tabs">
        {#each tabs as tab}
          <button
            class="tab-btn"
            class:active={activeTab === tab.id}
            onclick={() => (activeTab = tab.id)}
          >
            {tab.label}
          </button>
        {/each}
      </div>

      <div class="code-area">
        <pre><code>{output}</code></pre>
      </div>

      <div class="modal-footer">
        <span class="lines-count">{output.split('\n').length} lines</span>
        <div class="footer-actions">
          <button onclick={copy}>{copied ? '✓ Copied!' : 'Copy'}</button>
          <button class="primary" onclick={download}>Download .{tabs.find((t) => t.id === activeTab)?.ext}</button>
        </div>
      </div>
    </div>
  </div>
{/if}

<style>
  .overlay {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    backdrop-filter: blur(4px);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .modal {
    width: min(860px, 92vw);
    height: min(680px, 88vh);
    border-radius: 12px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    box-shadow: 0 24px 64px rgba(0,0,0,0.6);
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 16px 20px;
    border-bottom: 1px solid var(--border);
  }
  h2 { font-size: 15px; font-weight: 700; color: var(--text-strong); margin: 0; }

  .icon-btn {
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-size: 14px;
    padding: 4px 8px;
    border-radius: 6px;
  }
  .icon-btn:hover { background: var(--surface-2); color: var(--text); }

  .tabs {
    display: flex;
    gap: 2px;
    padding: 8px 12px;
    border-bottom: 1px solid var(--border);
    background: var(--surface);
  }
  .tab-btn {
    padding: 5px 14px;
    font-size: 12px;
    border-radius: 6px;
    border: 1px solid transparent;
    background: transparent;
    color: var(--text-muted);
  }
  .tab-btn:hover  { background: var(--surface-2); color: var(--text); }
  .tab-btn.active { background: rgba(59,130,246,0.15); border-color: rgba(59,130,246,0.4); color: #93c5fd; }

  .code-area {
    flex: 1;
    overflow: auto;
    padding: 0;
    background: #0d1117;
  }
  pre {
    margin: 0;
    padding: 16px 20px;
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-size: 12px;
    line-height: 1.6;
    color: #c9d1d9;
    white-space: pre;
  }

  .modal-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 20px;
    border-top: 1px solid var(--border);
    background: var(--surface);
  }
  .lines-count { font-size: 11px; color: var(--text-muted); }
  .footer-actions { display: flex; gap: 8px; }
</style>
