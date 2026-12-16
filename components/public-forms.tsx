"use client";

import { useRef, useState } from "react";
import { reviewPrice, whatsappLink } from "@/lib/config";

export function RequestCode() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const submitting = useRef(false);

  function close() {
    if (!pending) {
      setOpen(false);
      setError("");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Please enter your name.");
      return;
    }

    // Start the handoff from the original submit gesture. If the browser blocks
    // the new tab, the same-tab navigation below still completes the handoff.
    const whatsappWindow = window.open("about:blank", "_blank");
    if (whatsappWindow) whatsappWindow.opener = null;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ type: "code", name: trimmedName, website: "" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not save your request.");

      const message = `Hey Zaidi, My name is ${trimmedName}, I would like a C.V review code`;
      const link = whatsappLink(message);
      setWhatsappUrl(link);
      if (whatsappWindow && !whatsappWindow.closed) {
        try {
          whatsappWindow.location.replace(link);
        } catch { /* Keep the request confirmation visible and offer a link. */ }
      }
      setName(trimmedName);
      setSubmitted(true);
    } catch (cause) {
      whatsappWindow?.close();
      setError(cause instanceof Error ? cause.message : "Could not submit your request.");
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <button type="button" className="button button-primary" onClick={() => { setOpen(true); setSubmitted(false); setError(""); }}>
        Get a code <span aria-hidden="true">→</span>
      </button>
      {open && (
        <div className="request-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="request-heading" onClick={(event) => { if (event.target === event.currentTarget) close(); }}>
          <div className="request-modal-content">
            <div className="request-modal-header">
              <div>
                <p className="eyebrow">MERITUM / ACCESS</p>
                <h2 id="request-heading" className="display request-modal-title">Request a code</h2>
              </div>
              <button aria-label="Close request dialog" className="button" onClick={close}>Close</button>
            </div>
            {submitted ? (
              <div className="request-success" role="status">
                <p>Your request is saved. Continue in WhatsApp with the pre-filled message and press Send.</p>
                {whatsappUrl && <p><a href={whatsappUrl} target="_blank" rel="noreferrer">Open WhatsApp to continue →</a></p>}
                <p>Review price: <strong>PKR {reviewPrice()}</strong>. Payment instructions are provided on WhatsApp.</p>
                <button type="button" className="button" onClick={close}>Done</button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <p className="request-description">Share your name so we can identify your request.</p>
                <div className="field">
                  <label htmlFor="req-name">Name <span aria-hidden="true">*</span></label>
                  <input id="req-name" value={name} onChange={(event) => setName(event.target.value)} required maxLength={100} autoComplete="name" />
                </div>
                {error && <p role="alert" className="error">{error}</p>}
                <button className="button button-primary" type="submit" disabled={pending}>{pending ? "Opening WhatsApp…" : "Continue to WhatsApp →"}</button>
                <p className="eyebrow request-payment">PKR {reviewPrice()} · PAYMENT INSTRUCTIONS ON WHATSAPP</p>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
