import { useEffect, useRef, useState, type RefObject } from 'react'

/**
 * Observes when an element enters the viewport so CSS entrance animations can
 * trigger cleanly via React state instead of imperative DOM queries.
 * Immediately marks elements visible when `prefers-reduced-motion` is enabled
 * or `IntersectionObserver` is unavailable.
 */
export function useScrollReveal<T extends HTMLElement = HTMLDivElement>(
  threshold = 0.14,
): readonly [RefObject<T | null>, boolean] {
  const ref = useRef<T | null>(null)
  const [isVisible, setIsVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return true
    }
    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    return reducedMotion || !('IntersectionObserver' in window)
  })

  useEffect(() => {
    if (isVisible) {
      return
    }
    const element = ref.current
    if (!element) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true)
          observer.disconnect()
        }
      },
      { threshold },
    )

    observer.observe(element)
    return () => {
      observer.disconnect()
    }
  }, [isVisible, threshold])

  return [ref, isVisible] as const
}
