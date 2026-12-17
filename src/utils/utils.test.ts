import { describe, expect, it } from 'vitest'
import { errorMessage } from './errors'
import { isKeyOf, isRecord } from './guards'
import { clamp } from './math'
import { pluralize, slugify } from './text'

describe('guards', () => {
  const isColour = isKeyOf({ red: 1, blue: 2 })

  it('accepts own registry keys only', () => {
    expect(isColour('red')).toBe(true)
    expect(isColour('green')).toBe(false)
    expect(isColour('constructor')).toBe(false)
    expect(isColour(1)).toBe(false)
  })

  it('recognises plain objects', () => {
    expect(isRecord({})).toBe(true)
    expect(isRecord([])).toBe(false)
    expect(isRecord(null)).toBe(false)
  })
})

describe('text', () => {
  it('pluralizes', () => {
    expect(pluralize(1, 'game')).toBe('1 game')
    expect(pluralize(0, 'game')).toBe('0 games')
    expect(pluralize(2, 'Platinum', 'Platinums')).toBe('2 Platinums')
  })

  it('slugifies', () => {
    expect(slugify('Élden Ring: A–Z!')).toBe('elden-ring-a-z')
  })
})

it('clamps', () => {
  expect(clamp(5, 0, 3)).toBe(3)
  expect(clamp(-1, 0, 3)).toBe(0)
})

it('reads error messages', () => {
  expect(errorMessage(new Error('boom'))).toBe('boom')
  expect(errorMessage('plain')).toBe('plain')
  expect(errorMessage(42)).toBe('Unknown error')
})
