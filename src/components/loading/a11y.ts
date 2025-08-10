import { useEffect, useRef, useState } from 'react'

let liveRegion: HTMLElement | null = null

export function announce(message: string) {
  if (typeof document === 'undefined') return
  if (!liveRegion) {
    liveRegion = document.createElement('div')
    liveRegion.setAttribute('aria-live', 'polite')
    liveRegion.setAttribute('role', 'status')
    liveRegion.className = 'sr-only'
    document.body.appendChild(liveRegion)
  }
  liveRegion.textContent = message
}

export function useSmartLoader(isLoading: boolean, delay = 150, minDuration = 300) {
  const [show, setShow] = useState(false)
  const startRef = useRef<number | null>(null)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    if (isLoading) {
      announce('Loading')
      startRef.current = Date.now()
      timer = setTimeout(() => setShow(true), delay)
    } else {
      const elapsed = startRef.current ? Date.now() - startRef.current : 0
      const remaining = minDuration - elapsed
      timer = setTimeout(() => setShow(false), remaining > 0 ? remaining : 0)
      if (startRef.current) announce('Loaded')
      startRef.current = null
    }
    return () => clearTimeout(timer)
  }, [isLoading, delay, minDuration])

  return show
}
