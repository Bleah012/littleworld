import { useRef, useState } from "react"
import Icon from "../components/Icon"
import { canAskForPick, describeRequestUpdate, maxPickQuantity, type CatalogPick } from "../hooks/usePicks"
import type { CatalogItem, CatalogKind } from "./Catalog"
import CatalogSample from "./CatalogSample"

export function PickDetails({
  kind,
  item,
  savedQuantity,
  onSave,
  onViewPicks,
}: {
  kind: CatalogKind
  item: CatalogItem
  savedQuantity?: number
  onSave: (quantity: number) => void
  onViewPicks: () => void
}) {
  const [notice, setNotice] = useState("")
  const viewPicks = useRef<HTMLButtonElement>(null)
  const isWorkshop = kind === "services"
  const isSaved = savedQuantity !== undefined

  return (
    <div className="picks-panel">
      <p>{item.description}</p>
      {isWorkshop && <p className="pick-detail-duration">{item.durationMinutes} minutes</p>}
      <CatalogSample kind={kind} itemId={item.id} />
      <form className="request-form" onSubmit={(event) => {
        event.preventDefault()
        const quantity = isWorkshop ? 1 : Number(new FormData(event.currentTarget).get("quantity"))
        onSave(quantity)
        setNotice(`${item.name} saved to My picks.`)
        if (isWorkshop) requestAnimationFrame(() => viewPicks.current?.focus())
      }}>
        {!isWorkshop && (
          <label>
            Quantity
            <input
              type="number"
              name="quantity"
              min={1}
              max={maxPickQuantity}
              step={1}
              defaultValue={savedQuantity ?? 1}
              required
              onChange={() => setNotice("")}
            />
          </label>
        )}
        <div className="button-row request-actions">
          {(!isSaved || !isWorkshop) && (
            <button className="primary-button" type="submit">
              <Icon name={isSaved ? "check" : "star"} size={18} />
              {isSaved ? "Update quantity" : "Save to My picks"}
            </button>
          )}
          {isSaved && (
            <button className="secondary-button" type="button" ref={viewPicks} onClick={onViewPicks}>
              View my picks <Icon name="arrow" size={18} />
            </button>
          )}
        </div>
      </form>
      <p className="picks-notice" role="status">{notice || (isSaved ? "In My picks" : "")}</p>
    </div>
  )
}

export default function MyPicks({ picks, onAsk, onRemove }: {
  picks: CatalogPick[]
  onAsk: (pick: CatalogPick) => void
  onRemove: (pick: CatalogPick) => void
}) {
  const [notice, setNotice] = useState("")
  const status = useRef<HTMLParagraphElement>(null)

  return (
    <div className="picks-panel">
      <p>{picks.length ? "Saved on this device for later." : "Your list is empty. Save a kit or workshop you like."}</p>
      <p className="picks-notice" role="status" ref={status} tabIndex={-1}>{notice}</p>
      {!!picks.length && (
        <ul className="request-list" aria-label="Saved picks">
          {picks.map((pick) => (
            <li className="request-card" key={`${pick.kind}-${pick.id}`}>
              <div>
                <h3>{pick.name}</h3>
                <p>{pick.kind === "services" ? "Workshop" : `Activity kit · Saved quantity ${pick.quantity}`}</p>
                <p>{describeRequestUpdate(pick.requestUpdate)}</p>
              </div>
              <div className="button-row request-actions">
                {canAskForPick(pick) && (
                  <button
                    className="primary-button"
                    type="button"
                    aria-label={`Ask my parent/guardian about ${pick.name}`}
                    onClick={() => {
                      onAsk(pick)
                      setNotice(`${pick.name} is waiting for your parent/guardian to review.`)
                      requestAnimationFrame(() => status.current?.focus())
                    }}
                  >
                    Ask my parent/guardian
                  </button>
                )}
                <button
                  className="secondary-button"
                  type="button"
                  aria-label={`Remove ${pick.name}`}
                  onClick={() => {
                    onRemove(pick)
                    setNotice(`${pick.name} removed.`)
                    requestAnimationFrame(() => status.current?.focus())
                  }}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
