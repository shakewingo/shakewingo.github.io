"use client";

import { useEffect } from "react";

export default function RedirectNow({ to }: { to: string }) {
  useEffect(() => {
    window.location.replace(to + window.location.hash);
  }, [to]);
  return null;
}
