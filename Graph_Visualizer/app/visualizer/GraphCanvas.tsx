"use client"

import { useEffect, useRef, useState } from "react"
import type { Graph } from "@/lib/graph"

export function GraphCanvas({
  graph,
  highlight,
  showLabels = true,
  layout = "circle",
}: {
  graph: Graph | null
  highlight?: { nodes?: number[]; edges?: [number, number][] }
  showLabels?: boolean
  layout?: "circle"
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  const [animatedHighlight, setAnimatedHighlight] = useState<{ nodes?: number[]; edges?: [number, number][] }>({})
  const animationRef = useRef<number>()
  const [trailLines, setTrailLines] = useState<{ from: number; to: number; progress: number }[]>([])

  useEffect(() => {
    if (!highlight) {
      setAnimatedHighlight({})
      setTrailLines([])
      return
    }

    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current)
    }

    if (highlight.nodes && highlight.nodes.length > 1) {
      const newTrailLines = []
      for (let i = 0; i < highlight.nodes.length - 1; i++) {
        newTrailLines.push({
          from: highlight.nodes[i],
          to: highlight.nodes[i + 1],
          progress: 0,
        })
      }
      setTrailLines(newTrailLines)
    }

    const startTime = performance.now()
    const duration = 800 // ms

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)

      setAnimatedHighlight(highlight)

      setTrailLines((prev) =>
        prev.map((line) => ({
          ...line,
          progress: Math.min(eased * 1.2, 1),
        })),
      )

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animate)
      }
    }

    animationRef.current = requestAnimationFrame(animate)

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [highlight])

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")!
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const dpr = window.devicePixelRatio || 1
    canvas.width = w * dpr
    canvas.height = h * dpr
    ctx.scale(dpr, dpr)

    ctx.clearRect(0, 0, w, h)

    if (!graph || !graph.adj || graph.nodes <= 0) {
      ctx.fillStyle = "rgba(255,255,255,0.06)"
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = "rgba(255,255,255,0.5)"
      ctx.font = "12px ui-monospace, monospace"
      ctx.fillText("Apply to render graph…", 10, 20)
      return
    }

    const pos: { x: number; y: number }[] = []
    if (layout === "circle") {
      const R = Math.min(w, h) * 0.38
      const cx = w / 2,
        cy = h / 2
      for (let i = 0; i < graph.nodes; i++) {
        const a = (i / graph.nodes) * Math.PI * 2
        pos.push({ x: cx + R * Math.cos(a), y: cy + R * Math.sin(a) })
      }
    }

    for (let u = 0; u < graph.nodes; u++) {
      if (!graph.adj[u] || !pos[u]) continue
      for (const { v, w: weight } of graph.adj[u]) {
        if (!graph.directed && u > v) continue
        if (!pos[v]) continue
        const p1 = pos[u],
          p2 = pos[v]
        const stroke = isEdgeHighlighted(animatedHighlight?.edges, [u, v]) ? "#60a5fa" : "rgba(255,255,255,0.25)"
        drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, graph.directed, stroke)
        if (weight != null) {
          const mx = (p1.x + p2.x) / 2,
            my = (p1.y + p2.y) / 2
          ctx.fillStyle = "rgba(255,255,255,0.75)"
          ctx.font = "12px ui-sans-serif, system-ui"
          ctx.fillText(String(weight), mx + 4, my - 4)
        }
      }
    }

    trailLines.forEach((line) => {
      if (!pos[line.from] || !pos[line.to]) return

      const p1 = pos[line.from]
      const p2 = pos[line.to]

      const animatedX = p1.x + (p2.x - p1.x) * line.progress
      const animatedY = p1.y + (p2.y - p1.y) * line.progress

      const gradient = ctx.createLinearGradient(p1.x, p1.y, animatedX, animatedY)
      gradient.addColorStop(0, "rgba(59, 130, 246, 0.8)")
      gradient.addColorStop(0.7, "rgba(59, 130, 246, 1)")
      gradient.addColorStop(1, "rgba(147, 197, 253, 1)")

      ctx.strokeStyle = "rgba(59, 130, 246, 0.3)"
      ctx.lineWidth = 8
      ctx.beginPath()
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(animatedX, animatedY)
      ctx.stroke()

      ctx.strokeStyle = gradient
      ctx.lineWidth = 4
      ctx.shadowColor = "#3b82f6"
      ctx.shadowBlur = 15
      ctx.beginPath()
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(animatedX, animatedY)
      ctx.stroke()

      ctx.shadowBlur = 0

      if (line.progress >= 1) {
        drawArrow(ctx, p1.x, p1.y, p2.x, p2.y, true, "#3b82f6")
      }
    })

    for (let i = 0; i < graph.nodes; i++) {
      if (!pos[i]) continue
      const { x, y } = pos[i]
      const hl = animatedHighlight?.nodes?.includes(i)
      const pulseScale = hl ? 1 + 0.1 * Math.sin(performance.now() * 0.003) : 1
      const radius = 16 * pulseScale

      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fillStyle = hl ? "#3b82f6" : "#111827"
      ctx.fill()
      ctx.strokeStyle = hl ? "#93c5fd" : "rgba(255,255,255,0.3)"
      ctx.lineWidth = hl ? 3 : 2
      ctx.stroke()

      if (hl) {
        ctx.beginPath()
        ctx.arc(x, y, radius + 4, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(59, 130, 246, ${0.15 + 0.08 * Math.sin(performance.now() * 0.004)})`
        ctx.lineWidth = 2
        ctx.stroke()
      }

      if (showLabels) {
        ctx.fillStyle = "#e5e7eb"
        ctx.font = "12px ui-sans-serif, system-ui"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(String(i), x, y)
      }
    }
  }, [graph, animatedHighlight, showLabels, layout, trailLines])

  useEffect(() => {
    let animationId: number

    const animate = () => {
      const canvas = ref.current
      if (canvas && animatedHighlight?.nodes?.length) {
        const event = new Event("highlight-pulse")
        canvas.dispatchEvent(event)
      }
      animationId = requestAnimationFrame(animate)
    }

    if (animatedHighlight?.nodes?.length) {
      animationId = requestAnimationFrame(animate)
    }

    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId)
      }
    }
  }, [animatedHighlight?.nodes])

  return <canvas ref={ref} className="h-full w-full rounded-md border bg-muted" />
}

function isEdgeHighlighted(list: [number, number][] | undefined, e: [number, number]) {
  if (!list) return false
  return list.some(([a, b]) => (a === e[0] && b === e[1]) || (a === e[1] && b === e[0]))
}

function drawArrow(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  directed: boolean,
  stroke: string,
) {
  ctx.strokeStyle = stroke
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
  if (directed) {
    const angle = Math.atan2(y2 - y1, x2 - x1)
    const size = 7
    ctx.beginPath()
    ctx.moveTo(x2, y2)
    ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6))
    ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6))
    ctx.closePath()
    ctx.fillStyle = stroke
    ctx.fill()
  }
}
