"use client";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { if (error.digest) console.error("[meritum] Page error", { digest: error.digest }); }, [error.digest]);
  return <main className="wrap section"><p className="eyebrow">SOMETHING WENT WRONG</p><h1 className="display" style={{ fontSize: 48 }}>We could not finish that step.</h1><p style={{ color: "var(--muted)" }}>Please retry. If a review report was saved before the connection failed, redeem the same code to recover the latest report.</p><button className="button button-primary" onClick={() => reset()}>Try again</button></main>;
}
