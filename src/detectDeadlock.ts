import type { Node, Edge } from '@xyflow/react';

export function detectDeadlock(nodes: Node[], edges: Edge[]) {
  // 1. Build a Wait-For Graph
  const waitForGraph = new Map<string, string[]>();

  nodes.filter(n => n.id.startsWith('P')).forEach(p => {
    waitForGraph.set(p.id, []);
  });

  nodes.filter(n => n.id.startsWith('P')).forEach(process => {
    const requestedResources = edges
      .filter(e => e.source === process.id && e.target.startsWith('R'))
      .map(e => e.target);

    requestedResources.forEach(resourceId => {
      const holdingProcess = edges.find(e => e.source === resourceId && e.target.startsWith('P'))?.target;
      if (holdingProcess) {
        waitForGraph.get(process.id)?.push(holdingProcess);
      }
    });
  });

  const visited = new Set<string>();
  const recursionStack = new Set<string>();
  const cycleNodes: string[] = [];

  function dfs(node: string): boolean {
    if (recursionStack.has(node)) {
      cycleNodes.push(node);
      return true;
    }
    if (visited.has(node)) return false;

    visited.add(node);
    recursionStack.add(node);

    const neighbors = waitForGraph.get(node) || [];
    for (const neighbor of neighbors) {
      if (dfs(neighbor)) {
        cycleNodes.push(node);
        return true;
      }
    }

    recursionStack.delete(node);
    return false;
  }

  for (const process of Array.from(waitForGraph.keys())) {
    if (dfs(process)) {
      return { deadlocked: true, cycle: Array.from(new Set(cycleNodes)) };
    }
  }

  return { deadlocked: false, cycle: [] };
}