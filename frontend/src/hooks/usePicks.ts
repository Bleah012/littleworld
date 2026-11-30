import { useEffect, useState } from "react"
import type { CatalogItem, CatalogKind } from "../requests/Catalog"

export type CatalogPick = {
  kind: CatalogKind
  id: string
  name: string
  quantity: number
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
        ? current.map((entry) => entry.kind === kind && entry.id === item.id ? pick : entry)
        : [...current, pick]
    })
  }

  function removePick(pick: CatalogPick) {
    setPicks((current) => current.filter((entry) => entry.kind !== pick.kind || entry.id !== pick.id))
  }

  return { picks, savePick, removePick }
}
