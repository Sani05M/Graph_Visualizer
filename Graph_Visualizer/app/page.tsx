import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const algorithms = [
  { id: "bfs", title: "BFS", desc: "Breadth-first search (level-order traversal)." },
  { id: "dfs", title: "DFS", desc: "Depth-first search (stack/recursion)." },
  { id: "dijkstra", title: "Dijkstra", desc: "Single-source shortest paths, non-negative edges." },
  { id: "bellman-ford", title: "Bellman-Ford", desc: "Shortest paths with negative edges; detects cycles." },
  { id: "floyd-warshall", title: "Floyd-Warshall", desc: "All-pairs shortest paths via dynamic programming." },
]

export default function HomePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-pretty text-3xl font-bold">Graph Algorithms Overview</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Learn how classic graph algorithms work—traversals and shortest paths—compare complexities, and study
            illustrations before exploring the live visualizer.
          </p>
        </div>
        <Link href="/visualizer">
          <Button>Go to Visualizer</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>What are Graph Algorithms?</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground space-y-2">
          <p>
            Graphs model relationships as nodes (vertices) and edges. Foundational algorithms include BFS, DFS,
            Dijkstra, Bellman-Ford, and Floyd-Warshall. Each trades off runtime, memory usage, and implementation
            simplicity.
          </p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Traversal explores vertices and edges (BFS by levels; DFS depth-first).</li>
            <li>
              Shortest paths: Dijkstra for non-negative weights; Bellman-Ford handles negatives and detects negative
              cycles.
            </li>
            <li>All-pairs shortest paths via dynamic programming (Floyd-Warshall).</li>
          </ul>
        </CardContent>
      </Card>

      <h2 className="text-xl font-semibold">Explore algorithms</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {algorithms.map((a) => (
          <Card key={a.id} className="flex flex-col">
            <CardHeader>
              <CardTitle>{a.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4">
              <p className="text-sm text-muted-foreground">{a.desc}</p>
              <div className="flex gap-2">
                <Link href={`/algorithms/${a.id}`}>
                  <Button variant="secondary">Learn</Button>
                </Link>
                <Link href={`/visualizer?algorithm=${a.id}`}>
                  <Button>Open Visualizer</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
