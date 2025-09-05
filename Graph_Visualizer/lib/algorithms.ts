import type { Graph, Step } from "./graph"

// Pseudocode lines per algorithm
export const PSEUDO: Record<string, string[]> = {
  bfs: [
    "enqueue(source); visited[source] = true",
    "while queue not empty:",
    "  u = dequeue()",
    "  for v in adj[u]:",
    "    if not visited[v]: visited[v]=true; enqueue(v)",
  ],
  dfs: [
    "push(source); visited[source] = true",
    "while stack not empty:",
    "  u = pop()",
    "  for v in adj[u]:",
    "    if not visited[v]: visited[v]=true; push(v)",
  ],
  dijkstra: [
    "dist[*] = ∞; dist[s]=0",
    "while unvisited exists:",
    "  u = argmin dist among unvisited",
    "  mark u visited",
    "  for (u,v,w) in edges[u]:",
    "    if dist[u]+w < dist[v]: dist[v] = dist[u]+w",
  ],
  "bellman-ford": [
    "dist[*] = ∞; dist[s]=0",
    "repeat V-1 times:",
    "  for each edge (u,v,w):",
    "    if dist[u]+w < dist[v]: dist[v] = dist[u]+w",
    "check negative cycle by one more pass",
  ],
  "floyd-warshall": [
    "for i: dist[i][i] = 0; others from weights",
    "for k in 0..V-1:",
    "  for i in 0..V-1:",
    "    for j in 0..V-1:",
    "      dist[i][j] = min(dist[i][j], dist[i][k]+dist[k][j])",
  ],
}

// Helpers
const INF = Number.POSITIVE_INFINITY

export function generateBFSSteps(g: Graph, s: number): Step[] {
  const steps: Step[] = []
  const visited = Array(g.nodes).fill(false)
  const q: number[] = []
  const order: number[] = []
  visited[s] = true
  q.push(s)
  steps.push({ line: 1, message: `enqueue(${s})`, highlight: { nodes: [s] } })
  while (q.length) {
    const u = q.shift()!
    order.push(u)
    steps.push({ line: 3, message: `dequeue() -> ${u}`, highlight: { nodes: [u] } })
    for (const { v } of g.adj[u]) {
      steps.push({ line: 4, message: `check neighbor ${u}→${v}`, highlight: { nodes: [u, v], edges: [[u, v]] } })
      if (!visited[v]) {
        visited[v] = true
        q.push(v)
        steps.push({ line: 5, message: `visit ${v}; enqueue(${v})`, highlight: { nodes: [v], edges: [[u, v]] } })
      }
    }
  }
  steps.push({ message: `Traversal order: ${order.join(" -> ")}`, result: { order } })
  return steps
}

export function generateDFSSteps(g: Graph, s: number): Step[] {
  const steps: Step[] = []
  const visited = Array(g.nodes).fill(false)
  const st: number[] = []
  const order: number[] = []

  function getAllDFSTraversals(start: number): number[][] {
    const allTraversals: number[][] = []

    function simulateDFS(startNode: number): number[] {
      const localVisited = Array(g.nodes).fill(false)
      const stack: number[] = []
      const traversalOrder: number[] = []

      localVisited[startNode] = true
      stack.push(startNode)

      while (stack.length > 0) {
        const current = stack.pop()!
        traversalOrder.push(current)

        // Get all unvisited neighbors and sort them
        const neighbors = g.adj[current]
          .map((edge) => edge.v)
          .filter((neighbor) => !localVisited[neighbor])
          .sort((a, b) => a - b)

        // Add neighbors to stack in reverse order (so smaller numbers are processed first)
        for (let i = neighbors.length - 1; i >= 0; i--) {
          const neighbor = neighbors[i]
          if (!localVisited[neighbor]) {
            localVisited[neighbor] = true
            stack.push(neighbor)
          }
        }
      }

      return traversalOrder
    }

    // Generate alternatives by trying different neighbor orderings
    function generateAlternatives(startNode: number): void {
      const localVisited = Array(g.nodes).fill(false)
      const stack: number[] = []
      const traversalOrder: number[] = []

      function dfsWithChoices(currentStack: number[], currentVisited: boolean[], currentOrder: number[]) {
        if (currentStack.length === 0) {
          if (currentOrder.length > 1) {
            allTraversals.push([...currentOrder])
          }
          return
        }

        const current = currentStack[currentStack.length - 1]
        const newStack = [...currentStack]
        const newOrder = [...currentOrder]
        const newVisited = [...currentVisited]

        newStack.pop()
        newOrder.push(current)

        // Get all unvisited neighbors
        const neighbors = g.adj[current]
          .map((edge) => edge.v)
          .filter((neighbor) => !newVisited[neighbor])
          .sort((a, b) => a - b)

        if (neighbors.length === 0) {
          // No neighbors, continue with current stack
          dfsWithChoices(newStack, newVisited, newOrder)
        } else if (neighbors.length === 1) {
          // Only one choice, add it and continue
          const neighbor = neighbors[0]
          newVisited[neighbor] = true
          newStack.push(neighbor)
          dfsWithChoices(newStack, newVisited, newOrder)
        } else {
          // Multiple choices - try different orderings
          // Try normal order
          const stackCopy1 = [...newStack]
          const visitedCopy1 = [...newVisited]
          for (let i = neighbors.length - 1; i >= 0; i--) {
            visitedCopy1[neighbors[i]] = true
            stackCopy1.push(neighbors[i])
          }
          dfsWithChoices(stackCopy1, visitedCopy1, newOrder)

          // Try reverse order if there are multiple neighbors
          if (neighbors.length > 1) {
            const stackCopy2 = [...newStack]
            const visitedCopy2 = [...newVisited]
            for (let i = 0; i < neighbors.length; i++) {
              visitedCopy2[neighbors[i]] = true
              stackCopy2.push(neighbors[i])
            }
            dfsWithChoices(stackCopy2, visitedCopy2, newOrder)
          }
        }
      }

      localVisited[startNode] = true
      stack.push(startNode)
      dfsWithChoices(stack, localVisited, [])
    }

    generateAlternatives(start)

    // Remove duplicates
    const uniqueTraversals = allTraversals.filter((traversal, index) => {
      const traversalStr = traversal.join(",")
      return allTraversals.findIndex((t) => t.join(",") === traversalStr) === index
    })

    return uniqueTraversals
  }

  // Generate all possible DFS traversals
  const allPossibleTraversals = getAllDFSTraversals(s)

  visited[s] = true
  st.push(s)
  steps.push({ line: 1, message: `push(${s})`, highlight: { nodes: [s] } })

  while (st.length) {
    const u = st.pop()!
    order.push(u)
    steps.push({ line: 3, message: `pop() -> ${u}`, highlight: { nodes: [u] } })

    // Get neighbors and sort them to ensure consistent ordering
    const neighbors = g.adj[u].map((edge) => edge.v).sort((a, b) => a - b)

    for (const v of neighbors) {
      steps.push({ line: 4, message: `check neighbor ${u}→${v}`, highlight: { nodes: [u, v], edges: [[u, v]] } })
      if (!visited[v]) {
        visited[v] = true
        st.push(v)
        steps.push({ line: 5, message: `visit ${v}; push(${v})`, highlight: { nodes: [v], edges: [[u, v]] } })
      }
    }
  }

  // Filter out traversals that don't match our current one and are actually different
  const currentTraversalStr = order.join(",")
  const alternativeOrders = allPossibleTraversals.filter(
    (alt) => alt.join(",") !== currentTraversalStr && alt.length === order.length,
  )

  console.log("[v0] Current traversal:", order)
  console.log("[v0] All possible traversals:", allPossibleTraversals)
  console.log("[v0] Alternative orders:", alternativeOrders)

  if (alternativeOrders.length > 0) {
    steps.push({
      message: `Traversal order: ${order.join(" -> ")}`,
      result: { order, alternatives: alternativeOrders.slice(0, 3) }, // Show max 3 alternatives
    })
  } else {
    steps.push({ message: `Traversal order: ${order.join(" -> ")}`, result: { order } })
  }

  return steps
}

export function generateDijkstraSteps(g: Graph, s: number): Step[] {
  const steps: Step[] = []
  const dist = Array(g.nodes).fill(INF)
  const used = Array(g.nodes).fill(false)
  dist[s] = 0
  steps.push({ line: 1, message: `init dist[*]=∞; dist[${s}]=0` })
  for (let it = 0; it < g.nodes; it++) {
    let u = -1
    for (let i = 0; i < g.nodes; i++) if (!used[i] && (u === -1 || dist[i] < dist[u])) u = i
    if (u === -1 || dist[u] === INF) break
    used[u] = true
    steps.push({ line: 3, message: `select u=${u} with min dist`, highlight: { nodes: [u] } })
    for (const { v, w = 1 } of g.adj[u]) {
      steps.push({ line: 5, message: `relax edge ${u}→${v} (w=${w})`, highlight: { nodes: [u, v], edges: [[u, v]] } })
      if (dist[u] + w < dist[v]) {
        dist[v] = dist[u] + w
        steps.push({ line: 6, message: `update dist[${v}]=${dist[v]}`, highlight: { nodes: [v], edges: [[u, v]] } })
      }
    }
  }
  steps.push({ message: `Final distances from ${s}`, result: { dist } })
  return steps
}

export function generateBellmanFordSteps(g: Graph, s: number): Step[] {
  const steps: Step[] = []
  const dist = Array(g.nodes).fill(INF)
  dist[s] = 0
  steps.push({ line: 1, message: `init dist[*]=∞; dist[${s}]=0` })

  const edges: { u: number; v: number; w: number }[] = []
  for (let u = 0; u < g.nodes; u++) {
    for (const { v, w = 1 } of g.adj[u]) {
      edges.push({ u, v, w })
    }
  }

  for (let i = 0; i < g.nodes - 1; i++) {
    steps.push({ line: 2, message: `iteration ${i + 1} of V-1` })
    let changed = false

    for (const e of edges) {
      steps.push({
        line: 3,
        message: `relax ${e.u}→${e.v} (w=${e.w})`,
        highlight: { nodes: [e.u, e.v], edges: [[e.u, e.v]] },
      })

      if (e.v !== s && dist[e.u] !== INF && dist[e.u] + e.w < dist[e.v]) {
        dist[e.v] = dist[e.u] + e.w
        changed = true
        steps.push({
          line: 4,
          message: `update dist[${e.v}]=${dist[e.v]}`,
          highlight: { nodes: [e.v], edges: [[e.u, e.v]] },
        })
      }
    }

    if (!changed) {
      steps.push({ message: `No changes in iteration ${i + 1}, converged early` })
      break
    }
  }

  // detect negative cycle
  let neg = false
  for (const e of edges) {
    if (e.v !== s && dist[e.u] !== INF && dist[e.u] + e.w < dist[e.v]) {
      neg = true
      break
    }
  }

  steps.push({
    line: 5,
    message: neg ? "Negative cycle detected!" : "No negative cycle",
    result: { dist, negativeCycle: neg },
  })
  return steps
}

export function generateFloydWarshallSteps(matrix: number[][]): Step[] {
  const n = matrix.length
  const dist = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? 0 : matrix[i][j] === 0 ? INF : matrix[i][j])),
  )
  const steps: Step[] = [{ line: 1, message: "initialize dist matrix" }]

  for (let k = 0; k < n; k++) {
    steps.push({
      line: 2,
      message: `k = ${k} (intermediate node)`,
      highlight: { nodes: [k] },
    })

    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i === j) continue // Skip diagonal

        const cand = dist[i][k] + dist[k][j]
        const currentDist = dist[i][j]

        steps.push({
          line: 5,
          message: `i=${i}, j=${j}: min(${pretty(currentDist)}, ${pretty(dist[i][k])}+${pretty(dist[k][j])})`,
          highlight: {
            nodes: [i, k, j],
            edges:
              dist[i][k] !== INF && dist[k][j] !== INF
                ? [
                    [i, k],
                    [k, j],
                  ]
                : [],
          },
        })

        if (cand < dist[i][j]) {
          dist[i][j] = cand
          steps.push({
            line: 5,
            message: `updated dist[${i}][${j}] = ${pretty(cand)}`,
            highlight: {
              nodes: [i, j],
              edges: [[i, j]],
            },
          })
        }
      }
    }
  }

  steps.push({ message: "Final matrix", result: { matrix: dist } })
  return steps
}

function pretty(x: number) {
  return Number.isFinite(x) ? String(x) : "∞"
}
