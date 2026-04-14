<script lang="ts">
  import { onMount } from 'svelte';
  import TopBar from '$lib/components/TopBar.svelte';
  import NodePalette from '$lib/panels/NodePalette.svelte';
  import PropertyPanel from '$lib/panels/PropertyPanel.svelte';
  import AgentCanvas from '$lib/canvas/AgentCanvas.svelte';
  import { loadAbstractTypes } from '$lib/store/abstractTypes.svelte';
  import { newWorkflow, loadWorkflow, undo, redo, graph } from '$lib/store/graph.svelte';
  import { getAllWorkflows } from '$lib/db/workflows';

  onMount(async () => {
    // Load abstract types from IndexedDB
    await loadAbstractTypes();

    // Load the most recently updated workflow, or create one if none exist
    const workflows = await getAllWorkflows();
    if (workflows.length > 0) {
      await loadWorkflow(workflows[0].id);  // already sorted by updatedAt desc
    } else {
      await newWorkflow();
    }
  });

  // Global keyboard shortcuts
  function handleKeydown(e: KeyboardEvent) {
    const target = e.target as HTMLElement;
    // Don't fire inside inputs / textareas
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if (
      (e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))
    ) {
      e.preventDefault();
      redo();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="app-shell">
  <TopBar />
  <div class="workspace">
    <NodePalette />
    <main class="canvas-area">
      <AgentCanvas />
    </main>
    <PropertyPanel />
  </div>
</div>

<style>
  .app-shell {
    height: 100vh;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    overflow: hidden;
  }
  .workspace {
    flex: 1;
    display: flex;
    min-height: 0;
    overflow: hidden;
  }
  .canvas-area {
    flex: 1;
    min-width: 0;
    position: relative;
  }
</style>
