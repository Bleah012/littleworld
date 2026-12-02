import { useEffect, useRef, useState } from "react"
import Icon from "../components/Icon"
import GuardianSignIn from "../auth/GuardianSignIn.jsx"
import { apiRequest } from "./requests-api.js"

const catalogView = { kind: "catalog" }
const requestsView = { kind: "requests" }

function createRequestView(item, pick) {
  const childRequest = pick?.requestUpdate?.status === "pending" ? pick.requestUpdate : null
  return {
    kind: "create",
    item,
    quantity: pick?.quantity ?? 1,
    childRequest,
  }
}

function QuantityForm({ initialQuantity, submit, busy, label }) {
  return (
    <form className="request-form" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      submit(Number(data.get("quantity")))
    }}>
      <label>
        Quantity
        <input type="number" name="quantity" min="1" max="10" step="1" defaultValue={initialQuantity} required />
      </label>
      <p>Choose a quantity from 1 to 10.</p>
      <button className="primary-button" type="submit" disabled={busy}>
        {busy ? "Saving…" : label}
      </button>
    </form>
  )
}

function ServiceForm({ services, serviceId, submit, busy }) {
  const initialService = services.some((service) => service.id === serviceId) ? serviceId : ""
  return (
    <form className="request-form" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      submit({ serviceId: String(data.get("serviceId")) })
    }}>
      <label>
        Service
        <select name="serviceId" defaultValue={initialService} required>
          <option value="" disabled>Choose a service</option>
          {services.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name} · {service.durationMinutes} min
            </option>
          ))}
        </select>
      </label>
      <button className="primary-button" type="submit" disabled={busy}>
        {busy ? "Saving…" : "Save service"}
      </button>
    </form>
  )
}

/**
 * @param {{
 *   kind: "products" | "services",
 *   onBack: () => void,
 *   picks: import("../hooks/usePicks").CatalogPick[],
 *   initialChildRequest?: import("../hooks/usePicks").CatalogPick | null,
 *   session: import("./requests-api.js").GuardianSession | null,
 *   onSessionChange: (session: import("./requests-api.js").GuardianSession | null) => void,
 *   onRequestUpdate: (kind: "products" | "services", itemId: string, update: import("../hooks/usePicks").PickRequestUpdate) => void,
 * }} props
 */
export default function RequestsPanel({ kind, onBack, picks, initialChildRequest, session, onSessionChange, onRequestUpdate }) {
  const isService = kind === "services"
  const itemName = isService ? "service" : "product"
  const itemIdField = isService ? "serviceId" : "productId"
  const endpoint = isService ? "/service-requests" : "/order-requests"
  const [view, setView] = useState(() => {
    if (!initialChildRequest) return catalogView
    const { id, name } = initialChildRequest
    const next = createRequestView({ id, name }, initialChildRequest)
    return session ? next : { kind: "sign-in", next }
  })
  const [items, setItems] = useState(null)
  const [requests, setRequests] = useState(null)
  const [catalogError, setCatalogError] = useState("")
  const [fetchVersion, setFetchVersion] = useState(0)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")
  const [busy, setBusy] = useState(false)
  const heading = useRef(null)
  const attempt = useRef(null)
  const needsCatalog = view.kind === "catalog" || (isService && view.kind === "edit")

  useEffect(() => {
    if (!needsCatalog) return
    const controller = new AbortController()
    apiRequest(`/${kind}`, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setItems(data[kind])
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setCatalogError(failure.message)
      })
    return () => controller.abort()
  }, [kind, fetchVersion, needsCatalog])

  useEffect(() => {
    if (view.kind !== "catalog" && view.kind !== "sign-in") {
      const frame = requestAnimationFrame(() => heading.current?.focus())
      return () => cancelAnimationFrame(frame)
    }
  }, [view.kind])

  function show(next) {
    setError("")
    setView(next)
  }

  function open(next) {
    show(session ? next : { kind: "sign-in", next })
  }

  async function run(action, retryView = view.kind === "create" ? view : requestsView) {
    setBusy(true)
    setError("")
    try {
      await action()
    } catch (failure) {
      if (failure.status === 401) {
        onSessionChange(null)
        setRequests(null)
        setView({ kind: "sign-in", next: retryView })
        setError("Your session has ended. Sign in again.")
      } else {
        setError(failure.message)
      }
    } finally {
      setBusy(false)
    }
  }

  function retryCatalog() {
    setCatalogError("")
    setFetchVersion((version) => version + 1)
  }

  async function loadRequests(guardian) {
    const data = await apiRequest(endpoint, { token: guardian.token })
    setRequests(data.requests.sort((left, right) => right.createdAt.localeCompare(left.createdAt)))
  }

  function openRequests() {
    open(requestsView)
    if (session) {
      setRequests(null)
      run(() => loadRequests(session))
    }
  }

  function finishSignIn(guardian) {
    onSessionChange(guardian)
    show(view.next)
    if (view.next.kind === "requests") {
      setRequests(null)
      run(() => loadRequests(guardian), requestsView)
    }
  }

  function createRequest(details) {
    if (!session) return
    const selection = JSON.stringify(details)
    const previous = attempt.current
    if (!previous || previous.selection !== selection || previous.email !== session.email) {
      attempt.current = { requestId: crypto.randomUUID(), selection, email: session.email }
    }
    const { requestId } = attempt.current
    run(async () => {
      const receipt = await apiRequest(endpoint, {
        method: "POST", token: session.token, body: { requestId, ...details },
      })
      attempt.current = null
      onRequestUpdate(kind, details[itemIdField], {
        status: view.childRequest ? "approved" : "sent",
        quantity: details.quantity,
      })
      show({ kind: "receipt", receipt, item: view.item, quantity: details.quantity })
    }, { ...view, quantity: details.quantity })
  }

  function declineChildRequest() {
    if (!session || view.kind !== "create" || !view.childRequest) return
    run(async () => {
      await apiRequest("/guardian-session", { token: session.token })
      onRequestUpdate(kind, view.item.id, { status: "declined" })
      show({ kind: "declined", item: view.item })
    })
  }

  function updatePreviousPick(request, fallback) {
    const itemId = request[itemIdField]
    const remaining = requests.find((other) =>
      other.requestId !== request.requestId && other[itemIdField] === itemId,
    )
    onRequestUpdate(kind, itemId, remaining
      ? { status: "sent", quantity: remaining.quantity }
      : fallback)
  }

  function editRequest(details) {
    run(async () => {
      const updated = await apiRequest(`${endpoint}/${view.request.requestId}`, {
        method: "PATCH", token: session.token, body: details,
      })
      setRequests((current) => current.map((request) =>
        request.requestId === updated.requestId ? updated : request,
      ))
      if (view.request[itemIdField] !== updated[itemIdField]) {
        updatePreviousPick(view.request, { status: "changed-workshop", workshopName: updated.itemName })
      }
      onRequestUpdate(kind, updated[itemIdField], { status: "updated", quantity: updated.quantity })
      setNotice(isService ? "Service updated." : "Quantity updated.")
      show(requestsView)
    })
  }

  function cancelRequest() {
    run(async () => {
      await apiRequest(`${endpoint}/${view.request.requestId}`, {
        method: "DELETE", token: session.token,
      })
      setRequests((current) => current.filter((request) => request.requestId !== view.request.requestId))
      updatePreviousPick(view.request, { status: "cancelled" })
      setNotice("Request cancelled.")
      show(requestsView)
    })
  }

  const backToRequests = view.kind === "edit" || view.kind === "cancel"
  const backToParent = !backToRequests && (view.kind === "catalog" || !!initialChildRequest)
  const backLabel = backToParent ? "Parents/guardian" : backToRequests ? "My requests" : "Back to catalog"
  function goBack() {
    if (backToParent) onBack()
    else show(backToRequests ? requestsView : catalogView)
  }
  return (
    <div className="request-panel" aria-busy={busy}>
      <div className="button-row request-actions">
        <button className="secondary-button" type="button" disabled={busy} onClick={goBack}>
          <Icon name="back" />
          {backLabel}
        </button>
        {view.kind === "catalog" && (
          <button className="secondary-button" type="button" disabled={busy} onClick={openRequests}>My requests</button>
        )}
        {(view.kind === "catalog" || view.kind === "requests") && session && (
          <button className="secondary-button" type="button" disabled={busy} onClick={() => {
            onSessionChange(null)
            setRequests(null)
            setNotice("")
            attempt.current = null
            show(catalogView)
          }}>Sign out</button>
        )}
      </div>

      {error && <p className="request-message" role="alert">{error}</p>}

      {view.kind === "catalog" && (
        <>
          {catalogError ? (
            <>
              <p className="request-message" role="alert">{catalogError}</p>
              <button className="secondary-button" type="button" onClick={retryCatalog}>Try again</button>
            </>
          ) : items === null ? <p role="status">Loading {kind}…</p>
            : items.length === 0 ? <p>No {kind} are available right now.</p>
            : (
              <ul className="request-list" aria-label={isService ? "Service catalog" : "Product catalog"}>
                {items.map((item) => {
                  const pick = picks.find((entry) => entry.kind === kind && entry.id === item.id)
                  return (
                    <li className="request-card" key={item.id}>
                      <div>
                        <h3>{item.name}</h3>
                        <p>{item.description}</p>
                        {isService && <p>{item.durationMinutes} minutes</p>}
                        {pick && (
                          <p className="pick-chip">
                            <Icon name="check" size={16} /> {isService ? "In My picks" : `In My picks · Qty ${pick.quantity}`}
                          </p>
                        )}
                      </div>
                      <button className="primary-button" type="button"
                        aria-label={pick ? `Review pick: ${item.name}` : `Request ${item.name}`}
                        onClick={() => {
                          setNotice("")
                          open(createRequestView(item, pick))
                        }}>
                        {pick ? "Review pick" : "Request"}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
        </>
      )}

      {view.kind === "sign-in" && (
        <GuardianSignIn
          onSignedIn={finishSignIn}
          prompt={view.next.kind === "create"
            ? `Sign in to review the request for ${isService ? "" : `${view.next.quantity} × `}${view.next.item.name}.`
            : undefined}
        />
      )}

      {(view.kind === "create" || view.kind === "edit") && (
        <section className="request-card request-section">
          <h3 ref={heading} tabIndex={-1}>
            {view.kind === "create"
              ? `${view.childRequest ? "Review" : "Request"} ${view.item.name}`
              : `Edit ${view.request.itemName} request`}
          </h3>
          {view.childRequest && <p>{view.childRequest.explorerName ?? "Your child"} asked for this from My picks.</p>}
          {!isService && (
            <QuantityForm initialQuantity={view.kind === "create" ? view.quantity : view.request.quantity}
              submit={view.kind === "create"
                ? (quantity) => createRequest({ productId: view.item.id, quantity })
                : (quantity) => editRequest({ quantity })}
              busy={busy} label={view.kind === "edit" ? "Save quantity" : view.childRequest ? "Approve and send" : "Send request"} />
          )}
          {isService && view.kind === "create" && (
            <>
              {view.item.description && <p>{view.item.description}</p>}
              {view.item.durationMinutes && <p>{view.item.durationMinutes} minutes</p>}
              <button className="primary-button" type="button" disabled={busy}
                onClick={() => createRequest({ serviceId: view.item.id })}>
                {busy ? "Sending…" : view.childRequest ? "Approve and send" : "Send request"}
              </button>
            </>
          )}
          {isService && view.kind === "edit" && (
            catalogError ? (
              <>
                <p className="request-message" role="alert">{catalogError}</p>
                <button className="secondary-button" type="button" onClick={retryCatalog}>Try again</button>
              </>
            ) : items === null ? <p role="status">Loading services…</p>
              : items.length === 0 ? <p>No replacement services are available right now.</p>
              : <ServiceForm services={items} serviceId={view.request.serviceId} submit={editRequest} busy={busy} />
          )}
          {view.childRequest && (
            <button className="secondary-button" type="button" disabled={busy} onClick={declineChildRequest}>
              Decline request
            </button>
          )}
        </section>
      )}

      {view.kind === "declined" && (
        <section className="request-card request-section">
          <h3 ref={heading} tabIndex={-1}>Request declined</h3>
          <p>{view.item.name} is still saved in My picks, with the decision shown there.</p>
        </section>
      )}

      {view.kind === "receipt" && (
        <section className="request-card request-section request-receipt">
          <h3 ref={heading} tabIndex={-1}>Request sent</h3>
          <p>
            {isService ? view.item.name : `${view.quantity} × ${view.item.name}`}
            {isService && view.item.durationMinutes ? ` · ${view.item.durationMinutes} minutes` : ""}
          </p>
          <p className="request-reference">Reference {view.receipt.requestId}</p>
          <button className="primary-button" type="button" onClick={openRequests}>View my requests</button>
        </section>
      )}

      {view.kind === "requests" && (
        <>
          <h3 ref={heading} tabIndex={-1}>My requests</h3>
          {notice && <p role="status">{notice}</p>}
          {requests === null ? (
            error ? <button className="secondary-button" type="button" disabled={busy} onClick={openRequests}>Try again</button>
              : <p role="status">Loading requests…</p>
          ) : requests.length === 0 ? <p>You have no active {itemName} requests.</p> : (
            <ul className="request-list">
              {requests.map((request) => (
                <li className="request-card" key={request.requestId}>
                  <div>
                    <h4>{request.itemName}</h4>
                    <p>{isService ? "Requested" : `Quantity ${request.quantity} · Requested`}</p>
                  </div>
                  <div className="button-row request-actions">
                    <button className="secondary-button" type="button" aria-label={`Edit ${request.itemName} request`}
                      onClick={() => { setNotice(""); show({ kind: "edit", request }) }}>Edit</button>
                    <button className="secondary-button" type="button" aria-label={`Cancel ${request.itemName} request`}
                      onClick={() => { setNotice(""); show({ kind: "cancel", request }) }}>Cancel</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      {view.kind === "cancel" && (
        <section className="request-card request-section">
          <h3 ref={heading} tabIndex={-1}>Cancel this request?</h3>
          <p>{isService ? view.request.itemName : `${view.request.quantity} × ${view.request.itemName}`}</p>
          <div className="button-row request-actions">
            <button className="secondary-button" type="button" disabled={busy} onClick={() => show(requestsView)}>Keep request</button>
            <button className="primary-button" type="button" disabled={busy} onClick={cancelRequest}>
              {busy ? "Cancelling…" : "Confirm cancellation"}
            </button>
          </div>
        </section>
      )}
    </div>
  )
}
