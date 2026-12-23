import { useState } from "react";

export interface WaitlistLabels {
  label: string;
  placeholder: string;
  cta: string;
  sending: string;
  hint: string;
  success: string;
  error: string;
  invalid: string;
}

interface Props {
  labels: WaitlistLabels;
  locale: string;
  endpoint?: string;
  id: string;
  align?: "left" | "center";
  tone?: "day" | "night";
}

type Status = "idle" | "sending" | "success" | "error" | "invalid";

export default function WaitlistForm({
  labels,
  locale,
  endpoint,
  id,
  align = "center",
  tone = "day",
}: Props) {
  const [status, setStatus] = useState<Status>("idle");
  const [email, setEmail] = useState("");

  async function submit() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus("invalid");
      return;
    }
    setStatus("sending");
    try {
      if (!endpoint) throw new Error("waitlist endpoint not configured");
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, locale }),
      });
      if (!res.ok) throw new Error(`waitlist signup failed: ${res.status}`);
      setStatus("success");
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  }

  if (status === "success") {
    const accent = tone === "night" ? "text-night-accent" : "text-day-accent";
    return (
      <p
        className="flex w-[min(28rem,100%)] animate-[success-rise_600ms_var(--ease-out-quint)_both] flex-col items-center gap-3 p-4 text-center text-lead font-medium"
        role="status"
      >
        <svg
          className={`size-10 ${accent}`}
          viewBox="0 0 40 40"
          fill="none"
          stroke="currentColor"
          aria-hidden="true"
        >
          <circle
            cx="20"
            cy="20"
            r="18"
            strokeWidth="2"
            className="animate-[check-draw_700ms_var(--ease-out-quint)_100ms_forwards] [stroke-dasharray:113] [stroke-dashoffset:113]"
          />
          <path
            d="M13 20.5l5 5 9-10"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-[check-draw_450ms_var(--ease-out-quint)_600ms_forwards] [stroke-dasharray:22] [stroke-dashoffset:22]"
          />
        </svg>
        {labels.success}
      </p>
    );
  }

  const inputId = `${id}-email`;
  const showError = status === "error" || status === "invalid";
  const msgAlign =
    align === "left"
      ? "text-center min-[940px]:text-left min-[940px]:pl-4"
      : "text-center";
  const hintColor = tone === "night" ? "text-night-subtle" : "text-day-subtle";
  const errorColor =
    tone === "night"
      ? "text-[oklch(0.78_0.13_20)]"
      : "text-[oklch(0.5_0.19_25)]";

  return (
    <form
      className="w-[min(28rem,100%)]"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      noValidate
    >
      <div className="cera-glass flex gap-2 p-2 focus-within:ring-2 focus-within:ring-[var(--cera-accent)]/70 max-[480px]:flex-col">
        <label className="sr-only" htmlFor={inputId}>
          {labels.label}
        </label>
        <input
          id={inputId}
          type="email"
          name="email"
          autoComplete="email"
          required
          placeholder={labels.placeholder}
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (showError) setStatus("idle");
          }}
          aria-invalid={status === "invalid" || undefined}
          aria-describedby={showError ? `${inputId}-msg` : undefined}
          disabled={status === "sending"}
          className="cera-field min-w-0 flex-1 bg-transparent px-4 py-3 focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={status === "sending"}
          className="cera-primary cursor-pointer px-6 py-3 whitespace-nowrap max-[480px]:py-4"
        >
          {status === "sending" ? labels.sending : labels.cta}
        </button>
      </div>
      <p
        className={`mt-3 text-sm ${msgAlign} ${showError ? `font-medium ${errorColor}` : hintColor}`}
        id={`${inputId}-msg`}
        role={showError ? "alert" : undefined}
      >
        {status === "invalid"
          ? labels.invalid
          : status === "error"
            ? labels.error
            : labels.hint}
      </p>
    </form>
  );
}
