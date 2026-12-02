import { useEffect, useState } from "react"
import { playDifficulties, type Difficulty } from "../activities/Adventure"

type PlayPreferences = {
  sound: boolean
  largeText: boolean
  reducedMotion: boolean
  difficulty: Difficulty
  breakReminder: number
}

export const breakReminderMinutes = [0, 10, 15, 20]
const storageKey = "little-world-play-preferences"
const defaults: PlayPreferences = {
  sound: false,
  largeText: false,
  reducedMotion: false,
  difficulty: "Auto",
  breakReminder: 0,
}

function readPreferences(): PlayPreferences {
  try {
    const saved: Partial<PlayPreferences> | null = JSON.parse(localStorage.getItem(storageKey) ?? "null")
    return {
      sound: saved?.sound === true,
      largeText: saved?.largeText === true,
      reducedMotion: saved?.reducedMotion === true,
      difficulty: saved?.difficulty && playDifficulties.includes(saved.difficulty)
        ? saved.difficulty : defaults.difficulty,
      breakReminder: breakReminderMinutes.find((minutes) => minutes === saved?.breakReminder)
        ?? defaults.breakReminder,
    }
  } catch {
    return defaults
  }
}

export default function usePlayPreferences() {
  const [preferences, setPreferences] = useState(readPreferences)

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences))
    } catch {
      // The preferences still apply during this visit.
    }
  }, [preferences])

  function updatePreferences(changes: Partial<PlayPreferences>) {
    setPreferences((current) => ({ ...current, ...changes }))
  }

  return { preferences, updatePreferences }
}
