<script lang="ts">
  import { onMount } from 'svelte';
  import { useSvelteFlow } from '@xyflow/svelte';
  import { setDropHandler } from './dropBridge';
  import { addNode } from '$lib/store/graph.svelte';
  import type { NodeData } from '$lib/export/types';

  const { screenToFlowPosition } = useSvelteFlow();

  onMount(() => {
    setDropHandler((event: DragEvent) => {
      event.preventDefault();
      const nodeType = event.dataTransfer?.getData('application/agentarchitect') as NodeData['type'];
      if (!nodeType) return;

      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      addNode(nodeType, position);
    });
  });
</script>
