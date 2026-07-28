/**
 * Analytics no-ops — remote event logging not wired for local MVP.
 * Re-wire when your pipeline / observability stack is ready.
 */

export async function trackActivity(
  _eventType: string,
  _metadata?: Record<string, unknown>
): Promise<void> {
  // no-op
}

export async function logError(
  _error: Error | string,
  _context?: Record<string, unknown>
): Promise<void> {
  // no-op
}

export async function trackActivitiesBatch(
  _events: Array<{ eventType: string; metadata?: Record<string, unknown> }>
): Promise<void> {
  // no-op
}
