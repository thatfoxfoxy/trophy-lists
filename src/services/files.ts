/** How long the browser gets to start a download before its object URL is released. */
const REVOKE_DELAY_MS = 2000
const UPLOAD_MAX_SIDE = 600
const UPLOAD_JPEG_QUALITY = 0.82

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS)
}

export function downloadJson(data: unknown, name: string): void {
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `${name}.json`)
}

export async function readJsonFile(file: File): Promise<unknown> {
  return JSON.parse(await file.text())
}

export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`the server answered ${response.status}`)
  return response.json()
}

export const isImageFile = (file: File): boolean => file.type.startsWith('image/')

/** Downscales an uploaded image to a JPEG data URL, so it fits comfortably in localStorage. */
export async function imageFileToDataUrl(file: File, maxSide = UPLOAD_MAX_SIDE): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', UPLOAD_JPEG_QUALITY)
}
