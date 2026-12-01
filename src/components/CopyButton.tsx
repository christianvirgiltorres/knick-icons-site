"use client";
import { useEffect, useRef, useState } from "react";
import { copyText } from "@/lib/clipboard";

interface Props {
  /** Text to copy, or a function returning it (may be async). */
  value: string | (() => string | Promise<string>);
  label: string;
  className?: string;
  onCopied?: (label: string) => void;
}

export function CopyButton({ value, label, className = "btn", onCopied }: Props) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={className}
      data-copy={label}
      onClick={async () => {
        const v = typeof value === "function" ? value() : value;
        const ok = await copyText(v instanceof Promise ? v : Promise.resolve(v).then((x) => x));
        setState(ok ? "done" : "failed");
        if (ok) onCopied?.(label);
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setState("idle"), 1600);
      }}
    >
      <span aria-live="polite">{state === "done" ? "Copied" : state === "failed" ? "Copy failed" : label}</span>
    </button>
  );
}
