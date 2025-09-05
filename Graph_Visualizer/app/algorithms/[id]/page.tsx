import Link from "next/link"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

const META: Record<
  string,
  {
    title: string
    desc: string
    steps: string[]
    tips: string[]
    complexity: { best: string; avg: string; worst: string; space: string; stable?: string; inPlace?: string }
  }
> = {
  bfs: {
    title: "BFS",
    desc: "Level-order traversal from a source node using a queue.",
    steps: [
      "Enqueue source; mark visited",
      "Dequeue u; visit neighbors",
      "For each unvisited v of u: mark, enqueue",
      "Repeat until queue empty",
    ],
    tips: ["Finds shortest paths in unweighted graphs", "Great for levels/layers", "Requires memory for queue"],
    complexity: { best: "O(V+E)", avg: "O(V+E)", worst: "O(V+E)", space: "O(V)" },
  },
  dfs: {
    title: "DFS",
    desc: "Depth-first traversal using stack or recursion.",
    steps: [
      "Push source; mark visited",
      "Pop u; process u",
      "For each unvisited v: mark, push",
      "Repeat until stack empty",
    ],
    tips: ["Useful for cycle detection, topological sort", "Backtracking-friendly"],
    complexity: { best: "O(V+E)", avg: "O(V+E)", worst: "O(V+E)", space: "O(V)" },
  },
  dijkstra: {
    title: "Dijkstra",
    desc: "Shortest paths from source with non-negative weights.",
    steps: [
      "Init dist[source]=0; others=∞",
      "Pick unvisited u with min dist",
      "Relax edges (u,v): if better, update",
      "Repeat until all visited",
    ],
    tips: ["Use a priority queue for performance", "Does not work with negative edges"],
    complexity: { best: "O(E log V)", avg: "O(E log V)", worst: "O(E log V)", space: "O(V)" },
  },
  "bellman-ford": {
    title: "Bellman-Ford",
    desc: "Shortest paths allowing negative edges; detects negative cycles.",
    steps: [
      "Init dist[source]=0; others=∞",
      "Repeat V-1 times: relax all edges",
      "One more pass: detect negative cycle",
    ],
    tips: ["Slower but more general than Dijkstra"],
    complexity: { best: "O(VE)", avg: "O(VE)", worst: "O(VE)", space: "O(V)" },
  },
  "floyd-warshall": {
    title: "Floyd-Warshall",
    desc: "All-pairs shortest paths via repeated relaxation.",
    steps: [
      "Init matrix dist from weights",
      "For k: for i: for j: dist[i][j] = min(dist[i][j], dist[i][k]+dist[k][j])",
    ],
    tips: ["Works with negative edges (no negative cycles)"],
    complexity: { best: "O(V^3)", avg: "O(V^3)", worst: "O(V^3)", space: "O(V^2)" },
  },
}

export default function AlgorithmPage({ params }: { params: { id: string } }) {
  const data = META[params.id]
  if (!data) return notFound()
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">{data.title}</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">{data.desc}</p>
        </div>
        <Link href={`/visualizer?algorithm=${params.id}`}>
          <Button>Open Visualizer</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>How it works</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {data.steps.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            <h3 className="mt-6 text-lg font-semibold">Tips</h3>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {data.tips.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Complexity</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <div className="text-muted-foreground">Best</div>
                <div>{data.complexity.best}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Average</div>
                <div>{data.complexity.avg}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Worst</div>
                <div>{data.complexity.worst}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Space</div>
                <div>{data.complexity.space}</div>
              </div>
            </CardContent>
          </Card>
          <Card className="h-64">
            <CardHeader>
              <CardTitle>Illustration</CardTitle>
            </CardHeader>
            <CardContent className="h-full">
              <img
                alt={`${data.title} illustration`}
                src="/graph-algorithm-illustration.jpg"
                className="h-full w-full rounded-md object-cover"
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
