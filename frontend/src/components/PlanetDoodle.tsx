import { createScope, createTimeline, stagger } from "animejs"
import { createDrawable, createMotionPath, morphTo } from "animejs/svg"
import { useEffect, useRef } from "react"

export default function PlanetDoodle({ paused, reducedMotion }: {
  paused: boolean
  reducedMotion: boolean
}) {
  const planet = useRef<SVGSVGElement>(null)
  const orbit = useRef<SVGPathElement>(null)
  const timeline = useRef<ReturnType<typeof createTimeline> | null>(null)
  const motionPaused = useRef(paused)

  useEffect(() => {
    motionPaused.current = paused
    const motion = timeline.current
    if (paused) motion?.pause()
    else if (motion && !motion.completed) motion.play()
  }, [paused])

  useEffect(() => {
    const root = planet.current
    const ring = orbit.current
    if (!root || !ring || reducedMotion) return

    const scope = createScope({
      root,
      mediaQueries: {
        portrait: "(orientation: portrait)",
        reducedMotion: "(prefers-reduced-motion: reduce)",
      },
    }).add((self) => {
      timeline.current = null
      if (!self || self.matches.reducedMotion) return

      const { portrait } = self.matches
      const { translateX, translateY } = createMotionPath(ring)
      const motion = createTimeline({ autoplay: false })
        .add(createDrawable(ring), {
          draw: ["0 0", "0 1"],
          duration: 700,
          ease: "out(2)",
        }, 0)
        .add(".planet-satellite", {
          translateX,
          translateY,
          duration: 4000,
          ease: "linear",
        }, 0)
        .add(".planet-flare", {
          d: morphTo(".planet-flare-shape", 0),
          duration: 600,
          ease: "inOut(2)",
        }, 250)
        .add(".planet-spark", {
          x: portrait ? [0, 5, 0] : 0,
          y: portrait ? 0 : [0, -6, 0],
          duration: 560,
          ease: "inOut(2)",
        }, stagger(75, { start: 140 }))

      timeline.current = motion
      if (!motionPaused.current) motion.play()

      return () => {
        // The SVG draw helper writes these attributes directly.
        ring.removeAttribute("draw")
        ring.removeAttribute("pathLength")
        ring.removeAttribute("stroke-dasharray")
        ring.removeAttribute("stroke-dashoffset")
      }
    })

    return () => {
      scope.revert()
      timeline.current = null
    }
  }, [reducedMotion])

  return (
    <svg
      ref={planet}
      className="doodle doodle-planet"
      viewBox="0 0 170 140"
      fill="none"
      stroke="var(--color-charcoal-ink)"
      strokeWidth="2.5"
    >
      <circle cx="84" cy="69" r="40" fill="var(--color-powder-blue)" />
      <path d="M63 38q20 11 35 4M49 65q18 4 23 16m19 12 20 8" />
      <path ref={orbit} className="planet-orbit" d="M152 39A75 17-25 0 1 16 103A75 17-25 0 1 152 39Z" />
      <g className="planet-satellite" transform="translate(152 39)">
        <path
          className="planet-flare"
          d="M0-10L3-3L10 0L3 3L0 10L-3 3L-10 0L-3-3Z"
          fill="var(--color-sunbeam-yellow)"
          strokeLinejoin="round"
        />
        <path
          className="planet-flare-shape"
          d="M0-8L4-3L8 0L4 3L0 8L-4 3L-8 0L-4-3Z"
          visibility="hidden"
        />
      </g>
      <g fill="var(--color-charcoal-ink)" stroke="none">
        <circle className="planet-spark" cx="20" cy="25" r="3" />
        <circle className="planet-spark" cx="34" cy="35" r="2" />
        <circle className="planet-spark" cx="137" cy="109" r="2.5" />
      </g>
    </svg>
  )
}
