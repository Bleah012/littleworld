import { useEffect, useState } from "react"
import Icon from "../components/Icon"
import Illustration, { type World } from "../components/Illustration"
import type { CatalogPick } from "../hooks/usePicks"
import { apiRequest } from "./requests-api.js"

export type CatalogKind = "products" | "services"

export type CatalogItem = {
  id: string
  name: string
  description: string
  durationMinutes?: number
}

const illustrations: Record<CatalogKind, readonly World[]> = {
  products: ["explore", "create", "games"],
  services: ["create", "explore", "stories"],
}

export default function Catalog({
  kind,
  picks,
  onView,
}: {
  kind: CatalogKind
  picks: CatalogPick[]
  onView: (item: CatalogItem, trigger: HTMLButtonElement) => void
}) {
  const [items, setItems] = useState<CatalogItem[] | null>(null)
  const [error, setError] = useState("")
  const [attempt, setAttempt] = useState(0)
  const artwork = illustrations[kind]
  const isWorkshop = kind === "services"
  const label = isWorkshop ? "workshops" : "activity kits"
  const viewLabel = isWorkshop ? "View workshop" : "View kit"

  useEffect(() => {
    const controller = new AbortController()
    apiRequest(`/${kind}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setItems(data[kind])
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(failure instanceof Error ? failure.message : "The catalog could not be loaded.")
        }
      })
    return () => controller.abort()
  }, [kind, attempt])

  return (
    <section className="catalog-section" aria-label={isWorkshop ? "Workshop catalog" : "Activity kit catalog"}>
      {error ? (
        <div className="catalog-status">
          <p role="alert">{error}</p>
          <button className="secondary-button" type="button" onClick={() => {
            setError("")
            setAttempt((current) => current + 1)
          }}>Try again</button>
        </div>
      ) : items === null ? (
        <p className="catalog-status" role="status">Loading {label}…</p>
      ) : items.length === 0 ? (
        <p className="catalog-status">No {label} are available right now.</p>
      ) : (
        <div className="catalog-grid">
          {items.map((item, index) => {
            const art = artwork[index % artwork.length]
            const pick = picks.find((entry) => entry.kind === kind && entry.id === item.id)
            return (
              <article className={`catalog-card card-${art}`} key={item.id}>
                <div className="catalog-art" aria-hidden="true">
                  <Illustration kind={art} />
                </div>
                <div className="catalog-copy">
                  <h2>{item.name}</h2>
                  <p>{item.description}</p>
                  {isWorkshop && <p className="catalog-duration">{item.durationMinutes} minutes</p>}
                  {pick && (
                    <p className="pick-chip">
                      <Icon name="check" size={16} /> {isWorkshop ? "In My picks" : `In My picks · Qty ${pick.quantity}`}
                    </p>
                  )}
                  <button
                    className="secondary-button"
                    type="button"
                    aria-label={`${viewLabel}: ${item.name}`}
                    onClick={(event) => onView(item, event.currentTarget)}
                  >
                    {viewLabel} <Icon name="arrow" size={18} />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
