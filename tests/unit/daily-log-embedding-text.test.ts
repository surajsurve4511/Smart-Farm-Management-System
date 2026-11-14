import { describe, expect, it } from 'vitest'
import { buildDailyLogEmbeddingText } from '../../src/lib/daily-log-embedding-text'

describe('buildDailyLogEmbeddingText', () => {
  it('keeps field context, observations, and analysis within Nomic’s safe input size', () => {
    const longText = 'Visible leaf symptoms and farm observations. '.repeat(500)
    const result = buildDailyLogEmbeddingText({
      plotName: 'Test Wheat Plot', crop: 'Wheat', notes: longText,
      imageDescriptions: [longText, longText, longText, 'Fourth description'], analysis: longText,
    })

    expect(result.length).toBeLessThanOrEqual(3_800)
    expect(result).toContain('Plot: Test Wheat Plot')
    expect(result).toContain('Crop: Wheat')
    expect(result).toContain('Notes:')
    expect(result).toContain('Image observations:')
    expect(result).toContain('1 additional image descriptions are saved with the journal record')
    expect(result).toContain('Analysis:')
    expect(result).toContain('[section shortened]')
  })

  it('handles missing optional text without inserting objects into the embedding input', () => {
    expect(buildDailyLogEmbeddingText({ plotName: null, imageDescriptions: [null, 12], analysis: null }))
      .toBe('Plot: Farm plot\nCrop: N/A\nNotes: None\nImage observations: None\nAnalysis: None')
  })
})
