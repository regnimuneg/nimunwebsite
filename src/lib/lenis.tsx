import Lenis from 'lenis'
import { createContext, useContext, useEffect, useMemo, useState } from 'react'

interface LenisContextProps {
  lenis: Lenis | null
}

const LenisContext = createContext<LenisContextProps>({ lenis: null })

interface LenisProviderProps {
  children: React.ReactNode
}

export function LenisProvider(props: LenisProviderProps) {
  const [lenis, setLenis] = useState<Lenis | null>(null)

  useEffect(() => {
    const shouldUseNativeScroll = window.matchMedia(
      '(max-width: 768px), (pointer: coarse), (prefers-reduced-motion: reduce)'
    ).matches

    if (shouldUseNativeScroll) {
      return
    }

    const lenis = new Lenis({
      duration: 0.9,
      touchMultiplier: 1,
      wheelMultiplier: 1,
      infinite: false,
      gestureOrientation: 'vertical',
    })

    const lenisStateFrame = window.requestAnimationFrame(() => setLenis(lenis))

    return () => {
      window.cancelAnimationFrame(lenisStateFrame)
      if (lenis) {
        lenis.destroy()
      }
      setLenis(null)
    }
  }, [])

  useEffect(() => {
    if (!lenis) return

    let animationFrameHandle = 0

    const render: FrameRequestCallback = (time) => {
      lenis.raf(time)
      animationFrameHandle = requestAnimationFrame(render)
    }
    animationFrameHandle = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(animationFrameHandle)
    }
  }, [lenis])

  const memoedValue = useMemo(() => ({ lenis: lenis }), [lenis])

  return <LenisContext.Provider value={memoedValue}>{props.children}</LenisContext.Provider>
}

export function useLenis() {
  return useContext(LenisContext)
}
