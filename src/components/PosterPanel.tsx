import { isUploadedCover } from '../domain/entry'
import { SIZES, THEMES, TILE_SHAPES } from '../domain/poster-options'
import type { GameList, PosterOptions } from '../domain/types'
import { useToast } from '../hooks/toast'
import { usePosterRenderer } from '../hooks/usePosterRenderer'
import { copyText } from '../services/browser'
import { downloadBlob, downloadJson } from '../services/files'
import { shareUrl } from '../services/share'
import { useListCommands } from '../state/store'
import { classNames } from '../utils/class-names'
import { pluralize, slugify } from '../utils/text'
import { SelectField } from './SelectField'

type BooleanOption = { [K in keyof PosterOptions]: PosterOptions[K] extends boolean ? K : never }[keyof PosterOptions]

const TOGGLES: { option: BooleanOption; label: string }[] = [
  { option: 'showTitles', label: 'Titles' },
  { option: 'showBadges', label: 'Status badges' },
  { option: 'showStats', label: 'Stats' },
  { option: 'dimUnfinished', label: 'Dim unfinished' },
]

const fileNameFor = (list: GameList): string => slugify(list.title) || 'game-list'

export function PosterPanel({ list }: { list: GameList }) {
  const toast = useToast()
  const { updatePoster } = useListCommands(list.id)
  const { canvasRef, isRendering, missingCovers, renderNow } = usePosterRenderer(list)
  const options = list.poster

  const downloadPng = async () => {
    await renderNow()
    try {
      canvasRef.current?.toBlob((blob) => {
        if (!blob) return toast('Could not create the image.', 'error')
        downloadBlob(blob, `${fileNameFor(list)}.png`)
        toast('Poster downloaded 🎉')
      }, 'image/png')
    } catch {
      // A cover from a host without CORS "taints" the canvas, which then refuses to export.
      toast('One of the covers blocks downloading. Upload that image instead of linking it.', 'error')
    }
  }

  const copyShareLink = async () => {
    const copied = await copyText(await shareUrl(list, window.location))
    if (!copied) return
    const hasUploads = list.entries.some((entry) => isUploadedCover(entry.cover))
    toast(`Share link copied!${hasUploads ? ' Uploaded covers are not included in links.' : ''}`)
  }

  return (
    <section className="panel preview">
      <div className="poster-options">
        <SelectField label="Size" value={options.size} options={SIZES} onChange={(size) => updatePoster({ size })} />
        <SelectField label="Theme" value={options.theme} options={THEMES} onChange={(theme) => updatePoster({ theme })} />
        <SelectField label="Tiles" value={options.tile} options={TILE_SHAPES} onChange={(tile) => updatePoster({ tile })} />
        <div className="checks">
          {TOGGLES.map(({ option, label }) => (
            <label key={option} className="check">
              <input type="checkbox" checked={options[option]} onChange={(event) => updatePoster({ [option]: event.target.checked })} />{' '}
              {label}
            </label>
          ))}
        </div>
      </div>

      <div className="canvas-wrap">
        <canvas ref={canvasRef} id="poster" role="img" aria-label="Poster preview" />
        <div className={classNames('canvas-loading', isRendering && 'show')}>Rendering…</div>
      </div>

      {missingCovers > 0 && (
        <p className="hint error">
          {pluralize(missingCovers, 'cover')} could not be loaded. Try another image URL or upload the file instead.
        </p>
      )}

      <div className="button-row preview-actions">
        <button type="button" className="btn primary" onClick={downloadPng}>
          ⬇ Download PNG
        </button>
        <button type="button" className="btn ghost" onClick={copyShareLink}>
          🔗 Copy share link
        </button>
        <button type="button" className="btn ghost" onClick={() => downloadJson(list, fileNameFor(list))}>
          Export JSON
        </button>
      </div>
    </section>
  )
}
