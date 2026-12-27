import { encode } from 'uqr'
import type { Receipt } from '../types'

/** Wide enough to read on any phone once it is sent; every other size below is in the same pixels. */
const WIDTH = 1080
const MARGIN = 72
const CONTENT = WIDTH - 2 * MARGIN
const HEADER = 208
const LOGO = 112
const LABEL_WIDTH = 236
const QR_SIZE = 288
/** The specification asks for 4 modules of white around the code. */
const QR_BORDER = 4

type Context = CanvasRenderingContext2D
interface Style {
  readonly size: number
  readonly weight: number
  readonly color: string
  readonly align?: CanvasTextAlign
}

/** Colors of the design system, with the brand of the company already applied (see useBrandTheme). */
function readColors() {
  const styles = getComputedStyle(document.documentElement)
  const token = (name: string, fallback: string) =>
    styles.getPropertyValue(`--color-${name}`).trim() || fallback
  return {
    brand: token('brand', '#1d4ed8'),
    onBrand: token('on-brand', '#ffffff'),
    accent: token('brand-accent', '#facc15'),
    onAccent: token('on-accent', '#0f172a'),
    surface: token('surface', '#ffffff'),
    ink: token('ink', '#0f172a'),
    inkMuted: token('ink-muted', '#64748b'),
    line: token('line', '#e2e8f0'),
    successSoft: token('success-soft', '#ecfdf5'),
    successInk: token('success-ink', '#047857'),
  }
}

function setStyle(context: Context, { size, weight, color, align = 'left' }: Style) {
  context.font = `${weight} ${size}px 'Inter Variable', system-ui, sans-serif`
  context.fillStyle = color
  context.textAlign = align
  context.textBaseline = 'alphabetic'
}

/** Splits a text into the lines that fit; a word that does not fit alone is broken. */
export function wrapText(
  text: string,
  maxWidth: number,
  widthOf: (text: string) => number,
): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const candidate = line ? `${line} ${word}` : word
    if (widthOf(candidate) <= maxWidth) {
      line = candidate
      continue
    }
    if (line) lines.push(line)
    line = ''
    for (const character of word) {
      if (line && widthOf(line + character) > maxWidth) {
        lines.push(line)
        line = ''
      }
      line += character
    }
  }
  if (line) lines.push(line)
  return lines
}

/** Writes a text from its first baseline and returns the baseline that would follow. */
function write(
  context: Context,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  style: Style,
): number {
  setStyle(context, style)
  const lines = wrapText(text, maxWidth, (part) => context.measureText(part).width)
  const lineHeight = Math.round(style.size * 1.35)
  lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight))
  return y + lines.length * lineHeight
}

function fillRounded(
  context: Context,
  color: string,
  [x, y, width, height]: readonly [number, number, number, number],
  radius: number,
) {
  context.fillStyle = color
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
  context.fill()
}

function drawLogo(
  context: Context,
  { issuer }: Receipt,
  logo: HTMLImageElement | null,
  colors: ReturnType<typeof readColors>,
) {
  const top = (HEADER - LOGO) / 2
  fillRounded(context, logo ? colors.surface : colors.accent, [MARGIN, top, LOGO, LOGO], 24)
  if (logo) {
    const inside = LOGO - 16
    const scale = Math.min(inside / logo.naturalWidth, inside / logo.naturalHeight)
    const [width, height] = [logo.naturalWidth * scale, logo.naturalHeight * scale]
    context.drawImage(logo, MARGIN + (LOGO - width) / 2, top + (LOGO - height) / 2, width, height)
    return
  }
  const center = MARGIN + LOGO / 2
  setStyle(context, { size: 48, weight: 800, color: colors.onAccent, align: 'center' })
  context.fillText(issuer.initials, center, top + LOGO / 2 + 17)
}

function drawQr(context: Context, text: string, x: number, y: number) {
  // Always black on white, whatever the brand: it is what every camera reads.
  const { data, size } = encode(text, { ecc: 'M', border: QR_BORDER })
  const module = Math.floor(QR_SIZE / size)
  const offset = Math.floor((QR_SIZE - module * size) / 2)
  context.fillStyle = '#ffffff'
  context.fillRect(x, y, QR_SIZE, QR_SIZE)
  context.fillStyle = '#000000'
  data.forEach((row, rowIndex) =>
    row.forEach((isDark, column) => {
      if (isDark) {
        context.fillRect(
          x + offset + column * module,
          y + offset + rowIndex * module,
          module,
          module,
        )
      }
    }),
  )
}

/** Draws the receipt from top to bottom and returns the height it took. */
function draw(context: Context, receipt: Receipt, logo: HTMLImageElement | null): number {
  const colors = readColors()
  context.fillStyle = colors.surface
  context.fillRect(0, 0, WIDTH, context.canvas.height)

  // Company
  context.fillStyle = colors.brand
  context.fillRect(0, 0, WIDTH, HEADER)
  drawLogo(context, receipt, logo, colors)
  const nameX = MARGIN + LOGO + 32
  const nameWidth = WIDTH - MARGIN - nameX
  const name = { size: 42, weight: 700, color: colors.onBrand }
  setStyle(context, name)
  const allNameLines = wrapText(
    receipt.issuer.name,
    nameWidth,
    (part) => context.measureText(part).width,
  )
  const nameLines =
    allNameLines.length > 2 ? [allNameLines[0], `${allNameLines[1]}…`] : allNameLines
  const nameTop = nameLines.length > 1 ? 76 : 100
  nameLines.forEach((line, index) => context.fillText(line, nameX, nameTop + index * 50))
  setStyle(context, { size: 28, weight: 500, color: colors.onBrand })
  context.fillText('Comprobante de reserva', nameX, nameTop + nameLines.length * 50 - 4)

  // Code and status
  let y = HEADER + 76
  const label = { size: 28, weight: 500, color: colors.inkMuted }
  setStyle(context, label)
  context.fillText('Código de reserva', MARGIN, y)
  setStyle(context, { size: 72, weight: 700, color: colors.ink })
  context.fillText(receipt.code, MARGIN, y + 82)
  setStyle(context, { size: 32, weight: 600, color: colors.successInk })
  const statusWidth = context.measureText(receipt.status).width + 64
  fillRounded(
    context,
    colors.successSoft,
    [WIDTH - MARGIN - statusWidth, y + 22, statusWidth, 68],
    34,
  )
  setStyle(context, { size: 32, weight: 600, color: colors.successInk, align: 'center' })
  context.fillText(receipt.status, WIDTH - MARGIN - statusWidth / 2, y + 67)
  y += 132

  const drawDivider = () => {
    context.fillStyle = colors.line
    context.fillRect(MARGIN, y, CONTENT, 2)
  }

  // Details
  drawDivider()
  y += 62
  for (const row of receipt.rows) {
    write(context, row.label, MARGIN, y, LABEL_WIDTH, label)
    y =
      write(context, row.value, MARGIN + LABEL_WIDTH, y, CONTENT - LABEL_WIDTH, {
        size: 34,
        weight: 600,
        color: colors.ink,
      }) + 18
  }
  drawDivider()
  y += 32

  // QR and contact
  drawQr(context, receipt.statusUrl, MARGIN - 16, y)
  const asideX = MARGIN + QR_SIZE + 16
  const asideWidth = WIDTH - MARGIN - asideX
  let asideY = write(context, 'Escaneá para ver el estado actual', asideX, y + 62, asideWidth, {
    size: 32,
    weight: 600,
    color: colors.ink,
  })
  if (receipt.issuer.contact.length > 0) {
    asideY = write(context, 'Contacto de la empresa', asideX, asideY + 24, asideWidth, label)
    for (const contact of receipt.issuer.contact) {
      asideY = write(context, contact, asideX, asideY, asideWidth, {
        size: 28,
        weight: 600,
        color: colors.ink,
      })
    }
  }
  y = Math.max(y + QR_SIZE, asideY) + 24
  drawDivider()

  // Small print
  const small = { size: 24, weight: 400, color: colors.inkMuted }
  y = write(context, `Emitido el ${receipt.issuedAt}.`, MARGIN, y + 50, CONTENT, small)
  y = write(context, 'Comprobante de reserva. No válido como factura.', MARGIN, y, CONTENT, small)
  return y + 28
}

function newContext(height: number): Context {
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available')
  return context
}

/** Null if it cannot be drawn: from another site without permission it would block the whole image. */
async function loadLogo(url: string | null): Promise<HTMLImageElement | null> {
  if (!url) return null
  const image = new Image()
  image.crossOrigin = 'anonymous'
  image.src = url
  try {
    await image.decode()
    return image.naturalWidth > 0 ? image : null
  } catch {
    return null
  }
}

/** The receipt as a PNG, made in this browser: it is never uploaded anywhere. */
export async function renderReceipt(receipt: Receipt): Promise<File> {
  const [logo] = await Promise.all([
    loadLogo(receipt.issuer.logoUrl),
    // The canvas does not wait for a font: without it, it would draw with another one.
    document.fonts.load("600 32px 'Inter Variable'", 'áñ$').catch(() => []),
  ])
  // Its height depends on the texts: a first pass only measures.
  const height = Math.ceil(draw(newContext(1), receipt, logo))
  const context = newContext(height)
  draw(context, receipt, logo)
  const image = await new Promise<Blob | null>((resolve) =>
    context.canvas.toBlob(resolve, 'image/png'),
  )
  if (!image) throw new Error('The browser could not make the image')
  return new File([image], receipt.fileName, { type: 'image/png' })
}
