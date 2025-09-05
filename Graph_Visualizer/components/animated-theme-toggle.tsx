"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Moon, Sun } from "lucide-react"

export function AnimatedThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return <Button size="icon" variant="outline" className="h-9 w-9 bg-transparent" aria-label="Toggle theme" />
  }

  const isDark = theme === "dark"

  return (
    <Button
      size="icon"
      variant="outline"
      className="h-9 w-9 bg-transparent relative overflow-hidden transition-all duration-300 hover:scale-110 hover:shadow-lg"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Toggle theme"
    >
      <div className="relative w-4 h-4">
        <Sun
          className={`h-4 w-4 absolute inset-0 transition-all duration-500 ease-in-out ${
            isDark ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
          }`}
        />
        <Moon
          className={`h-4 w-4 absolute inset-0 transition-all duration-500 ease-in-out ${
            isDark ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
          }`}
        />
      </div>

      {/* Animated background glow */}
      <div
        className={`absolute inset-0 rounded-md transition-all duration-300 ${
          isDark
            ? "bg-gradient-to-br from-blue-500/20 to-purple-500/20"
            : "bg-gradient-to-br from-yellow-400/20 to-orange-400/20"
        }`}
      />
    </Button>
  )
}
