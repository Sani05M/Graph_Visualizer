"use client"

import type { Step } from "@/lib/graph"

export function MetricsPanel({ steps, index }: { steps: Step[]; index: number }) {
  const upto = steps.slice(0, Math.min(steps.length, index + 1))
  let comparisons = 0
  let relaxations = 0
  let queueOps = 0
  let stackOps = 0
  let edgeOps = 0

  for (const s of upto) {
    const m = (s as any)?.meta || {}
    const action = m.action as string | undefined
    if (m.compare || action === "compare") comparisons++
    if (m.relax || action === "relax") relaxations++
    if (m.enqueue || m.dequeue || action === "enqueue" || action === "dequeue") queueOps++
    if (m.push || m.pop || action === "push" || action === "pop") stackOps++
    if (m.edge || action === "edge-check" || action === "visit-edge") edgeOps++
  }

  return (
    <div className="grid grid-cols-2 gap-3 text-xs">
      <Metric label="Step" value={`${upto.length} / ${steps.length || 0}`} />
      <Metric label="Comparisons" value={comparisons} />
      <Metric label="Relaxations" value={relaxations} />
      <Metric label="Queue Ops" value={queueOps} />
      <Metric label="Stack Ops" value={stackOps} />
      <Metric label="Edge Checks" value={edgeOps} />
    </div>
  )
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-md border p-2">
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-mono">{value}</div>
    </div>
  )
}
