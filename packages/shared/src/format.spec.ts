import { describe, expect, it } from 'vitest'

import { formatBytes, formatCount, formatDateTime } from './format'

describe('formatDateTime', () => {
  it('把 ISO 的 T 换成空格并截到秒', () => {
    expect(formatDateTime('2026-10-09T18:00:00')).toBe('2026-10-09 18:00:00')
    expect(formatDateTime('2026-10-09T18:00:00.123Z')).toBe('2026-10-09 18:00:00')
  })

  it('空值统一显示 -', () => {
    expect(formatDateTime(null)).toBe('-')
    expect(formatDateTime(undefined)).toBe('-')
    expect(formatDateTime('')).toBe('-')
  })
})

describe('formatCount', () => {
  it('一万以下保留千分位', () => {
    expect(formatCount(0)).toBe('0')
    expect(formatCount(9999)).toBe('9,999')
  })

  it('一万及以上压缩成「万」，整数不带小数点', () => {
    expect(formatCount(10_000)).toBe('1万')
    expect(formatCount(100_000)).toBe('10万')
    expect(formatCount(123_456)).toBe('12.3万')
    expect(formatCount(1_204_318)).toBe('120.4万')
  })

  it('空值显示 -', () => {
    expect(formatCount(null)).toBe('-')
    expect(formatCount(undefined)).toBe('-')
  })
})

describe('formatBytes', () => {
  it('按 1024 进位分档', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1023)).toBe('1023 B')
    expect(formatBytes(1024)).toBe('1.0 KB')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(1024 ** 2)).toBe('1.0 MB')
    expect(formatBytes(1024 ** 3)).toBe('1.00 GB')
  })

  it('空值显示 -', () => {
    expect(formatBytes(null)).toBe('-')
    expect(formatBytes(undefined)).toBe('-')
  })
})
