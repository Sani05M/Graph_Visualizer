"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { buildGraph, type Graph, type Step } from "@/lib/graph"
import {
  generateBFSSteps,
  generateDFSSteps,
  generateDijkstraSteps,
  generateBellmanFordSteps,
  generateFloydWarshallSteps,
  PSEUDO,
} from "@/lib/algorithms"
import Link from "next/link"
import { AnimatedThemeToggler } from "@/components/magicui/animated-theme-toggler"
import { GraphCanvas } from "./GraphCanvas"
import { MetricsPanel } from "./MetricsPanel"

const algoOptions = [
  { id: "bfs", label: "BFS" },
  { id: "dfs", label: "DFS" },
  { id: "dijkstra", label: "Dijkstra" },
  { id: "bellman-ford", label: "Bellman-Ford" },
  { id: "floyd-warshall", label: "Floyd-Warshall" },
] as const
type AlgoId = (typeof algoOptions)[number]["id"]

export default function VisualizerPage() {
  const params = useSearchParams()
  const initialAlgo = (params.get("algorithm") as AlgoId) || "bfs"

  const [algorithm, setAlgorithm] = useState<AlgoId>(initialAlgo)
  const [nodes, setNodes] = useState(6)
  const [edgesInput, setEdgesInput] = useState("0 1 1, 1 2 2, 0 3 4, 2 3 1, 3 4 3, 4 5 2")
  const [directed, setDirected] = useState(false)
  const [source, setSource] = useState(0)
  const [matrixText, setMatrixText] = useState(
    "0 3 0 7 0 0\n3 0 4 2 0 0\n0 4 0 5 6 0\n7 2 5 0 4 3\n0 0 6 4 0 1\n0 0 0 3 1 0",
  )

  const [graph, setGraph] = useState<Graph | null>(null)
  const [steps, setSteps] = useState<Step[]>([])
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(100) // ms per step
  const intervalRef = useRef<number | null>(null)
  const outputScrollRef = useRef<HTMLDivElement>(null)

  const speedOptions = [
    { label: "Slow", value: 800 },
    { label: "Medium", value: 500 },
    { label: "Fast", value: 300 },
    { label: "Very Fast", value: 150 },
  ]

  const status: "IDLE" | "PLAYING" | "DONE" =
    steps.length === 0 ? "IDLE" : playing ? "PLAYING" : index + 1 >= steps.length ? "DONE" : "IDLE"

  // Build graph and steps
  function apply() {
    if (algorithm === "floyd-warshall") {
      const matrix = matrixText
        .trim()
        .split("\n")
        .map((row) =>
          row
            .trim()
            .split(/\s+/)
            .map((x) => Number(x)),
        )
      const steps = generateFloydWarshallSteps(matrix)

      const n = matrix.length
      const adj: { v: number; w: number }[][] = Array(n)
        .fill(null)
        .map(() => [])
      const edges: { u: number; v: number; w: number }[] = []

      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          if (i !== j && matrix[i][j] !== 0 && matrix[i][j] !== Number.POSITIVE_INFINITY) {
            adj[i].push({ v: j, w: matrix[i][j] })
            edges.push({ u: i, v: j, w: matrix[i][j] })
          }
        }
      }

      setGraph({ nodes: n, edges, directed: true, adj })
      setSteps(steps)
      setIndex(0)
      setPlaying(false)
      return
    }

    const edges = parseEdges(edgesInput)
    const isDirectedGraph = directed || algorithm === "bellman-ford"
    const g = buildGraph(nodes, edges, isDirectedGraph)
    let stepsGen: Step[] = []
    if (algorithm === "bfs") stepsGen = generateBFSSteps(g, source)
    if (algorithm === "dfs") stepsGen = generateDFSSteps(g, source)
    if (algorithm === "dijkstra") stepsGen = generateDijkstraSteps(g, source)
    if (algorithm === "bellman-ford") stepsGen = generateBellmanFordSteps(g, source)
    setGraph(g)
    setSteps(stepsGen)
    setIndex(0)
    setPlaying(false)
  }

  function reset() {
    setGraph(null)
    setSteps([])
    setIndex(0)
    setPlaying(false)
  }

  // Playback
  useEffect(() => {
    if (!playing) {
      if (intervalRef.current) {
        cancelAnimationFrame(intervalRef.current)
        intervalRef.current = null
      }
      return
    }

    let lastTime = performance.now()
    let accumulator = 0

    const animate = (currentTime: number) => {
      const deltaTime = currentTime - lastTime
      lastTime = currentTime
      accumulator += deltaTime

      if (accumulator >= speed) {
        accumulator = 0
        setIndex((i) => {
          if (i + 1 >= steps.length) {
            setPlaying(false)
            return i
          }
          return i + 1
        })
      }

      if (playing) {
        intervalRef.current = requestAnimationFrame(animate) as unknown as number
      }
    }

    intervalRef.current = requestAnimationFrame(animate) as unknown as number

    return () => {
      if (intervalRef.current) {
        cancelAnimationFrame(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [playing, speed, steps.length])

  useEffect(() => {
    if (playing && outputScrollRef.current) {
      // Auto-scroll to bottom when playing
      const scrollElement = outputScrollRef.current.querySelector("[data-radix-scroll-area-viewport]")
      if (scrollElement) {
        scrollElement.scrollTop = scrollElement.scrollHeight
      }
    }
  }, [index, playing])

  const current = steps[index]

  // Function to compute actual output based on algorithm
  function getActualOutput(): ReactNode[] {
    const progressPercent = Math.round(steps.length ? ((index + 1) / steps.length) * 100 : 0)

    if (!steps.length || !graph || progressPercent < 100)
      return [
        <div key="none" className="text-muted-foreground">
          —
        </div>,
      ]

    const currentStep = steps[index]
    const lastStep = steps[steps.length - 1]

    if (algorithm === "bfs" || algorithm === "dfs") {
      let traversalOrder = ""
      let alternatives: number[][] = []

      const checkStep = index === steps.length - 1 ? lastStep : currentStep
      if (checkStep?.message && checkStep.message.includes("Traversal order:")) {
        traversalOrder = checkStep.message.replace("Traversal order: ", "")
        if (checkStep?.result?.alternatives) {
          alternatives = checkStep.result.alternatives as number[][]
        }
      } else if (lastStep?.message && lastStep.message.includes("Traversal order:")) {
        traversalOrder = lastStep.message.replace("Traversal order: ", "")
        if (lastStep?.result?.alternatives) {
          alternatives = lastStep.result.alternatives as number[][]
        }
      } else if (lastStep?.result?.order) {
        traversalOrder = (lastStep.result.order as number[]).join(" → ")
        if (lastStep?.result?.alternatives) {
          alternatives = lastStep.result.alternatives as number[][]
        }
      } else {
        const visited = new Set<number>()
        const traversalNodes: number[] = []

        for (let i = 0; i <= Math.min(index, steps.length - 1); i++) {
          const step = steps[i]
          if (step.meta?.node !== undefined && step.meta?.action === "visit" && !visited.has(step.meta.node)) {
            visited.add(step.meta.node)
            traversalNodes.push(step.meta.node)
          }
        }

        traversalOrder = traversalNodes.length > 0 ? traversalNodes.join(" → ") : "—"
      }

      const result: ReactNode[] = [
        <div key="traversal-label" className="text-muted-foreground">
          Traversal Order:
        </div>,
        <div key="traversal-value" className="font-mono">
          {traversalOrder}
        </div>,
      ]

      if (algorithm === "dfs" && alternatives.length > 0) {
        result.push(
          <div key="alternatives-label" className="text-muted-foreground">
            Other Possible Orders:
          </div>,
          <div key="alternatives-value" className="font-mono text-xs space-y-1">
            {alternatives.slice(0, 3).map((alt, i) => (
              <div key={i}>{alt.join(" → ")}</div>
            ))}
            {alternatives.length > 3 && (
              <div className="text-muted-foreground">...and {alternatives.length - 3} more</div>
            )}
          </div>,
        )
      }

      return result
    }

    if (algorithm === "dijkstra" || algorithm === "bellman-ford") {
      const distances = (currentStep?.result?.dist ||
        currentStep?.meta?.distances ||
        lastStep?.result?.dist ||
        lastStep?.meta?.distances) as number[] | undefined

      const negativeCycle =
        algorithm === "bellman-ford" && (currentStep?.result?.negativeCycle || lastStep?.result?.negativeCycle)

      if (!distances)
        return [
          <div key="none" className="text-muted-foreground">
            —
          </div>,
        ]

      const rows: ReactNode[] = []

      if (algorithm === "bellman-ford" && negativeCycle) {
        rows.push(
          <div key="negative-cycle" className="col-span-2 text-destructive font-semibold text-center">
            Negative edge cycle detected!
          </div>,
        )
        return rows
      }

      distances.forEach((dist, node) => {
        rows.push(
          <div key={`node-${node}`} className="text-muted-foreground">
            Node {node}:
          </div>,
          <div key={`dist-${node}`} className="font-mono">
            {dist === Number.POSITIVE_INFINITY ? "∞" : dist}
          </div>,
        )
      })
      return rows
    }

    if (algorithm === "floyd-warshall") {
      const matrix = (currentStep?.result?.matrix ||
        currentStep?.meta?.matrix ||
        lastStep?.result?.matrix ||
        lastStep?.meta?.matrix) as number[][] | undefined
      if (!matrix)
        return [
          <div key="none" className="text-muted-foreground">
            —
          </div>,
        ]

      return [
        <div key="matrix-label" className="col-span-2 text-muted-foreground mb-2">
          All-Pair Shortest Paths:
        </div>,
        <div key="matrix-value" className="col-span-2 font-mono text-xs">
          <table className="w-full border-collapse">
            <tbody>
              {matrix.map((row, i) => (
                <tr key={i}>
                  {row.map((val, j) => (
                    <td key={j} className="border border-muted-foreground/20 px-1 py-0.5 text-center">
                      {val === Number.POSITIVE_INFINITY ? "∞" : val}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      ]
    }

    return [
      <div key="none" className="text-muted-foreground">
        —
      </div>,
    ]
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-pretty text-2xl font-semibold">Graph Algorithm Visualizer</h1>
        <div className="flex items-center gap-2">
          <Link href="/">
            <Button variant="secondary">Overview</Button>
          </Link>
          <AnimatedThemeToggler />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[320px,1fr] items-start isolate">
        <Card className="min-w-0 relative z-10">
          <CardHeader>
            <CardTitle>Algorithm</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2">
              <Label>Algorithm</Label>
              <Select value={algorithm} onValueChange={(v) => setAlgorithm(v as AlgoId)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {algoOptions.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {algorithm !== "floyd-warshall" ? (
              <>
                <div className="space-y-2">
                  <Label>Nodes</Label>
                  <Input type="number" min={1} value={nodes} onChange={(e) => setNodes(Number(e.target.value || 0))} />
                </div>
                <div className="space-y-2">
                  <Label>Edges (u v w)</Label>
                  <Input value={edgesInput} onChange={(e) => setEdgesInput(e.target.value)} />
                  <p className="text-xs text-muted-foreground">
                    Format: "u v w" entries separated by commas. w is optional for BFS/DFS.
                  </p>
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="dir">Directed</Label>
                  <Switch id="dir" checked={directed} onCheckedChange={setDirected} />
                </div>
                {algorithm !== "floyd-warshall" && (
                  <div className="space-y-2">
                    <Label>Source Node</Label>
                    <Input
                      type="number"
                      min={0}
                      value={source}
                      onChange={(e) => setSource(Number(e.target.value || 0))}
                    />
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <Label>Edge Weights Matrix (0 for no edge)</Label>
                <textarea
                  className="min-h-40 w-full rounded-md border bg-background p-2 text-sm"
                  value={matrixText}
                  onChange={(e) => setMatrixText(e.target.value)}
                />
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={apply}>Apply</Button>
              <Button variant="secondary" onClick={reset}>
                Reset
              </Button>
            </div>

            <div className="pt-2">
              <div className="mb-2">
                <span className="text-sm">Speed</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {speedOptions.map((option) => (
                  <Button
                    key={option.value}
                    size="sm"
                    variant={speed === option.value ? "default" : "secondary"}
                    onClick={() => setSpeed(option.value)}
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <div className="text-xs text-muted-foreground">Controls</div>
                <div
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px]",
                    status === "PLAYING" && "border-green-500 text-green-400",
                    status === "DONE" && "border-blue-500 text-blue-400",
                  )}
                >
                  {status}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setPlaying(true)}>
                  Play
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setPlaying(false)}>
                  Pause
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setIndex(0)
                    setPlaying(true)
                  }}
                >
                  Replay
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setIndex((i) => Math.max(0, i - 1))}>
                  Step Back
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setIndex((i) => Math.min(steps.length - 1, i + 1))}
                >
                  Step
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setIndex(0)
                    setPlaying(false)
                  }}
                >
                  Reset
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* RIGHT COLUMN */}
        <div className="grid gap-4 min-w-0 min-h-0 relative z-0">
          {/* Visualization area */}
          <Card className="h-72 md:h-96 overflow-hidden min-w-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Visualization</CardTitle>
            </CardHeader>
            <CardContent className="h-full min-h-0">
              <GraphCanvas graph={graph} highlight={current?.highlight} layout="circle" />
            </CardContent>
          </Card>

          <Card className="min-w-0 overflow-hidden">
            <CardHeader className="pb-1">
              <CardTitle className="text-sm">Progress</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
                <div>
                  {steps.length ? index + 1 : 0} / {steps.length}
                </div>
                <div>{Math.round(steps.length ? ((index + 1) / steps.length) * 100 : 0)}%</div>
              </div>
              <div className="h-2 w-full rounded bg-muted-foreground/20">
                <div
                  className="h-2 rounded bg-blue-500"
                  style={{ width: `${Math.round(steps.length ? ((index + 1) / steps.length) * 100 : 0)}%` }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Pseudocode card */}
          <Card className="border-dashed">
            <CardHeader>
              <CardTitle className="text-sm">Pseudocode</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-56">
                <ol className="space-y-1 text-xs font-mono">
                  {(PSEUDO[algorithm] || []).map((line, i) => (
                    <li
                      key={i}
                      className={cn(
                        "rounded px-2 py-1",
                        current?.line === i + 1 && "bg-secondary text-secondary-foreground",
                      )}
                    >
                      <span className="mr-2 text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
                      {line}
                    </li>
                  ))}
                </ol>
              </ScrollArea>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2 min-w-0">
            {/* Output (per step) */}
            <Card className="overflow-hidden min-w-0">
              <CardHeader>
                <CardTitle className="text-sm">Output (per step)</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-48" ref={outputScrollRef}>
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-background">
                      <tr className="text-muted-foreground">
                        <th className="w-14 px-2 py-1">Step</th>
                        <th className="px-2 py-1">State</th>
                      </tr>
                    </thead>
                    <tbody>
                      {steps.slice(0, index + 1).map((s, i) => (
                        <tr key={i} className={cn("border-t", i === index && "bg-secondary/60")}>
                          <td className="px-2 py-1 align-top">{i}</td>
                          <td className="px-2 py-1 align-top font-mono">{s.message}</td>
                        </tr>
                      ))}
                      {steps.length === 0 && (
                        <tr>
                          <td className="px-2 py-1" colSpan={2}>
                            —
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Actual Output */}
            <Card className="overflow-hidden min-w-0">
              <CardHeader>
                <CardTitle className="text-sm">Actual Output</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-48">
                  <div className="grid grid-cols-2 gap-2 text-xs">{getActualOutput()}</div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2 min-w-0">
            {/* Current Action */}
            <Card className="overflow-hidden min-w-0">
              <CardHeader>
                <CardTitle className="text-sm">Current Action</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-40">
                  <div className="grid grid-cols-2 gap-2 text-xs">{renderCurrentAction(current)}</div>
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Run Metrics */}
            <Card className="overflow-hidden min-w-0">
              <CardHeader>
                <CardTitle className="text-sm">Run Metrics</CardTitle>
              </CardHeader>
              <CardContent>
                <MetricsPanel steps={steps} index={index} />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

function parseEdges(s: string) {
  const out: { u: number; v: number; w?: number }[] = []
  s.split(",")
    .map((x) => x.trim())
    .filter(Boolean)
    .forEach((chunk) => {
      const parts = chunk.split(/\s+/).map(Number)
      if (parts.length >= 2) out.push({ u: parts[0], v: parts[1], w: parts[2] })
    })
  return out
}

function splitIntoPoints(s?: string): string[] {
  if (!s) return []
  const parts = s
    .split(/[.;] /g)
    .map((x) => x.trim())
    .filter(Boolean)
  return parts.length ? parts : [s]
}

function renderCurrentAction(current?: Step): ReactNode[] {
  const rows: ReactNode[] = []
  const meta = (current as any)?.meta as Record<string, unknown> | undefined
  if (!meta) {
    rows.push(
      <div key="none" className="col-span-2 text-muted-foreground">
        —
      </div>,
    )
    return rows
  }
  Object.entries(meta).forEach(([k, v]) => {
    rows.push(
      <div key={`${k}-k`} className="text-muted-foreground">
        {k}
      </div>,
    )
    rows.push(
      <div key={`${k}-v`} className="font-mono">
        {Array.isArray(v) ? v.join(", ") : String(v)}
      </div>,
    )
  })
  return rows
}
