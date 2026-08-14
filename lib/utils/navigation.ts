type AppRouter = {
  back: () => void;
  push: (href: string) => void;
};

/**
 * Stay inside the app on Back. Shared / cold links have no in-app history,
 * so we send those users to the scores slate instead of leaving the site.
 */
export function navigateBack(
  router: AppRouter,
  fallback = "/scores"
): void {
  if (typeof window === "undefined") {
    router.push(fallback);
    return;
  }

  try {
    const referrer = document.referrer;
    if (referrer) {
      const origin = new URL(referrer).origin;
      if (origin === window.location.origin) {
        router.back();
        return;
      }
    }
  } catch {
    // Invalid referrer — fall through to the slate.
  }

  router.push(fallback);
}
