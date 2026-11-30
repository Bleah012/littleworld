// @ts-check

/** @typedef {import("../components/Illustration").World} World */
/** @typedef {{ instruction: string, answers: string[], correct: string, hint: string, stars?: number, shapes?: boolean }} Question */
/** @typedef {Record<Exclude<World, "stories" | "create">, [Question, Question, Question, Question, Question, Question]>} QuestionSets */

export const questionsPerRound = 3
export const questionRoundCount = 2

/** @type {QuestionSets} */
const questions = {
  abc: [
    {
      instruction: "Which word means almost the same as “brave”?",
      answers: ["Calm", "Bold", "Quiet"],
      correct: "Bold",
      hint: "Think of someone willing to try something that feels scary.",
    },
    {
      instruction: "Which word means the opposite of “rare”?",
      answers: ["Bright", "Hidden", "Common"],
      correct: "Common",
      hint: "Look for a word that describes something you see often.",
    },
    {
      instruction: "Complete the sentence: Pip took a torch because the cave was …",
      answers: ["Dark", "Wide", "Warm"],
      correct: "Dark",
      hint: "A torch helps you see when there is very little light.",
    },
    {
      instruction: "“The river was a silver ribbon.” What is the writer describing?",
      answers: ["A shiny river", "A lost ribbon", "A painted boat"],
      correct: "A shiny river",
      hint: "Imagine how water looks when it reflects the light.",
    },
    {
      instruction: "Which word means the opposite of “scarce”?",
      answers: ["Tiny", "Plentiful", "Hidden"],
      correct: "Plentiful",
      hint: "If apples are scarce, there are hardly any. Think of an orchard full of them.",
    },
    {
      instruction: "Pip said, “I can barely hear you.” What does “barely” mean?",
      answers: ["Clearly", "Loudly", "Only just"],
      correct: "Only just",
      hint: "Imagine hearing a whisper from far across the room.",
    },
  ],
  numbers: [
    {
      instruction: "Pip has 5 stars and finds 8 more. How many stars does Pip have now?",
      answers: ["11", "13", "14"],
      correct: "13",
      hint: "Start at 5 and add 8.",
      stars: 5,
    },
    {
      instruction: "Each box holds 4 stars. How many stars are in 6 boxes?",
      answers: ["20", "24", "28"],
      correct: "24",
      hint: "Add six groups of 4.",
      stars: 4,
    },
    {
      instruction: "Pip gives away 6 of 24 stars. How many stars are left?",
      answers: ["20", "30", "18"],
      correct: "18",
      hint: "Subtract 6 from 24.",
      stars: 6,
    },
    {
      instruction: "Pip has 18 berries to share equally with 3 friends. How many does each friend get?",
      answers: ["5", "6", "9"],
      correct: "6",
      hint: "Try making 3 groups that have the same number of berries.",
    },
    {
      instruction: "What comes next in this pattern? 7, 14, 21, 28, …",
      answers: ["32", "34", "35"],
      correct: "35",
      hint: "The gap between each pair of numbers is the same.",
    },
    {
      instruction: "Pip starts reading at 3:15 and reads for 25 minutes. When does Pip finish?",
      answers: ["3:30", "3:40", "4:00"],
      correct: "3:40",
      hint: "Add 25 to the minutes. The hour stays the same.",
    },
  ],
  games: [
    {
      instruction: "Which shape can roll smoothly on its edge?",
      answers: ["Circle", "Square", "Triangle"],
      correct: "Circle",
      hint: "A circle is round, with no corners.",
      shapes: true,
    },
    {
      instruction: "Which shape always has exactly three straight sides?",
      answers: ["Square", "Triangle", "Circle"],
      correct: "Triangle",
      hint: "A triangle has three pointy corners.",
      shapes: true,
    },
    {
      instruction: "Which shape has four equal sides and four right angles?",
      answers: ["Triangle", "Circle", "Square"],
      correct: "Square",
      hint: "A square has four equal sides.",
      shapes: true,
    },
    {
      instruction: "Pip leaves coloured footprints. Blue, pink, pink, blue, pink, pink, … What comes next?",
      answers: ["Blue", "Pink", "Yellow"],
      correct: "Blue",
      hint: "Pip repeats the same group of three colours.",
    },
    {
      instruction: "Pip faces the sunrise in the east. Which way is directly behind Pip?",
      answers: ["North", "South", "West"],
      correct: "West",
      hint: "Think of the direction where the sun sets.",
    },
    {
      instruction: "Which shape belongs next? Circle, square, triangle, circle, square, …",
      answers: ["Triangle", "Circle", "Square"],
      correct: "Triangle",
      hint: "The first three shapes make a group that repeats.",
      shapes: true,
    },
  ],
  explore: [
    {
      instruction: "A puddle fades on a sunny afternoon. Where did some of its water go?",
      answers: ["Into the air", "Into the sunlight", "Into the clouds as ice"],
      correct: "Into the air",
      hint: "Warm water can turn into a gas called water vapour.",
    },
    {
      instruction: "Two plants get the same water. One sits by a sunny window. What extra thing does it get?",
      answers: ["More soil", "Sunshine", "More seeds"],
      correct: "Sunshine",
      hint: "Plants love light from the sun.",
    },
    {
      instruction: "Why is a duck's webbed foot useful in water?",
      answers: ["It works like a paddle", "It glows underwater", "It helps the duck breathe"],
      correct: "It works like a paddle",
      hint: "The wide foot pushes water backwards as the duck moves forwards.",
    },
    {
      instruction: "What makes your shadow shorter when the sun is high overhead?",
      answers: ["The angle of the light", "A colder breeze", "A taller tree"],
      correct: "The angle of the light",
      hint: "Try shining a torch from the side and then from above.",
    },
    {
      instruction: "What does an ice cube become when it warms in your hand?",
      answers: ["Liquid water", "Snow", "Salt"],
      correct: "Liquid water",
      hint: "Melting changes a solid into a liquid.",
    },
    {
      instruction: "Which part of a plant usually takes in water from the soil?",
      answers: ["Flowers", "Roots", "Seeds"],
      correct: "Roots",
      hint: "Look for the parts that grow down into the soil.",
    },
  ],
}

/** @type {QuestionSets} */
const superExplorerQuestions = {
  abc: [
    {
      instruction: "Pip backed away from the shaky bridge. Which word best describes Pip?",
      answers: ["Bold", "Proud", "Wary"],
      correct: "Wary",
      hint: "Think of being careful when something might be risky.",
    },
    {
      instruction: "Choose the connecting word: The path was narrow, ___ we walked in single file.",
      answers: ["but", "so", "or"],
      correct: "so",
      hint: "The narrow path explains why they walked one behind the other.",
    },
    {
      instruction: "Pip drew a route through the forest on the map. What does “route” mean here?",
      answers: ["Path", "Tree", "Lake"],
      correct: "Path",
      hint: "Look for the word that means the way Pip plans to go.",
    },
    {
      instruction: "The path was slick, so Pip took careful steps. What clue explains “slick”?",
      answers: ["Careful steps", "The word “path”", "Pip's name"],
      correct: "Careful steps",
      hint: "If something is slippery, think about how you would walk on it.",
    },
    {
      instruction: "Which sentence lets you hear the rain?",
      answers: ["It rained all day.", "The rain tapped on the roof.", "The clouds were grey."],
      correct: "The rain tapped on the roof.",
      hint: "Look for the sentence with a sound you can imagine.",
    },
    {
      instruction: "The garden was quiet except for a faint hum. Here, what does “faint” mean?",
      answers: ["Very soft", "Very fast", "Very bright"],
      correct: "Very soft",
      hint: "Remember that the garden was mostly quiet.",
    },
  ],
  numbers: [
    {
      instruction: "Pip has 7 boxes of 5 stars. Four stars fall out. How many are still in the boxes?",
      answers: ["31", "34", "39"],
      correct: "31",
      hint: "Multiply 7 by 5 first. Then take away 4.",
      stars: 5,
    },
    {
      instruction: "What comes next in this star pattern? 4, 8, 16, 32, …",
      answers: ["48", "62", "64"],
      correct: "64",
      hint: "Each number is twice the one before it.",
      stars: 4,
    },
    {
      instruction: "Pip collects 6 stars a day for 4 days, then gives them equally to 3 friends. How many does each friend get?",
      answers: ["6", "8", "12"],
      correct: "8",
      hint: "Find the total for 4 days. Then divide by 3.",
      stars: 6,
    },
    {
      instruction: "A trail is 48 metres long. Pip has walked three quarters of it. How far is that?",
      answers: ["12 metres", "32 metres", "36 metres"],
      correct: "36 metres",
      hint: "Divide 48 into four equal parts. Add three of those parts.",
    },
    {
      instruction: "Pip has 30 stickers. One fifth are stars and one third are moons. How many are stars or moons?",
      answers: ["11", "16", "20"],
      correct: "16",
      hint: "Find one fifth and one third of 30 separately, then add them.",
    },
    {
      instruction: "The workshop starts at 10:45 and lasts 50 minutes. When does it end?",
      answers: ["11:25", "11:35", "11:45"],
      correct: "11:35",
      hint: "It takes 15 minutes to reach 11:00. How many minutes are left?",
    },
  ],
  games: [
    {
      instruction: "The red key is left of the blue key. The green key is right of the blue key. Which is in the middle?",
      answers: ["Red", "Blue", "Green"],
      correct: "Blue",
      hint: "Put the blue key between the keys on its left and right.",
    },
    {
      instruction: "Pip faces north, turns right, then turns right again. Which way is Pip facing?",
      answers: ["East", "South", "West"],
      correct: "South",
      hint: "After the first turn, Pip faces east. Imagine one more quarter-turn.",
    },
    {
      instruction: "A secret code uses A = 1, B = 2 and C = 3. Which code spells CAB?",
      answers: ["1–2–3", "2–1–3", "3–1–2"],
      correct: "3–1–2",
      hint: "Write the number for C first, then A, then B.",
    },
    {
      instruction: "Pip is ahead of Bee, and Bee is ahead of Fox. Who is last?",
      answers: ["Bee", "Fox", "Pip"],
      correct: "Fox",
      hint: "Put Pip and Bee in order, then place Fox behind Bee.",
    },
    {
      instruction: "A robot moves forward 3 tiles, back 1 tile, then forward 3 tiles. How far is it from the start?",
      answers: ["3 tiles", "5 tiles", "7 tiles"],
      correct: "5 tiles",
      hint: "Move along an imaginary number line and take away the backward step.",
    },
    {
      instruction: "A single tower uses 4 blocks. Each new floor adds another 3 blocks. How many blocks for four floors?",
      answers: ["10", "13", "16"],
      correct: "13",
      hint: "Start at 4 for the first floor and add 3 for each of the next three floors.",
    },
  ],
  explore: [
    {
      instruction: "A spoon looks bent when it sits partly in water. What makes it look that way?",
      answers: ["Light changes direction", "The spoon melts", "Water makes metal grow"],
      correct: "Light changes direction",
      hint: "Light travels differently in air and in water.",
    },
    {
      instruction: "Which material would keep an ice cube coldest for longer in a warm room?",
      answers: ["A wool wrap", "A metal tray", "A wet cloth"],
      correct: "A wool wrap",
      hint: "Think of something that traps air and slows down the transfer of heat.",
    },
    {
      instruction: "Why do we see different stars at the same time of night in different seasons?",
      answers: ["Earth orbits the Sun", "The stars switch off", "The Moon moves the stars"],
      correct: "Earth orbits the Sun",
      hint: "The night side of Earth looks out in a different direction as we move around the Sun.",
    },
    {
      instruction: "Two balls of the same size, one heavy and one light, are dropped in a vacuum. Which lands first?",
      answers: ["The heavy one", "The light one", "They land together"],
      correct: "They land together",
      hint: "A vacuum has no air to slow either ball down.",
    },
    {
      instruction: "Why do astronauts look like they float inside a space station orbiting Earth?",
      answers: ["They fall together with the station", "They turn gravity off", "Their suits fill with air"],
      correct: "They fall together with the station",
      hint: "Gravity pulls both the astronaut and the station towards Earth as they orbit.",
    },
    {
      instruction: "Which change helps a plant save water on a hot afternoon?",
      answers: ["Closing tiny leaf openings", "Opening all leaf openings", "Growing wider flowers"],
      correct: "Closing tiny leaf openings",
      hint: "Water can escape as vapour through tiny openings in a leaf.",
    },
  ],
}

/**
 * @param {World} world
 * @param {number} step
 * @param {string} difficulty
 * @param {number} [round]
 */
export default function getQuestion(world, step, difficulty, round = 0) {
  if (world === "stories" || world === "create") return undefined
  const bank = difficulty === "Challenge" ? superExplorerQuestions : questions
  const question = bank[world][round * questionsPerRound + step]
  if (!question || difficulty !== "Easy") return question

  const distractor = question.answers.find((option) => option !== question.correct)
  return {
    ...question,
    answers: question.answers
      .filter((option) => option === question.correct || option === distractor)
      .sort(),
  }
}
