const MAX_EMBEDDING_TEXT_CHARS = 3_800
const MAX_IMAGE_DESCRIPTIONS = 3

type DailyLogEmbeddingFields = {
  plotName?: unknown
  crop?: unknown
  notes?: unknown
  imageDescriptions?: unknown
  analysis?: unknown
}

function compactText(value: unknown, limit: number) {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
  if (text.length <= limit) return text
  return `${text.slice(0, limit - 18).trimEnd()}… [section shortened]`
}

export function buildDailyLogEmbeddingText(fields: DailyLogEmbeddingFields) {
  const descriptions = Array.isArray(fields.imageDescriptions)
    ? fields.imageDescriptions.filter((description): description is string => typeof description === 'string' && description.trim().length > 0)
    : []
  const shownDescriptions = descriptions.slice(0, MAX_IMAGE_DESCRIPTIONS)
  const imageNotes = shownDescriptions.map((description, index) => `Image ${index + 1}: ${compactText(description, 520)}`)
  const omittedImages = descriptions.length - shownDescriptions.length
  if (omittedImages > 0) imageNotes.push(`${omittedImages} additional image descriptions are saved with the journal record`)

  const sections = [
    `Plot: ${compactText(fields.plotName, 120) || 'Farm plot'}`,
    `Crop: ${compactText(fields.crop, 120) || 'N/A'}`,
    `Notes: ${compactText(fields.notes, 650) || 'None'}`,
    `Image observations: ${imageNotes.join(' | ') || 'None'}`,
    `Analysis: ${compactText(fields.analysis, 900) || 'None'}`,
  ]
  const content = sections.join('\n')
  if (content.length <= MAX_EMBEDDING_TEXT_CHARS) return content
  return `${content.slice(0, MAX_EMBEDDING_TEXT_CHARS - 18).trimEnd()}… [text shortened]`
}
