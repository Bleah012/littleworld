# Little World

Little World is a Human–Computer Interaction class project for ages 8–12. It uses the supplied Figma design for a site where children can play, read, draw, and explore activity kits and workshops.

## Tech stack

- **Frontend** uses React 19, JavaScript and TypeScript, Vite 8, and Tailwind CSS 4. The original illustrations and styles live in `frontend/`.
- **Backend** uses Node.js 24 and Fastify in `backend/`, with Firebase Authentication for guardian accounts and Cloud Firestore for catalog items and requests.

## Run locally in VS Code

Install Git, VS Code, Node.js 24 LTS, and Java 21 or newer for Firestore. From PowerShell, clone the repository and install the locked dependencies.

```powershell
npm.cmd install --global pnpm@10.34.3
git clone https://github.com/Bleah012/littleworld.git
Set-Location -LiteralPath '.\littleworld'
pnpm.cmd --dir backend install --frozen-lockfile
pnpm.cmd --dir frontend install --frozen-lockfile
code .
```

Open three VS Code terminals in the `littleworld` folder and keep them running.

1. **Firebase emulators** — Start Auth and Firestore and wait for **All emulators ready**.

   ```powershell
   pnpm.cmd --dir backend emulators
   ```

2. **Node API** — Seed demo items and accounts, then start the API on port 3001. Rerun the seed after restarting the emulators.

   ```powershell
   pnpm.cmd --dir backend seed
   if ($LASTEXITCODE -eq 0) { pnpm.cmd --dir backend dev }
   ```

3. **Frontend** — Start Vite and open [Little World](http://127.0.0.1:5174/).

   ```powershell
   pnpm.cmd --dir frontend dev --host 127.0.0.1 --port 5174 --strictPort
   ```

## How it works

- **Play and Create** let kids choose activities, earn stars, read Pip stories, and draw. Quizzes offer hints, skipping, and adjustable difficulty. The drawing canvas includes an eraser, Undo, and Redo.
- **Shop and Workshops** let kids try samples under **Explore more**, save favourites to **My picks**, and select **Ask my parent/guardian** for a saved item. Picks, drawings, and activity progress stay on the device.
- **Parents/guardian** shows the active explorer avatar and has **Sign in** and **Sign out** controls. Signed-in guardians can decline or choose **Approve and send** under **Child requests**, and manage sent requests under **Kit requests** and **Workshop requests**. Children see the decision in **My picks** on the same device. Difficulty, the break reminder, and accessibility preferences are saved in that browser. Use the [local demo accounts](backend/README.md#demo-accounts).

For a hosted class demo, use the [cloud Firebase setup](backend/README.md#use-cloud-firebase-for-the-demo) and [frontend environment template](frontend/.env.example).

## Checks and team workflow

GitHub Actions runs the frontend type check and build plus the Firebase emulator API tests. Stop the manually started emulators before running the backend test command, which starts its own.

```powershell
pnpm.cmd --dir frontend exec tsc --noEmit
pnpm.cmd --dir frontend build
pnpm.cmd --dir backend test
```

Start each module on a feature branch from `main`. Open a pull request and merge after teammate review and both CI jobs pass.
