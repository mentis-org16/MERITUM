if (typeof window !== "undefined") {
  throw new Error("A server-only MERITUM module was imported by browser code.");
}

export {};
