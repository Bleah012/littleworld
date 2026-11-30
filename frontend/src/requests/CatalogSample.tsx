import { useId, useState } from "react"
import Illustration, { type World } from "../components/Illustration"
import type { CatalogKind } from "./Catalog"

type Sample = {
  title: string
  art: World
  paragraphs: string[]
  prompt: string
  choices: { label: string; outcome: string }[]
}

const samples: Record<CatalogKind, Partial<Record<string, Sample>>> = {
  services: {
    "story-club": {
      title: "Pip and the pocket moon",
      art: "stories",
      paragraphs: [
        "On the way home, Pip found a pebble that glowed like the moon. When Pip picked it up, two tiny lights blinked from beneath a leaf.",
        "It was a beetle looking for the way back to the pond. Pip held up the pebble. Now they could see both the path and the stepping stones.",
      ],
      prompt: "How should Pip and the beetle get home?",
      choices: [
        { label: "Follow the path", outcome: "They lifted the pebble high. One by one, fireflies lit up along the path until the pond shone like a little town." },
        { label: "Cross the stepping stones", outcome: "They hopped from stone to stone. At the last one, the beetle spotted the real moon reflected in the pond and laughed. Now there were two moons!" },
      ],
    },
    "creative-workshop": {
      title: "Make a stand-up paper scene",
      art: "create",
      paragraphs: [
        "Fold a sheet of paper like a card, then open it halfway so it stands. Draw your backdrop across the inside.",
        "Draw a character on a scrap of paper. Fold its bottom edge into a little foot and stand it in front of your scene.",
      ],
      prompt: "What world will you make?",
      choices: [
        { label: "Moonlit pond", outcome: "Draw stars reflected in the water. Make a little frog stand on a paper lily pad." },
        { label: "Secret garden", outcome: "Draw a door low on a tree trunk. Make a beetle guide who can show visitors the way in." },
      ],
    },
  },
  products: {
    "craft-kit": {
      title: "Make a paper bookmark",
      art: "create",
      paragraphs: ["Fold a scrap of paper into a long strip. Decorate the front with a repeating pattern and write the name of a book you want to read on the back."],
      prompt: "Pick a pattern to try.",
      choices: [
        { label: "Stars and dots", outcome: "Draw a star, then two dots. Keep repeating that group down the strip." },
        { label: "Rainbow steps", outcome: "Draw three little steps in different colours. Repeat the same colours from the top of the bookmark to the bottom." },
      ],
    },
    "puzzle-book": {
      title: "Finish Pip's number trail",
      art: "numbers",
      paragraphs: ["Pip wrote 2, 5, 9, 14, 20 on stepping stones. There's room for one more number."],
      prompt: "What comes next?",
      choices: [
        { label: "25", outcome: "Look at how much each number grows. The jumps so far are 3, 4, 5 and 6." },
        { label: "26", outcome: "The last jump was 6. Try making the next jump one bigger." },
        { label: "27", outcome: "You found it! The jumps grow by 1 each time, so add 7 to 20." },
      ],
    },
    "star-stickers": {
      title: "Make a constellation map",
      art: "explore",
      paragraphs: ["Put four stars on a scrap of paper. Join them with pencil lines and give the shape a name. You can draw the stars or use stickers."],
      prompt: "Which shape will you make?",
      choices: [
        { label: "A kite", outcome: "Place one star at the top, two across the middle and one at the bottom. Join the outside edges and draw a curly tail." },
        { label: "A winding river", outcome: "Set the stars in a zigzag. Join them from one end to the other and draw a bridge across the middle." },
      ],
    },
  },
}

export default function CatalogSample({ kind, itemId }: { kind: CatalogKind; itemId: string }) {
  const promptId = useId()
  const [choice, setChoice] = useState<number | null>(null)
  const catalogSamples = samples[kind]
  const sample = Object.prototype.hasOwnProperty.call(catalogSamples, itemId) ? catalogSamples[itemId] : undefined
  if (!sample) return null

  return (
    <details className="catalog-sample">
      <summary>Explore more</summary>
      <div className="catalog-sample-content">
        <div className={`catalog-sample-art art-${sample.art}`}>
          <Illustration kind={sample.art} />
        </div>
        <h3>{sample.title}</h3>
        {sample.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        <p id={promptId} className="catalog-sample-prompt">{sample.prompt}</p>
        <div className="button-row catalog-sample-choices" role="group" aria-labelledby={promptId}>
          {sample.choices.map(({ label }, index) => (
            <button
              key={label}
              className="secondary-button"
              type="button"
              aria-pressed={choice === index}
              onClick={() => setChoice(index)}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="catalog-sample-outcome" role="status">
          {choice === null ? "" : sample.choices[choice].outcome}
        </p>
      </div>
    </details>
  )
}
