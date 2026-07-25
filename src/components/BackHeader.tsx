"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { BackIcon } from "./icons";

/**
 * Back navigation for detail screens. Uses history when there is somewhere to
 * go back to, and falls back to a real link otherwise — so a shared or
 * deep-linked URL never leaves you stranded on a dead back button.
 */
export function BackHeader({
  title,
  fallbackHref = "/",
  action,
}: {
  title?: string;
  fallbackHref?: string;
  action?: ReactNode;
}) {
  const router = useRouter();

  const goBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fallbackHref);
  };

  return (
    <header className="flex items-center gap-1 px-2 pb-1 pt-2">
      <button
        type="button"
        onClick={goBack}
        aria-label="Back"
        className="rounded-lg p-2 text-[var(--color-text)] active:bg-[var(--color-surface-2)]"
      >
        <BackIcon />
      </button>

      {title ? (
        <h1 className="min-w-0 flex-1 truncate text-[15px] font-semibold text-[var(--color-text)]">
          {title}
        </h1>
      ) : (
        <span className="flex-1" />
      )}

      {action}
    </header>
  );
}
