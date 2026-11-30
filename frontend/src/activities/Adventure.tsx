import { useEffect, useId, useRef, useState } from "react"
import Icon from "../components/Icon"
import Illustration, { type World } from "../components/Illustration"
import Modal from "../components/Modal"
import getQuestion, { questionRoundCount, questionsPerRound } from "./questions.js"

const story = [
  {
    text: "Pip found a tiny seed beside a tall tree. “What could you become?” he wondered.",
    art: "stories" as World,
  },
  {
    text: "He tucked the seed into soft soil. The sun smiled, and the rain gave it a little drink.",
    art: "explore" as World,
  },
  {
    text: "A bright flower appeared! A butterfly landed on it. Small things can make a big difference.",
    art: "create" as World,
  },
]
const secondStory = [
  { text: "Pip spotted a paper boat bobbing near the bank. A beetle on board was waving a tiny leaf like a flag.", art: "stories" as World },
  { text: "The current carried the boat towards a rock. Pip set a long twig across the water so the beetle could climb ashore.", art: "explore" as World },
  { text: "Together they folded a new boat and sailed it in a quiet puddle. This time, Pip made two seats.", art: "create" as World },
]
const stories = [
  { title: "Pip & the tiny seed", pages: story },
  { title: "Pip & the paper boat", pages: secondStory },
]
const titles: Record<World, string> = {
  abc: "ABC Land",
  numbers: "Number World",
  games: "Game Zone",
  stories: "Story Forest",
  create: "Creative Corner",
  explore: "Discovery World",
}

const levels = ["Easy", "Medium", "Challenge"] as const
export const playDifficulties = ["Auto", ...levels] as const
export type Difficulty = (typeof playDifficulties)[number]

const initialRun = { round: 0, step: 0, solved: false, level: 1 }

function readRun(key: string, rounds: number, steps: number) {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "null")
    if (Number.isInteger(saved)) {
      // Older versions saved only the step and required a correct answer to advance.
      const step = Math.min(steps - 1, Math.max(0, Number(saved)))
      return { ...initialRun, step, solved: step > 0 }
    }
    if (
      saved &&
      Number.isInteger(saved.round) && saved.round >= 0 && saved.round < rounds &&
      Number.isInteger(saved.step) && saved.step >= 0 && saved.step < steps &&
      Number.isInteger(saved.level) && saved.level >= 0 && saved.level < levels.length &&
      typeof saved.solved === "boolean"
    ) {
      return { round: Number(saved.round), step: Number(saved.step), solved: saved.solved as boolean, level: Number(saved.level) }
    }
  } catch {
    /* Storage is optional. */
  }
  return initialRun
}

export default function Adventure({
  kind,
  onClose,
  onComplete,
  speak,
  sound,
  toggleSound,
  difficulty,
  onDifficultyChange,
  playMinutes,
}: {
  kind: World
  onClose: () => void
  onComplete: (id: string) => void
  speak: (text: string) => void
  sound: boolean
  toggleSound: () => void
  difficulty: Difficulty
  onDifficultyChange: (difficulty: Difficulty) => void
  playMinutes: number
}) {
  const storageKey = `little-world-step-${kind}`
  const roundCount = kind === "stories" ? stories.length : questionRoundCount
  const stepCount = kind === "stories" ? story.length : questionsPerRound
  const [run, setRun] = useState(() => readRun(storageKey, roundCount, stepCount))
  const { round, step, solved, level } = run
  const nextRound = (round + 1) % roundCount
  const storyRound = stories[round]
  const [answer, setAnswer] = useState("")
  const [showHint, setShowHint] = useState(false)
  const [done, setDone] = useState<"earned" | "played" | null>(null)
  const [paused, setPaused] = useState(false)
  const [breakTime, setBreakTime] = useState(false)
  const roundLevel = difficulty === "Auto" ? levels[level] : difficulty
  const q = getQuestion(kind, step, roundLevel, round)
  const isCorrect = answer === q?.correct
  const stepHeading = useRef<HTMLElement>(null)
  const doneHeading = useRef<HTMLHeadingElement>(null)
  const nextQuestionButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    nextQuestionButton.current?.focus()
  }, [isCorrect])
  useEffect(() => {
    if (done) doneHeading.current?.focus()
  }, [done])

  useEffect(() => {
    if (!(playMinutes > 0)) return
    const timer = window.setTimeout(
      () => setBreakTime(true),
      playMinutes * 60_000,
    )
    return () => window.clearTimeout(timer)
  }, [playMinutes])
  useEffect(() => {
    if (kind === "create") return
    try {
      const saved = done ? { ...initialRun, round: nextRound, level } : run
      localStorage.setItem(storageKey, JSON.stringify(saved))
    } catch {
      /* Storage is optional. */
    }
  }, [done, kind, level, nextRound, run, storageKey])
  const finish = (earned: boolean) => {
    setDone(earned ? "earned" : "played")
    if (earned) {
      onComplete(kind)
      speak("Great job! You earned a star!")
    }
  }
  const resetAnswer = () => {
    setAnswer("")
    setShowHint(false)
  }
  const focusStep = () => requestAnimationFrame(() => stepHeading.current?.focus())
  const startRound = (roundNumber: number) => {
    setRun({ ...initialRun, round: roundNumber, level })
    resetAnswer()
    setDone(null)
  }
  const next = (gotIt = false) => {
    const earned = solved || gotIt
    if (step === stepCount - 1) {
      finish(kind === "stories" || earned)
      return
    }
    const nextLevel = q && difficulty === "Auto"
      ? Math.min(levels.length - 1, Math.max(0, level + (gotIt && !showHint ? 1 : -1)))
      : level
    setRun({ round, step: step + 1, solved: earned, level: nextLevel })
    resetAnswer()
    focusStep()
  }
  return (
    <Modal
      title={kind === "stories" ? storyRound.title : titles[kind]}
      wide={kind === "create"}
      onClose={onClose}
    >
      {breakTime && (
        <div className="play-reminder">
          <p role="status">Want a stretch? You can take a break whenever you like.</p>
          <button className="secondary-button" onClick={() => setBreakTime(false)}>
            Dismiss reminder
          </button>
        </div>
      )}
      {done ? (
        <div className="celebration">
          <div className="big-earned-star">
            <Icon name={done === "earned" ? "star" : "sparkles"} size={90} />
          </div>
          <h3 ref={doneHeading} tabIndex={-1}>{done === "earned" ? "You're a superstar!" : "Round complete!"}</h3>
          <p>{done === "earned" ? "You earned a star for your adventure." : "Ready to explore something new?"}</p>
          <div className="button-row">
            <button
              className="secondary-button"
              onClick={() => {
                startRound(nextRound)
                focusStep()
              }}
            >
              {kind === "stories" ? "Read another story" : kind === "create" ? "Keep drawing" : "Try another round"} <Icon name="restart" />
            </button>
            <button className="primary-button" onClick={onClose}>
              Back to my world <Icon name="home" />
            </button>
          </div>
        </div>
      ) : kind === "create" ? (
        <Drawing onComplete={() => finish(true)} speak={speak} />
      ) : (
        <>
          <div className="activity-tools">
            <span className="activity-step" role="status">
              {kind === "stories" ? "Page" : "Question"} {step + 1} of {stepCount}
            </span>
            <div className="button-row">
              <button
                className="icon-button"
                aria-label={sound ? "Turn sound off" : "Turn sound on"}
                aria-pressed={sound}
                onClick={toggleSound}
              >
                <Icon name={sound ? "sound" : "muted"} />
              </button>
              <button
                className="icon-button"
                aria-label="Start again"
                onClick={() => {
                  setPaused(false)
                  startRound(round)
                  focusStep()
                }}
              >
                <Icon name="restart" />
              </button>
              <button
                className="icon-button"
                aria-label={paused ? "Keep playing" : "Pause activity"}
                onClick={() => setPaused(!paused)}
              >
                <Icon name={paused ? "play" : "pause"} />
              </button>
              <button
                className="icon-button"
                aria-label="Read instructions aloud"
                disabled={!sound}
                onClick={() =>
                  speak(
                    kind === "stories" ? storyRound.pages[step].text : (q?.instruction ?? ""),
                  )
                }
              >
                <Icon name="play" />
              </button>
            </div>
          </div>
          {paused ? (
            <div className="pause-panel">
              <Icon name="pause" size={56} />
              <h3>Take a little break.</h3>
              <button
                className="primary-button"
                onClick={() => setPaused(false)}
              >
                Keep playing <Icon name="play" />
              </button>
            </div>
          ) : kind === "stories" ? (
            <div className="storybook">
              <label className="play-setting">
                <span>Story</span>
                <select
                  value={round}
                  onChange={(event) => startRound(Number(event.target.value))}
                >
                  {stories.map(({ title }, index) => <option key={title} value={index}>{title}</option>)}
                </select>
              </label>
              <Illustration kind={storyRound.pages[step].art} />
              <p ref={(element) => { stepHeading.current = element }} tabIndex={-1}>{storyRound.pages[step].text}</p>
              <div className="button-row">
                <button
                  className="secondary-button"
                  disabled={step === 0}
                  onClick={() => {
                    setRun({ ...run, step: step - 1 })
                    focusStep()
                  }}
                >
                  <Icon name="back" /> Back
                </button>
                <button className="primary-button" onClick={() => next()}>
                  {step === stepCount - 1 ? "The end!" : "Next page"} <Icon name="arrow" />
                </button>
              </div>
            </div>
          ) : q && (
            <div className="quiz">
              <div className="difficulty-control">
                <label className="play-setting">
                  <span>Difficulty</span>
                  <select
                    value={difficulty}
                    onChange={(event) => {
                      onDifficultyChange(event.target.value as Difficulty)
                      resetAnswer()
                    }}
                  >
                    {playDifficulties.map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                {difficulty === "Auto" && <span className="current-level">{roundLevel}</span>}
              </div>
              <h3 ref={(element) => { stepHeading.current = element }} tabIndex={-1}>{q.instruction}</h3>
              {q.stars ? (
                <div className="counting-stars" aria-hidden="true">
                  {Array.from({ length: q.stars }, (_, i) => (
                    <Icon key={i} name="star" size={60} />
                  ))}
                </div>
              ) : (
                <Illustration kind={kind} />
              )}
              <div className="answer-grid">
                {q.answers.map((option) => (
                  <button
                    key={option}
                    className={`answer-button ${
                      answer === option ? "selected-answer" : ""
                    }`}
                    aria-pressed={answer === option}
                    disabled={isCorrect}
                    onClick={() => {
                      setAnswer(option)
                      if (option !== q.correct) setShowHint(true)
                      speak(option === q.correct ? "Great job!" : q.hint)
                    }}
                  >
                    {q.shapes && (
                      <svg viewBox="0 0 80 70" aria-hidden="true">
                        {option === "Circle" ? (
                          <circle cx="40" cy="35" r="27" fill="#d6b854" />
                        ) : option === "Square" ? (
                          <rect
                            x="13"
                            y="8"
                            width="54"
                            height="54"
                            rx="5"
                            fill="#82afa8"
                          />
                        ) : (
                          <path d="m40 5 33 57H7Z" fill="#a78bcc" />
                        )}
                      </svg>
                    )}
                    {option}
                  </button>
                ))}
              </div>
              <div
                className={`quiz-feedback ${
                  isCorrect ? "correct" : ""
                }`}
                aria-live="polite"
              >
                {isCorrect ? (
                    <>
                      <Icon name="check" /> Great job! You found it.
                    </>
                ) : showHint ? q.hint : null}
              </div>
              {isCorrect ? (
                <button
                  ref={nextQuestionButton}
                  className="primary-button"
                  onClick={() => next(true)}
                >
                  {step === stepCount - 1 ? "Collect my star" : "Next question"}{" "}
                  <Icon name={step === stepCount - 1 ? "star" : "arrow"} />
                </button>
              ) : (
                <div className="button-row">
                  <button className="secondary-button" onClick={() => {
                    setShowHint(true)
                    speak(q.hint)
                  }}>Show hint</button>
                  <button className="secondary-button" onClick={() => next()}>Skip <Icon name="arrow" /></button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}

const drawingPrompts = [
  "Design a treehouse with a secret entrance.",
  "Draw a planet with weather you invent.",
  "Make a map for Pip's next adventure.",
  "Invent an animal that lives under the sea.",
]
const paperColor = "#fffdf9"
const drawingStorageKey = "little-world-drawing"
const maxUndoSteps = 15

type DrawingHistory = { frames: ImageData[]; index: number }

function captureDrawing(ctx: CanvasRenderingContext2D) {
  return ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height)
}

function Drawing({
  onComplete,
  speak,
}: {
  onComplete: () => void
  speak: (text: string) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const clearButton = useRef<HTMLButtonElement>(null)
  const keepButton = useRef<HTMLButtonElement>(null)
  const clearPromptId = useId()
  const previous = useRef<{
    pointerId: number
    x: number
    y: number
  } | null>(null)
  const [color, setColor] = useState("#8b6bc1")
  const [eraser, setEraser] = useState(false)
  const [history, setHistory] = useState<DrawingHistory | null>(null)
  const [clear, setClear] = useState(false)
  const [drawingNotice, setDrawingNotice] = useState("")
  const [saved, setSaved] = useState(false)
  const [promptIndex, setPromptIndex] = useState(-1)
  const colors = [
    "#8b6bc1",
    "#ee9b63",
    "#e5829b",
    "#74aeb9",
    "#81ad88",
    "#efc458",
    "#3e394b",
  ]
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d", { willReadFrequently: true })
    if (!ctx) return
    ctx.fillStyle = paperColor
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)

    let savedDrawing = ""
    try {
      savedDrawing = localStorage.getItem(drawingStorageKey) ?? ""
    } catch {
      /* Drawing still works when browser storage is unavailable. */
    }
    const beginHistory = () => setHistory({ frames: [captureDrawing(ctx)], index: 0 })
    if (!savedDrawing.startsWith("data:image/png;base64,")) {
      beginHistory()
      return
    }
    const image = new Image()
    image.onload = () => {
      ctx.drawImage(image, 0, 0)
      beginHistory()
    }
    image.onerror = beginHistory
    image.src = savedDrawing
    return () => {
      image.onload = null
      image.onerror = null
    }
  }, [])
  useEffect(() => {
    if (clear) keepButton.current?.focus()
  }, [clear])

  const dismissClear = () => {
    setClear(false)
    clearButton.current?.focus()
  }
  const preserveDrawing = (canvas: HTMLCanvasElement) => {
    try {
      localStorage.setItem(drawingStorageKey, canvas.toDataURL("image/png"))
    } catch {
      /* A drawing can always be downloaded with Save. */
    }
  }
  const recordEdit = (ctx: CanvasRenderingContext2D) => {
    if (!history) return
    const frame = captureDrawing(ctx)
    // Erasing blank paper is not a new edit and should preserve redo.
    const previousPixels = new Uint32Array(history.frames[history.index].data.buffer)
    const pixels = new Uint32Array(frame.data.buffer)
    if (pixels.every((pixel, index) => pixel === previousPixels[index])) return

    const frames = [...history.frames.slice(0, history.index + 1), frame].slice(-(maxUndoSteps + 1))
    setHistory({ frames, index: frames.length - 1 })
    setSaved(false)
    setDrawingNotice("")
    preserveDrawing(ctx.canvas)
  }
  const moveHistory = (direction: -1 | 1) => {
    if (!history || previous.current || clear) return
    const index = history.index + direction
    const frame = history.frames[index]
    const ctx = canvasRef.current?.getContext("2d")
    if (!frame || !ctx) return

    ctx.putImageData(frame, 0, 0)
    setHistory({ frames: history.frames, index })
    setSaved(false)
    setDrawingNotice(direction === -1 ? "Change undone." : "Change restored.")
    preserveDrawing(ctx.canvas)
  }
  const clearDrawing = () => {
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx || !history || previous.current) return
    ctx.fillStyle = paperColor
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    recordEdit(ctx)
    setDrawingNotice("Drawing cleared.")
    dismissClear()
  }
  const paint = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const rect = canvas.getBoundingClientRect()
    const scaleX = canvas.width / canvas.clientWidth
    const scaleY = canvas.height / canvas.clientHeight
    const x = (event.clientX - rect.left - canvas.clientLeft) * scaleX
    const y = (event.clientY - rect.top - canvas.clientTop) * scaleY
    const start = previous.current
    if (start?.x === x && start.y === y) return

    const paintColor = eraser ? paperColor : color
    const width = eraser ? Math.max(24, 16 * scaleX) : 9
    ctx.beginPath()
    if (start) {
      ctx.moveTo(start.x, start.y)
      ctx.lineTo(x, y)
      ctx.strokeStyle = paintColor
      ctx.lineWidth = width
      ctx.lineCap = "round"
      ctx.stroke()
    } else {
      ctx.arc(x, y, width / 2, 0, Math.PI * 2)
      ctx.fillStyle = paintColor
      ctx.fill()
    }
    previous.current = { pointerId: event.pointerId, x, y }
  }
  const endStroke = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (previous.current?.pointerId !== event.pointerId) return
    previous.current = null
    const ctx = event.currentTarget.getContext("2d")
    if (ctx) recordEdit(ctx)
  }
  const stamp = () => {
    const ctx = canvasRef.current?.getContext("2d")
    if (!ctx || !history || previous.current || clear) return
    const centerX = 100 + Math.random() * 650
    const centerY = 80 + Math.random() * 340
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 20 : 44
      const a = (i * Math.PI) / 5 - Math.PI / 2
      ctx.lineTo(centerX + Math.cos(a) * r, centerY + Math.sin(a) * r)
    }
    ctx.closePath()
    ctx.fill()
    recordEdit(ctx)
  }
  const save = () => {
    const link = document.createElement("a")
    link.download = "my-little-masterpiece.png"
    link.href = canvasRef.current!.toDataURL("image/png")
    link.click()
    setSaved(true)
    speak("Your masterpiece is saved!")
  }
  return (
    <div className="drawing" onKeyDown={(event) => {
      if (clear || !(event.ctrlKey || event.metaKey) || event.altKey) return
      const key = event.key.toLowerCase()
      if (key !== "z" && key !== "y") return
      event.preventDefault()
      moveHistory(key === "y" || event.shiftKey ? 1 : -1)
    }}>
      <div className="drawing-ideas">
        <button
          className="secondary-button"
          onClick={() => setPromptIndex((index) => (index + 1) % drawingPrompts.length)}
        >
          {promptIndex < 0 ? "Give me a drawing idea" : "Another idea"} <Icon name="sparkles" size={18} />
        </button>
        <p role="status">{drawingPrompts[promptIndex]}</p>
      </div>
      <div className="drawing-toolbar">
        <button
          className={`icon-button ${!eraser ? "tool-active" : ""}`}
          onClick={() => setEraser(false)}
          aria-label="Brush"
          aria-pressed={!eraser}
        >
          <Icon name="brush" />
        </button>
        <button
          className={`secondary-button drawing-tool ${eraser ? "tool-active" : ""}`}
          onClick={() => setEraser(true)}
          type="button"
          aria-pressed={eraser}
        >
          <Icon name="eraser" size={19} /> Eraser
        </button>
        <div className="color-tools">
          {colors.map((c) => (
            <button
              key={c}
              style={{ backgroundColor: c }}
              className={`color-swatch ${color === c ? "color-active" : ""}`}
              aria-label={`Choose ${({ "#8b6bc1": "purple", "#ee9b63": "orange", "#e5829b": "pink", "#74aeb9": "blue", "#81ad88": "green", "#efc458": "yellow", "#3e394b": "dark" } as Record<string, string>)[c]}`}
              aria-pressed={color === c}
              onClick={() => {
                setColor(c)
                setEraser(false)
              }}
            />
          ))}
        </div>
        <button
          className="icon-button"
          aria-label="Add a star sticker"
          disabled={!history}
          onClick={stamp}
        >
          <Icon name="star" />
        </button>
        <button
          className="secondary-button drawing-tool"
          type="button"
          aria-disabled={clear || !history || history.index === 0}
          aria-keyshortcuts="Control+Z Meta+Z"
          onClick={() => moveHistory(-1)}
        >
          <Icon name="undo" size={19} /> Undo
        </button>
        <button
          className="secondary-button drawing-tool"
          type="button"
          aria-disabled={clear || !history || history.index === history.frames.length - 1}
          aria-keyshortcuts="Control+Y Meta+Y Control+Shift+Z Meta+Shift+Z"
          onClick={() => moveHistory(1)}
        >
          <Icon name="redo" size={19} /> Redo
        </button>
        <button
          className="secondary-button drawing-tool"
          type="button"
          ref={clearButton}
          disabled={!history}
          aria-expanded={clear}
          onClick={() => {
            if (previous.current) return
            setDrawingNotice("")
            setClear(true)
          }}
        >
          <Icon name="trash" size={19} /> Clear drawing
        </button>
      </div>
      {clear && (
        <section className="clear-confirm" aria-labelledby={clearPromptId} onKeyDown={(event) => {
          if (event.key !== "Escape") return
          event.preventDefault()
          dismissClear()
        }}>
          <h3 id={clearPromptId}>Clear the whole drawing?</h3>
          <div className="button-row">
            <button className="secondary-button" type="button" ref={keepButton} onClick={dismissClear}>
              Keep my picture
            </button>
            <button className="primary-button" type="button" onClick={clearDrawing}>
              Yes, clear drawing
            </button>
          </div>
        </section>
      )}
      <p className="sr-only" role="status">{drawingNotice}</p>
      <canvas
        ref={canvasRef}
        width="900"
        height="500"
        tabIndex={0}
        aria-label="Drawing canvas. Draw or erase with a mouse or finger, or use the star sticker button with your keyboard."
        onPointerDown={(event) => {
          if (!history || clear || previous.current || event.button !== 0) return
          event.preventDefault()
          event.currentTarget.focus({ preventScroll: true })
          event.currentTarget.setPointerCapture(event.pointerId)
          paint(event)
        }}
        onPointerMove={(event) => {
          if (previous.current?.pointerId === event.pointerId) paint(event)
        }}
        onPointerUp={(event) => {
          if (previous.current?.pointerId === event.pointerId) paint(event)
          endStroke(event)
        }}
        onPointerCancel={endStroke}
        onLostPointerCapture={endStroke}
      />
      <div className="button-row">
        <button className="secondary-button" onClick={save} disabled={!history}>
          <Icon name="save" />
          {saved ? "Saved! Save again" : "Save my picture"}
        </button>
        <button className="primary-button" onClick={onComplete}>
          All finished <Icon name="check" />
        </button>
      </div>
    </div>
  )
}
