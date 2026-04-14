// Bridges the ondrop event from AgentCanvas (outside SvelteFlow context)
// to CanvasInner (inside SvelteFlow context, has access to screenToFlowPosition).

type DropHandler = (event: DragEvent) => void;

let handler: DropHandler | null = null;

export function setDropHandler(fn: DropHandler) {
  handler = fn;
}

export function callDropHandler(event: DragEvent) {
  handler?.(event);
}
