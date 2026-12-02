import { createLayout, stagger } from "animejs"
import { useEffect, useRef, useState } from "react"
import { flushSync } from "react-dom"
import Icon, { type IconName } from "./components/Icon"
import Illustration, {
  Fox,
  StorybookDoodles,
  type World,
} from "./components/Illustration"
import Modal from "./components/Modal"
import Adventure, { playDifficulties, type Difficulty } from "./activities/Adventure"
import GuardianSignIn from "./auth/GuardianSignIn.jsx"
import usePicks, { type CatalogPick } from "./hooks/usePicks"
import usePlayPreferences, { breakReminderMinutes } from "./hooks/usePlayPreferences"
import useProgress, { explorerAvatars, explorerNames } from "./hooks/useProgress"
import Catalog, { type CatalogItem, type CatalogKind } from "./requests/Catalog"
import MyPicks, { PickDetails } from "./requests/MyPicks"
import RequestsPanel from "./requests/RequestsPanel.jsx"
import type { GuardianSession } from "./requests/requests-api.js"

type Page = "Home" | "Play" | "Shop" | "Workshops" | "Create" | "My Stars"
const nav: {
  name: Page
  icon: IconName
}[] = [
  { name: "Home", icon: "home" },
  { name: "Play", icon: "games" },
  { name: "Shop", icon: "bag" },
  { name: "Workshops", icon: "learn" },
  { name: "Create", icon: "brush" },
]
const worlds: {
  id: World
  title: string
  description: string
  tag: string
  icon: IconName
}[] = [
  {
    id: "abc",
    title: "ABC Land",
    description: "Word puzzles and language quests",
    tag: "Learn",
    icon: "learn",
  },
  {
    id: "numbers",
    title: "Number World",
    description: "Maths puzzles and number patterns",
    tag: "Learn",
    icon: "learn",
  },
  {
    id: "games",
    title: "Game Zone",
    description: "Crack patterns, shapes and secret codes",
    tag: "Play",
    icon: "games",
  },
  {
    id: "stories",
    title: "Story Forest",
    description: "Read short adventures with Pip",
    tag: "Read",
    icon: "book",
  },
  {
    id: "create",
    title: "Creative Corner",
    description: "Draw freely or try a picture idea",
    tag: "Make",
    icon: "brush",
  },
  {
    id: "explore",
    title: "Discovery World",
    description: "Explore nature, light and space",
    tag: "Explore",
    icon: "globe",
  },
]

const activityCategories = {
  All: { icon: "sparkles", worlds: worlds.map((world) => world.id) },
  Learn: { icon: "learn", worlds: ["abc", "numbers", "explore"] },
  Games: { icon: "games", worlds: ["games", "numbers"] },
  Stories: { icon: "book", worlds: ["stories"] },
  Create: { icon: "brush", worlds: ["create"] },
} satisfies Record<string, { icon: IconName; worlds: World[] }>
type ActivityCategory = keyof typeof activityCategories
const heroSubtitle = "Big possibilities."
const reducedMotionQuery = "(prefers-reduced-motion: reduce)"

const pageIntro: Record<Exclude<Page, "Home">, { title: string; description: string }> = {
  Play: { title: "Choose your adventure.", description: "Find puzzles, games and stories to explore at your pace." },
  Shop: { title: "Less scrolling. More making.", description: "Explore activity kits and pick something you'd like to make." },
  Workshops: { title: "A little spark. A big idea.", description: "See what you can make, read, and explore in each workshop." },
  Create: { title: "Imagine. Make. Smile.", description: "Pick your colours and see where your ideas take you." },
  "My Stars": { title: "Look at you shine!", description: "Every star is something wonderful you tried." },
}

export default function App() {
  const [page, setPage] = useState<Page>("Home")
  const [activityCategory, setActivityCategory] = useState<ActivityCategory>("All")
  const [activity, setActivity] = useState<World | null>(null)
  const [modal, setModal] = useState<"avatar" | "parent" | "guardian-sign-in" | "accessibility" | "pick-details" | "picks" | CatalogKind | null>(null)
  const [guardianSession, setGuardianSession] = useState<GuardianSession | null>(null)
  const main = useRef<HTMLElement>(null)
  const worldGrid = useRef<HTMLDivElement>(null)
  const worldLayout = useRef<ReturnType<typeof createLayout> | null>(null)
  const dialogOpener = useRef<HTMLButtonElement>(null)
  const [selectedItem, setSelectedItem] = useState<{ kind: CatalogKind; item: CatalogItem } | null>(null)
  const [childRequestToReview, setChildRequestToReview] = useState<CatalogPick | null>(null)
  const [homeMotionPaused, setHomeMotionPaused] = useState(false)
  const { preferences, updatePreferences } = usePlayPreferences()
  const { sound, largeText, reducedMotion, difficulty, breakReminder } = preferences
  const { progress, complete, setAvatar } = useProgress()
  const activeExplorer = explorerNames[progress.avatar]
  const { picks, savePick, removePick, updatePickRequest } = usePicks()
  const childRequests = picks.filter((pick) => pick.requestUpdate?.status === "pending")
  const selectedPick = selectedItem && picks.find((pick) =>
    pick.kind === selectedItem.kind && pick.id === selectedItem.item.id)
  const openParent = (trigger: HTMLButtonElement) => {
    dialogOpener.current = trigger
    setModal("parent")
  }
  const speak = (text: string) => {
    if (!sound || !("speechSynthesis" in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 0.85
    utterance.pitch = 1.15
    window.speechSynthesis.speak(utterance)
  }
  useEffect(
    () => () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel()
    },
    [],
  )
  useEffect(() => {
    const query = window.matchMedia(reducedMotionQuery)
    const stopLayout = () => {
      worldLayout.current?.revert()
      worldLayout.current = null
    }
    query.addEventListener("change", stopLayout)
    return () => {
      query.removeEventListener("change", stopLayout)
      stopLayout()
    }
  }, [page, reducedMotion, homeMotionPaused])

  const scrollBehavior = (): ScrollBehavior =>
    reducedMotion || window.matchMedia(reducedMotionQuery).matches ? "instant" : "smooth"
  const filterWorlds = (category: ActivityCategory) => {
    if (category === activityCategory) return

    worldLayout.current?.revert()
    worldLayout.current = null
    if (!worldGrid.current || homeMotionPaused || scrollBehavior() === "instant") {
      setActivityCategory(category)
      return
    }

    // Only record tiles that are part of the next category.
    const tiles = activityCategories[category].worlds.map((world) => `[data-world="${world}"]`).join(", ")
    const layout = createLayout(worldGrid.current, {
      children: tiles,
      duration: 260,
      ease: "out(3)",
      enterFrom: { opacity: 0.7, transform: "translateY(6px)" },
    })
    worldLayout.current = layout
    layout.update(() => {
      flushSync(() => setActivityCategory(category))
    }, { delay: stagger(20) })
  }
  const go = (name: Page) => {
    setPage(name)
    if (name === "Home" || name === "Play") setActivityCategory("All")
    window.scrollTo({ top: 0, behavior: scrollBehavior() })
    requestAnimationFrame(() => main.current?.focus({ preventScroll: true }))
  }
  const toggleSound = () => {
    if (sound && "speechSynthesis" in window) window.speechSynthesis.cancel()
    updatePreferences({ sound: !sound })
    if (!sound && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(
        "Hello, little explorer! I'm Pip. Let's discover something wonderful.",
      )
      u.rate = 0.85
      window.speechSynthesis.speak(u)
    }
  }
  const canFilterWorlds = page === "Home" || page === "Play"
  const visibleWorlds = worlds.filter((world) => {
    if (page === "Create") return world.id === "create"
    return !canFilterWorlds || activityCategories[activityCategory].worlds.some((id) => id === world.id)
  })
  const catalogKind = page === "Shop" ? "products" : page === "Workshops" ? "services" : null
  const comfortSettings = (
    <>
      <label className="setting-row">
        <span>Spoken instructions</span>
        <input type="checkbox" checked={sound} onChange={toggleSound} />
      </label>
      <label className="setting-row">
        <span>Larger text</span>
        <input type="checkbox" checked={largeText} onChange={(event) => updatePreferences({ largeText: event.target.checked })} />
      </label>
      <label className="setting-row">
        <span>Less animation</span>
        <input type="checkbox" checked={reducedMotion} onChange={(event) => updatePreferences({ reducedMotion: event.target.checked })} />
      </label>
    </>
  )
  return (
    <div
      className={`app ${largeText ? "large-text" : ""} ${
        reducedMotion ? "reduce-motion" : ""
      }`}
    >
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <div className="utility-bar">
        <span>Ages 8–12</span>
        <div>
          <button type="button" onClick={() => setModal("accessibility")}>Accessibility</button>
          <button type="button" onClick={(event) => openParent(event.currentTarget)}>
            Parents/guardian
          </button>
        </div>
      </div>
      <header className="site-header">
        <div className="header-inner">
          <button
            className="brand"
            onClick={() => go("Home")}
            aria-label="Little World home"
          >
            <span className="brand-icon">
              <Icon name="sparkles" size={25} />
            </span>
            <span>
              little<span className="brand-world">world</span>
              <span className="brand-dot">.</span>
            </span>
          </button>
          <nav className="desktop-nav" aria-label="Main navigation">
            {nav.map((n) => (
              <button
                key={n.name}
                onClick={() => go(n.name)}
                className={`nav-button ${page === n.name ? "nav-active" : ""}`}
                aria-current={page === n.name ? "page" : undefined}
              >
                <Icon name={n.icon} size={20} />
                {n.name}
              </button>
            ))}
          </nav>
          <div className="header-controls">
            <button
              className="star-counter"
              onClick={() => go("My Stars")}
              aria-label={`${progress.stars} stars collected. View my stars.`}
            >
              <Icon name="star" size={22} />
              <span>{progress.stars}</span>
            </button>
            <button
              className={`sound-button icon-button ${sound ? "sound-on" : ""}`}
              onClick={toggleSound}
              aria-label={sound ? "Turn sound off" : "Turn sound on"}
              aria-pressed={sound}
            >
              <Icon name={sound ? "sound" : "muted"} size={22} />
            </button>
            <button
              className="avatar-button"
              aria-label="Choose your explorer avatar"
              onClick={() => setModal("avatar")}
            >
              <svg viewBox="70 20 190 190" aria-hidden="true">
                <Fox variant={progress.avatar} />
              </svg>
            </button>
          </div>
        </div>
      </header>
      <main className="main-container" id="main-content" ref={main} tabIndex={-1}>
        {page === "Home" ? (
          <section className="hero" data-motion-paused={homeMotionPaused}>
            <div className="hero-globe" aria-hidden="true" />
            <div className="hero-copy">
              <div className="greeting-pill">
                <span className="tiny-sun">
                  <Icon name="sparkles" size={15} />
                </span>{" "}
                Learn, play and create
              </div>
              <h1>
                Small world.{" "}
                <span className="hero-title-line">
                  <span className="sr-only">{heroSubtitle}</span>
                  <span aria-hidden="true">
                    {Array.from(heroSubtitle, (letter, index) => (
                      <span
                        className="hero-letter"
                        style={{ animationDelay: `${140 + index * 54}ms` }}
                        key={index}
                      >
                        {letter}
                      </span>
                    ))}
                  </span>
                </span>
              </h1>
              <p>
                Play your way. Make something great.
              </p>
              <button
                className="primary-button explore-button"
                onClick={() => {
                  const section = document.getElementById("worlds")
                  section?.focus({ preventScroll: true })
                  section?.scrollIntoView({ behavior: scrollBehavior(), block: "start" })
                }}
              >
                Find your next adventure <Icon name="arrow" size={21} />
              </button>
              <div className="hero-links">
                <button type="button" onClick={() => go("Shop")}>
                  Explore activity kits <Icon name="arrow" size={17} />
                </button>
                <button type="button" onClick={() => go("Workshops")}>
                  Discover workshops <Icon name="arrow" size={17} />
                </button>
              </div>
              <button
                className="hero-motion-button"
                type="button"
                onClick={() => setHomeMotionPaused((paused) => !paused)}
              >
                <Icon name={homeMotionPaused ? "play" : "pause"} size={15} />
                {homeMotionPaused ? "Play animations" : "Pause animations"}
              </button>
            </div>
            <StorybookDoodles paused={homeMotionPaused} reducedMotion={reducedMotion} />
          </section>
        ) : (
          <section className="page-intro">
            <h1>{pageIntro[page].title}</h1>
            <p>{pageIntro[page].description}</p>
          </section>
        )}
        {catalogKind ? (
          <>
            <div className="catalog-toolbar">
              <button className="secondary-button picks-button" type="button" onClick={(event) => {
                dialogOpener.current = event.currentTarget
                setModal("picks")
              }}>
                <Icon name="star" size={18} /> My picks <span className="picks-count">{picks.length}</span>
              </button>
            </div>
            <Catalog
              key={catalogKind}
              kind={catalogKind}
              picks={picks}
              onView={(item, trigger) => {
                dialogOpener.current = trigger
                setSelectedItem({ kind: catalogKind, item })
                setModal("pick-details")
              }}
            />
          </>
        ) : page === "My Stars" ? (
          <section className="rewards-page">
            <div className="reward-summary">
              <Icon name="star" size={72} />
              <h2>
                {progress.stars} happy little{" "}
                {progress.stars === 1 ? "star" : "stars"}
              </h2>
              <p>
                {progress.stars
                  ? "Keep exploring. Your world is growing!"
                  : "Your adventure starts here. Try an activity to earn your first star!"}
              </p>
              <button className="primary-button" onClick={() => go("Home")}>
                Find an adventure <Icon name="arrow" />
              </button>
            </div>
            <div className="badge-grid">
              {worlds.map((w) => (
                <div
                  key={w.id}
                  className={`achievement ${
                    progress.completed.includes(w.id) ? "earned" : ""
                  }`}
                >
                  <Illustration kind={w.id} />
                  <h3>
                    {w.title
                      .replace("Land", "Explorer")
                      .replace("World", "Star")
                      .replace("Zone", "Hero")}
                  </h3>
                  <span>
                    {progress.completed.includes(w.id) ? (
                      <>
                        <Icon name="check" size={18} /> You did it!
                      </>
                    ) : (
                      "Your next little victory"
                    )}
                  </span>
                </div>
              ))}
            </div>
          </section>
        ) : (
          <>
            <section className="worlds-section" id="worlds" tabIndex={-1} aria-labelledby="worlds-title">
              <div className="section-heading">
                <div>
                  <h2 id="worlds-title">
                    {page === "Home"
                      ? "Where will you go today?"
                      : page === "Create" ? "Creative Corner" : "Explore the worlds"}
                  </h2>
                  {page === "Home" && <p>Pick a category or jump into any world.</p>}
                </div>
              </div>
              {canFilterWorlds && (
                <>
                  <div className="activity-filters" role="group" aria-label="Filter activities">
                    {(Object.keys(activityCategories) as ActivityCategory[]).map((category) => (
                      <button
                        className="secondary-button"
                        type="button"
                        data-category={category}
                        aria-pressed={activityCategory === category}
                        key={category}
                        onClick={() => filterWorlds(category)}
                      >
                        <span className="activity-filter-icon">
                          <Icon name={activityCategories[category].icon} size={18} />
                        </span>
                        <span>{category}</span>
                      </button>
                    ))}
                  </div>
                  <p className="sr-only" role="status">
                    {visibleWorlds.length} {visibleWorlds.length === 1 ? "world" : "worlds"} shown
                  </p>
                </>
              )}
              <div
                ref={worldGrid}
                className={`world-grid ${
                  page !== "Home" ? "filtered-grid" : ""
                }`}
              >
                {visibleWorlds.map((w) => (
                  <div className="world-grid-tile" data-world={w.id} key={w.id}>
                    <button
                      className={`activity-card card-${w.id}`}
                      onClick={() => {
                        setActivity(w.id)
                        speak(`Welcome to ${w.title}. Let's explore!`)
                      }}
                    >
                      <span className="card-art">
                        <Illustration kind={w.id} />
                        {progress.completed.includes(w.id) && (
                          <span
                            className="completed-badge"
                            aria-label="Completed"
                          >
                            <Icon name="check" size={15} />
                          </span>
                        )}
                      </span>
                      <h3>{w.title}</h3>
                      <p>{w.description}</p>
                      <span className="card-bottom">
                        <span>
                          <Icon name={w.icon} size={15} /> {w.tag}
                        </span>
                        <span className="card-arrow">
                          <Icon name="arrow" size={19} />
                        </span>
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
            {page === "Home" && <section className="bottom-panels">
              <div className="daily-adventure">
                <div className="daily-art">
                  <Illustration kind="numbers" />
                </div>
                <div className="daily-copy">
                  <span className="eyebrow">
                    <span className="purple-dot" /> TODAY'S LITTLE ADVENTURE
                  </span>
                  <h3>A sky full of stars</h3>
                  <p>Can you solve Pip's star puzzles?</p>
                  <span className="daily-meta">
                    <span>
                      <Icon name="star" size={15} /> Earn a star
                    </span>
                    <span className="meta-dot">·</span> 2–3 min of fun
                  </span>
                </div>
                <button
                  className="primary-button daily-button"
                  onClick={() => setActivity("numbers")}
                >
                  Let's play <Icon name="play" size={17} />
                </button>
              </div>
              <button className="progress-panel" onClick={() => go("My Stars")}>
                <div className="progress-panel-head">
                  <span className="progress-title">
                    Little steps, big smiles
                  </span>
                  <Icon name="arrow" size={20} />
                </div>
                <div
                  className="progress-stars"
                  aria-label={`${Math.min(progress.stars, 5)} of 5 adventure stars`}
                >
                  {[0, 1, 2, 3, 4].map((i) => (
                    <Icon
                      key={i}
                      name="star"
                      size={33}
                      className={i < progress.stars ? "star-earned" : ""}
                    />
                  ))}
                </div>
                <p>
                  {progress.stars
                    ? "Look how far you've come, explorer!"
                    : "Your first star is just an adventure away!"}
                </p>
              </button>
            </section>}
          </>
        )}
        {page === "Home" && (
          <section className="family-links" aria-label="Kits and workshops">
            <button className="family-card card-create" type="button" onClick={() => go("Shop")}>
              <span className="family-icon"><Icon name="bag" size={27} /></span>
              <span className="family-copy"><strong>Activity kits</strong><span>Take your creativity off-screen.</span></span>
              <Icon name="arrow" size={20} />
            </button>
            <button className="family-card card-explore" type="button" onClick={() => go("Workshops")}>
              <span className="family-icon"><Icon name="learn" size={27} /></span>
              <span className="family-copy"><strong>Workshops</strong><span>Try something new together.</span></span>
              <Icon name="arrow" size={20} />
            </button>
          </section>
        )}
        <section className="pip-note">
          <span className="pip-mini">
            <svg viewBox="70 20 190 190" aria-hidden="true">
              <Fox />
            </svg>
          </span>
          <p>
            “You don't have to be perfect. Just be curious.” <span>— Pip</span>
          </p>
          <Icon name="heart" size={19} />
        </section>
      </main>
      <footer className="site-footer">
        <span>
          <Icon name="heart" size={15} /> A safe little space to learn, play &
          grow.
        </span>
        <div>
          <span>No ads. Just adventures.</span>
          <span className="footer-dot">·</span>
          <button
            onClick={(event) => openParent(event.currentTarget)}
          >
            Parents/guardian{" "}
            <Icon name="arrow" size={15} />
          </button>
        </div>
      </footer>
      <nav className="mobile-nav" aria-label="Mobile navigation">
        {nav.map((n) => (
          <button
            key={n.name}
            onClick={() => go(n.name)}
            className={page === n.name ? "nav-active" : ""}
            aria-current={page === n.name ? "page" : undefined}
          >
            <Icon name={n.icon} size={23} />
            <span>{n.name}</span>
          </button>
        ))}
      </nav>
      {activity && (
        <Adventure
          key={activity}
          kind={activity}
          speak={speak}
          sound={sound}
          toggleSound={toggleSound}
          difficulty={difficulty}
          onDifficultyChange={(difficulty) => updatePreferences({ difficulty })}
          playMinutes={breakReminder}
          onComplete={complete}
          onClose={() => {
            setActivity(null)
            if ("speechSynthesis" in window) window.speechSynthesis.cancel()
          }}
        />
      )}
      {modal === "avatar" && (
        <Modal title="Who's exploring today?" onClose={() => setModal(null)}>
          <p className="modal-description">Pick your little adventure buddy.</p>
          <div className="avatar-choices">
            {explorerAvatars.map((a) => (
              <button
                key={a}
                className={progress.avatar === a ? "avatar-selected" : ""}
                onClick={() => {
                  setAvatar(a)
                  setModal(null)
                }}
              >
                <svg viewBox="70 20 190 190" aria-hidden="true">
                  <Fox variant={a} />
                </svg>
                <span>{explorerNames[a]}</span>
                {progress.avatar === a && <Icon name="check" size={18} />}
              </button>
            ))}
          </div>
          <p className="privacy-note">
            <Icon name="lock" size={16} /> No names or photos needed. Just
            imagination.
          </p>
        </Modal>
      )}
      {modal === "parent" && (
        <Modal title="Parents/guardian" onClose={() => setModal(null)} returnFocus={dialogOpener}>
          <div className="parent-dashboard">
            <div className="request-card">
              <div className="flex items-center gap-3">
                <div className="pip-mini shrink-0" aria-hidden="true">
                  <svg viewBox="70 20 190 190"><Fox variant={progress.avatar} /></svg>
                </div>
                <div>
                  <p>Active explorer <strong>{activeExplorer}</strong></p>
                  <p role="status">{guardianSession ? "Guardian signed in" : "Guardian signed out"}</p>
                </div>
              </div>
              <button
                className={guardianSession ? "secondary-button" : "primary-button"}
                type="button"
                onClick={() => {
                  if (guardianSession) setGuardianSession(null)
                  else setModal("guardian-sign-in")
                }}
              >
                {guardianSession ? "Sign out" : "Sign in"}
              </button>
            </div>
            <h3>Child requests</h3>
            {childRequests.length ? (
              <ul className="request-list" aria-label="Child requests waiting for review">
                {childRequests.map((pick) => (
                  <li className="request-card" key={`${pick.kind}-${pick.id}`}>
                    <div>
                      <strong>{pick.name}</strong>
                      <p>{pick.kind === "services" ? "Workshop" : `Activity kit · Quantity ${pick.quantity}`}</p>
                      {pick.requestUpdate?.status === "pending" && pick.requestUpdate.explorerName && (
                        <p>Asked by {pick.requestUpdate.explorerName}</p>
                      )}
                    </div>
                    <button
                      className="secondary-button"
                      type="button"
                      aria-label={`Review child request: ${pick.name}`}
                      onClick={() => {
                        setChildRequestToReview(pick)
                        setModal(pick.kind)
                      }}
                    >
                      Review request
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p>No child requests waiting for review.</p>}
            <div className="button-row grown-ups-actions">
              <button className="primary-button" type="button" onClick={() => setModal("products")}>
                Kit requests <Icon name="arrow" />
              </button>
              <button className="primary-button" type="button" onClick={() => setModal("services")}>
                Workshop requests <Icon name="arrow" />
              </button>
            </div>
            <p>Request updates for saved items appear in My picks on this device.</p>
            <div className="parent-stats">
              <div>
                <strong>{progress.stars}</strong>
                <span>Stars earned</span>
              </div>
              <div>
                <strong>{progress.sessions}</strong>
                <span>Activities finished</span>
              </div>
              <div>
                <strong>{progress.completed.length}</strong>
                <span>Worlds explored</span>
              </div>
            </div>
            <h3>Learning & play</h3>
            <div className="parent-practice">
              {worlds.map((w) => (
                <div key={w.id}>
                  <span>{w.title}</span>
                  <span>
                    {progress.completed.includes(w.id)
                      ? "Explored"
                      : "Ready to discover"}
                  </span>
                </div>
              ))}
            </div>
            <h3>Make it feel right</h3>
            {comfortSettings}
            <label className="setting-row">
              <span>Difficulty</span>
              <select
                value={difficulty}
                onChange={(event) => updatePreferences({ difficulty: event.target.value as Difficulty })}
              >
                {playDifficulties.map((option) => <option key={option}>{option}</option>)}
              </select>
            </label>
            <label className="setting-row">
              <span>Break reminder</span>
              <select
                value={breakReminder}
                onChange={(event) => updatePreferences({ breakReminder: Number(event.target.value) })}
              >
                {breakReminderMinutes.map((minutes) => (
                  <option key={minutes} value={minutes}>{minutes ? `${minutes} minutes` : "Off"}</option>
                ))}
              </select>
            </label>
            <p className="privacy-note">
              <Icon name="lock" size={17} /> Activity progress stays on this device.
            </p>
          </div>
        </Modal>
      )}
      {modal === "guardian-sign-in" && (
        <Modal title="Parents/guardian" onClose={() => setModal("parent")} returnFocus={dialogOpener}>
          <div className="request-panel">
            <GuardianSignIn onSignedIn={(session) => {
              setGuardianSession(session)
              setModal("parent")
            }} />
          </div>
        </Modal>
      )}
      {modal === "accessibility" && (
        <Modal title="Accessibility" onClose={() => setModal(null)}>
          <p className="modal-description">Choose how you like to explore.</p>
          {comfortSettings}
        </Modal>
      )}
      {modal === "pick-details" && selectedItem && (
        <Modal title={selectedItem.item.name} returnFocus={dialogOpener} onClose={() => {
          setSelectedItem(null)
          setModal(null)
        }}>
          <PickDetails
            kind={selectedItem.kind}
            item={selectedItem.item}
            savedQuantity={selectedPick?.quantity}
            onSave={(quantity) => savePick(selectedItem.kind, selectedItem.item, quantity)}
            onViewPicks={() => {
              setSelectedItem(null)
              setModal("picks")
            }}
          />
        </Modal>
      )}
      {modal === "picks" && (
        <Modal title="My picks" returnFocus={dialogOpener} onClose={() => setModal(null)}>
          <MyPicks
            picks={picks}
            onAsk={(pick) => updatePickRequest(pick.kind, pick.id, { status: "pending", explorerName: activeExplorer })}
            onRemove={removePick}
          />
        </Modal>
      )}
      {(modal === "products" || modal === "services") && (
        <Modal key={modal} title={modal === "products" ? "Kit requests" : "Workshop requests"}
          onClose={() => {
            setChildRequestToReview(null)
            setModal(null)
          }} returnFocus={dialogOpener}>
          <RequestsPanel
            kind={modal}
            picks={picks}
            initialChildRequest={childRequestToReview}
            session={guardianSession}
            onSessionChange={setGuardianSession}
            onRequestUpdate={updatePickRequest}
            onBack={() => {
              setChildRequestToReview(null)
              setModal("parent")
            }}
          />
        </Modal>
      )}
    </div>
  )
}
