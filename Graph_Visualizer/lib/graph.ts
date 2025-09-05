export type AdjEntry = { v: number; w?: number }
export type Graph = { nodes: number; adj: AdjEntry[][]; directed: boolean }

export function buildGraph(n: number, edges: { u: number; v: number; w?: number }[], directed: boolean): Graph {
  const adj: AdjEntry[][] = Array.from({ length: n }, () => [])
  for (const { u, v, w } of edges) {
    if (!inRange(u, n) || !inRange(v, n)) continue
    adj[u].push({ v, w })
    if (!directed) adj[v].push({ v: u, w })
  }
  return { nodes: n, adj, directed }
}
function inRange(i: number, n: number) {
  return Number.isFinite(i) && i >= 0 && i < n
}

export type Step = {
  line?: number
  message: string
  highlight?: { nodes?: number[]; edges?: [number, number][] }
  result?: any
}
