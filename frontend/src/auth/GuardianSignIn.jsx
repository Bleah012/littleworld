import { useEffect, useRef, useState } from "react"
import { signInGuardian } from "../requests/requests-api.js"
import { registerGuardian, resendVerification } from "./guardian-auth.js"

/**
 * @param {{
 *   onSignedIn: (session: import("../requests/requests-api.js").GuardianSession) => void,
 *   prompt?: string,
 * }} props
 */
export default function GuardianSignIn({ onSignedIn, prompt = "Sign in to review and manage requests." }) {
  const [view, setView] = useState({ kind: "sign-in", email: "", resend: false })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const active = useRef(false)
  const heading = useRef(null)
  const registering = view.kind === "sign-up"

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => heading.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [view.kind])

  function show(next) {
    setError("")
    setView(next)
  }

  async function submit(event) {
    event.preventDefault()
    if (busy) return
    const data = new FormData(event.currentTarget)
    const email = String(data.get("email")).trim()
    const password = String(data.get("password"))
    const resend = event.nativeEvent.submitter?.value === "resend"
    setBusy(true)
    setError("")
    try {
      if (registering || resend) {
        const emailSent = registering
          ? await registerGuardian(email, password)
          : await resendVerification(email, password).then(() => true)
        if (active.current) show({ kind: "verify-email", email, emailSent })
      } else {
        const guardian = await signInGuardian(email, password)
        if (active.current) onSignedIn(guardian)
      }
    } catch (failure) {
      if (!active.current) return
      setError(failure.message)
      if (failure.code === "EMAIL_VERIFICATION_REQUIRED") {
        setView({ kind: "sign-in", email, resend: true })
      }
    } finally {
      if (active.current) setBusy(false)
    }
  }

  if (view.kind === "verify-email") {
    return (
      <section className="request-card request-section">
        <h3 ref={heading} tabIndex={-1}>Verify your guardian email</h3>
        {view.emailSent ? (
          <p>Open the verification link sent to <strong>{view.email}</strong>, then sign in.</p>
        ) : (
          <p>Your account was created. Go back to sign-in to resend the verification email to <strong>{view.email}</strong>.</p>
        )}
        <button className="primary-button" type="button" onClick={() => show({
          kind: "sign-in", email: view.email, resend: true,
        })}>Back to sign-in</button>
      </section>
    )
  }

  return (
    <section className="request-card request-section" aria-busy={busy}>
      <h3 ref={heading} tabIndex={-1}>{registering ? "Create a guardian account" : "Guardian sign-in"}</h3>
      <p>{registering ? "Parents and guardians can use their own email to manage requests." : prompt}</p>
      {error && <p className="request-message" role="alert">{error}</p>}
      <form className="request-form" key={view.kind} onSubmit={submit}>
        <label>
          Guardian email
          <input type="email" name="email" autoComplete="username" defaultValue={view.email} required />
        </label>
        <label>
          Password
          <input type="password" name="password"
            autoComplete={registering ? "new-password" : "current-password"}
            minLength={registering ? 6 : undefined}
            aria-describedby={registering ? "guardian-password-hint" : undefined} required />
        </label>
        {registering && <p id="guardian-password-hint">Use at least 6 characters.</p>}
        <div className="button-row request-actions">
          <button className="primary-button" type="submit" disabled={busy}>
            {registering ? "Create account" : "Sign in"}
          </button>
          {view.resend && (
            <button className="secondary-button" type="submit" value="resend" disabled={busy}>
              Resend verification email
            </button>
          )}
        </div>
      </form>
      <button className="secondary-button" type="button" disabled={busy} onClick={() => show({
        kind: registering ? "sign-in" : "sign-up", email: view.email, resend: false,
      })}>
        {registering ? "Back to sign-in" : "Create guardian account"}
      </button>
    </section>
  )
}
