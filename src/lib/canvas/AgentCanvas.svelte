<script lang="ts">
  import {
    SvelteFlow,
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    addEdge,
    type Connection,
  } from '@xyflow/svelte';
  import '@xyflow/svelte/dist/style.css';

  import { graph, nodesStore, edgesStore, selectNode, onEdgeAdded } from '$lib/store/graph.svelte';
  import { callDropHandler } from './dropBridge';
  import CanvasInner  from './CanvasInner.svelte';
  import AgentNode    from '$lib/nodes/AgentNode.svelte';
  import ToolNode     from '$lib/nodes/ToolNode.svelte';
  import DecisionNode from '$lib/nodes/DecisionNode.svelte';
  import StartNode    from '$lib/nodes/StartNode.svelte';
  import EndNode      from '$lib/nodes/EndNode.svelte';
  import ClusterNode  from '$lib/nodes/ClusterNode.svelte';

  // Must be a stable module-level object — SvelteFlow memoises by reference
  const nodeTypes = {
    agent:    AgentNode,
    tool:     ToolNode,
    decision: DecisionNode,
    start:    StartNode,
    end:      EndNode,
    cluster:  ClusterNode,
  } as const;

  async function handleConnect(params: Connection) {
    edgesStore.update((es) => addEdge(params, es));
    await onEdgeAdded();
  }

  function handleNodeClick(event: CustomEvent<{ node: { id: string } }>) {
    selectNode(event.detail.node.id);
  }

  function handlePaneClick() {
    selectNode(null);
  }

  function handleDragOver(event: DragEvent) {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    callDropHandler(event);
  }
</script>

<div
  class="canvas-wrapper"
  role="application"
  aria-label="Agent workflow canvas"
  ondragover={handleDragOver}
  ondrop={handleDrop}
>
  <SvelteFlow
    nodes={nodesStore}
    edges={edgesStore}
    {nodeTypes}
    onconnect={handleConnect}
    onnodeclick={handleNodeClick}
    onpaneclick={handlePaneClick}
    defaultEdgeOptions={{ animated: true, type: 'smoothstep' }}
    fitView
    minZoom={0.1}
    maxZoom={4}
    deleteKey="Delete"
  >
    <Background variant={BackgroundVariant.Dots} gap={24} size={1.2} />
    <Controls position="bottom-left" />
    <MiniMap position="bottom-left" style="margin-bottom: 56px;" nodeStrokeWidth={3} />
    <CanvasInner />
  </SvelteFlow>
</div>

<style>
  .canvas-wrapper {
    width: 100%;
    height: 100%;
    position: relative;
  }
</style>
