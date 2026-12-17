import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameList } from '../domain/types'
import { renderPoster } from '../poster/render'
import { errorMessage } from '../utils/errors'
import { useToast } from './toast'

/** Redraw shortly after the list stops changing, so typing stays smooth. */
const RENDER_DELAY_MS = 200

/** Draws `list` onto the returned canvas ref whenever it changes, debounced. */
export function usePosterRenderer(list: GameList) {
  const toast = useToast()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latestRender = useRef(0)
  const [isRendering, setIsRendering] = useState(false)
  const [missingCovers, setMissingCovers] = useState(0)

  /** Draws right away; resolves once done. A newer call makes an older, unfinished one stop. */
  const renderNow = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const render = ++latestRender.current
    const isStale = () => render !== latestRender.current
    setIsRendering(true)
    try {
      const result = await renderPoster(canvas, list, { isStale })
      if (result) setMissingCovers(result.missingCovers)
    } catch (error) {
      console.error(error)
      toast(`Could not draw the poster: ${errorMessage(error)}`, 'error')
    } finally {
      if (!isStale()) setIsRendering(false)
    }
  }, [list, toast])

  useEffect(() => {
    const timer = setTimeout(renderNow, RENDER_DELAY_MS)
    return () => clearTimeout(timer)
  }, [renderNow])

  return { canvasRef, isRendering, missingCovers, renderNow }
}
