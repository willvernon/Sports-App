import { useEffect, useRef } from "react";

interface SwipeHandlers {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
}

interface SwipeOptions {
  threshold?: number;
  preventDefaultTouchmoveEvent?: boolean;
}

/**
 * Touch swipe helper. Handlers are stored in a ref so parent re-renders that
 * pass inline lambdas do not re-bind listeners every frame.
 */
export function useSwipe<T extends HTMLElement>(
  handlers: SwipeHandlers,
  options: SwipeOptions = {}
) {
  const { threshold = 50, preventDefaultTouchmoveEvent = false } = options;
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const elementRef = useRef<T>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      touchStartRef.current = {
        x: touch.clientX,
        y: touch.clientY,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (preventDefaultTouchmoveEvent) {
        e.preventDefault();
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStartRef.current) return;

      const touch = e.changedTouches[0];
      const deltaX = touch.clientX - touchStartRef.current.x;
      const deltaY = touch.clientY - touchStartRef.current.y;
      const absDeltaX = Math.abs(deltaX);
      const absDeltaY = Math.abs(deltaY);
      const h = handlersRef.current;

      if (absDeltaX > absDeltaY && absDeltaX > threshold) {
        if (deltaX > 0) h.onSwipeRight?.();
        else h.onSwipeLeft?.();
      } else if (absDeltaY > absDeltaX && absDeltaY > threshold) {
        if (deltaY > 0) h.onSwipeDown?.();
        else h.onSwipeUp?.();
      }

      touchStartRef.current = null;
    };

    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchmove", handleTouchMove, {
      passive: !preventDefaultTouchmoveEvent,
    });
    element.addEventListener("touchend", handleTouchEnd, { passive: true });

    return () => {
      element.removeEventListener("touchstart", handleTouchStart);
      element.removeEventListener("touchmove", handleTouchMove);
      element.removeEventListener("touchend", handleTouchEnd);
    };
  }, [threshold, preventDefaultTouchmoveEvent]);

  return elementRef;
}
