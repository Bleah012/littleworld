import { useEffect, useState } from "react"
import type { CatalogItem, CatalogKind } from "../requests/Catalog"

export type PickRequestUpdate =
  | { status: "sent" | "updated" | "approved"; quantity?: number }
  | { status: "cancelled" | "declined" }
  | { status: "pending"; explorerName?: string }
  | { status: "changed-workshop"; workshopName: string }

export type CatalogPick = {
  kind: CatalogKind
  id: string
  name: string
  quantity: number
  requestUpdate?: PickRequestUpdate
}

export const maxPickQuantity = 10
const storageKey = "little-world-picks"

function isCatalogPick(value: unknown): value is CatalogPick {
  if (!value || typeof value !== "object") return false
  const pick = value as Partial<CatalogPick>
  return (
    (pick.kind === "products" || pick.kind === "services") &&
    typeof pick.id === "string" &&
    typeof pick.name === "string" &&
    typeof pick.quantity === "number" &&
    Number.isInteger(pick.quantity) &&
    pick.quantity >= 1 && pick.quantity <= maxPickQuantity
  )
}

function readPicks(): CatalogPick[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]")
    return Array.isArray(saved) ? saved.filter(isCatalogPick) : []
  } catch {
    return []
  }
}

export function describeRequestUpdate(update: PickRequestUpdate | undefined): string {
  switch (update?.status) {
    case "pending":
      return "Waiting for your parent/guardian"
    case "declined":
      return "Your parent/guardian declined this request"
    case "approved":
      return update.quantity
        ? `Approved by your parent/guardian · ${update.quantity} ${update.quantity === 1 ? "kit requested" : "kits requested"}`
        : "Approved by your parent/guardian · Workshop requested"
    case "sent":
    case "updated": {
      const message = update.status === "sent" ? "Request sent by your guardian" : "Request updated by your guardian"
      return update.quantity ? `${message} · ${update.quantity} ${update.quantity === 1 ? "kit" : "kits"}` : message
    }
    case "cancelled":
      return "Request cancelled · Still saved in My picks"
    case "changed-workshop":
      return `Request changed to ${update.workshopName}`
    default:
      return "Saved for later"
  }
}

export function canAskForPick(pick: CatalogPick): boolean {
  return !pick.requestUpdate || ["declined", "cancelled", "changed-workshop"].includes(pick.requestUpdate.status)
}

export default function usePicks() {
  const [picks, setPicks] = useState(readPicks)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(picks))
    } catch {
      // Picks still work for this visit when storage is unavailable.
    }
  }, [picks])

  function savePick(kind: CatalogKind, item: CatalogItem, quantity: number) {
    const pick = { kind, id: item.id, name: item.name, quantity }
    setPicks((current) => {
      const exists = current.some((entry) => entry.kind === kind && entry.id === item.id)
      return exists
        ? current.map((entry) => entry.kind === kind && entry.id === item.id ? { ...entry, ...pick } : entry)
        : [...current, pick]
    })
  }

  function removePick(pick: CatalogPick) {
    setPicks((current) => current.filter((entry) => entry.kind !== pick.kind || entry.id !== pick.id))
  }

  function updatePickRequest(kind: CatalogKind, itemId: string, requestUpdate: PickRequestUpdate) {
    setPicks((current) => current.map((pick) => {
      if (pick.kind !== kind || pick.id !== itemId) return pick

      const awaitingReview = pick.requestUpdate?.status === "pending"
      const isDecision = requestUpdate.status === "approved" || requestUpdate.status === "declined"
      if (isDecision !== awaitingReview) return pick
      if (requestUpdate.status === "pending" && !canAskForPick(pick)) return pick

      return { ...pick, requestUpdate }
    }))
  }

  return { picks, savePick, removePick, updatePickRequest }
}
