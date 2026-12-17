import { useCallback, useEffect, useRef, useState, type Dispatch } from 'react'
import { downloadBlob, downloadJson, slugify } from '../lib/files'
import { shareUrl } from '../lib/share'
import type { GameList, PosterOptions } from '../lib/types'
import { SIZES, THEMES, TILE_SHAPES } from '../poster/options'
import { renderPoster } from '../poster/render'
import type { Action } from '../state/reducer'
import { useToast } from './toast-context'

const RENDER_DELAY_MS = 200

type BooleanOption = { [K in keyof PosterOptions]: PosterOptions[K] extends boolean ? K : never }[keyof PosterOptions]

const TOGGLES: [BooleanOption, string][] = [
  ['showTitles', 'Titles'],
  ['showBadges', 'Status badges'],
  ['showStats', 'Stats'],
  ['dimUnfinished', 'Dim unfinished'],
]

export function PosterPanel({ list, dispatch }: { list: GameList; dispatch: Dispatch<Action> }) {
  const toast = useToast()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const renderSeq = useRef(0)
  const [rendering, setRendering] = useState(false)
  const [missing, setMissing] = useState(0)

  const draw = useCallback(async () => {
    const canvas = canvasRef.current
    if (!canvas) return
    const seq = ++renderSeq.current
    setRendering(true)
    try {
      const result = await renderPoster(canvas, list, () => seq !== renderSeq.current)
      if (result) setMissing(result.missing)
    } catch (err) {
      console.error(err)
      toast(`Could not draw the poster: ${(err as Error).message}`, 'error')
    } finally {
      if (seq === renderSeq.current) setRendering(false)
    }
  }, [list, toast])

  // Redraw shortly after the list stops changing, so typing stays smooth.
  useEffect(() => {
    const timer = setTimeout(draw, RENDER_DELAY_MS)
    return () => clearTimeout(timer)
  }, [draw])

  const setOption = (patch: Partial<PosterOptions>) => dispatch({ type: 'updatePoster', id: list.id, patch })

  const download = async () => {
    await draw()
    try {
      canvasRef.current?.toBlob((blob) => {
        if (!blob) return toast('Could not create the image.', 'error')
        downloadBlob(blob, `${slugify(list.title) || 'game-list'}.png`)
        toast('Poster downloaded 🎉')
      }, 'image/png')
    } catch {
      toast('One of the covers blocks downloading. Upload that image instead of linking it.', 'error')
    }
  }

  const share = async () => {
    const url = await shareUrl(list, window.location)
    const note = list.entries.some((e) => e.cover.startsWith('data:')) ? ' Uploaded covers are not included in links.' : ''
    try {
      await navigator.clipboard.writeText(url)
      toast(`Share link copied!${note}`)
    } catch {
      prompt('Copy this link:', url)
    }
  }

  const p = list.poster
  return (
    <section className="panel preview">
      <div className="poster-options">
        <label className="field compact">
          <span>Size</span>
          <select value={p.size} onChange={(e) => setOption({ size: e.target.value as PosterOptions['size'] })}>
            {Object.entries(SIZES).map(([id, s]) => (
              <option key={id} value={id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field compact">
          <span>Theme</span>
          <select value={p.theme} onChange={(e) => setOption({ theme: e.target.value as PosterOptions['theme'] })}>
            {Object.entries(THEMES).map(([id, t]) => (
              <option key={id} value={id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field compact">
          <span>Tiles</span>
          <select value={p.tile} onChange={(e) => setOption({ tile: e.target.value as PosterOptions['tile'] })}>
            {Object.entries(TILE_SHAPES).map(([id, t]) => (
              <option key={id} value={id}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <div className="checks">
          {TOGGLES.map(([key, label]) => (
            <label key={key} className="check">
              <input type="checkbox" checked={p[key]} onChange={(e) => setOption({ [key]: e.target.checked })} /> {label}
            </label>
          ))}
        </div>
      </div>

      <div className="canvas-wrap">
        <canvas ref={canvasRef} id="poster" role="img" aria-label="Poster preview" />
        <div className={`canvas-loading ${rendering ? 'show' : ''}`}>Rendering…</div>
      </div>

      {missing > 0 && (
        <p className="hint error">
          {missing} cover{missing > 1 ? 's' : ''} could not be loaded. Try another image URL or upload the file instead.
        </p>
      )}

      <div className="button-row preview-actions">
        <button type="button" className="btn primary" onClick={download}>
          ⬇ Download PNG
        </button>
        <button type="button" className="btn ghost" onClick={share}>
          🔗 Copy share link
        </button>
        <button type="button" className="btn ghost" onClick={() => downloadJson(list, slugify(list.title))}>
          Export JSON
        </button>
      </div>
    </section>
  )
}
