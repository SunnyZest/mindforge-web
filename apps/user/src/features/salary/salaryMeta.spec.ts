import { describe, expect, it } from 'vitest'

import {
  COMPANY_OPTIONS,
  CONFIDENCE_META,
  EDUCATION_OPTIONS,
  moneyK,
  moneyWan,
  toYuan,
} from './salaryMeta'

describe('salaryMeta（薪酬展示与换算）', () => {
  it('toYuan：空值 / 非正数不传；按万换算成元', () => {
    expect(toYuan(null)).toBeUndefined()
    expect(toYuan(0)).toBeUndefined()
    expect(toYuan(-3)).toBeUndefined()
    expect(toYuan(25.5)).toBe(255000)
    expect(toYuan(30)).toBe(300000)
  })

  it('moneyK：月薪按 K 展示，一位小数；null 显示 --', () => {
    expect(moneyK(null)).toBe('--')
    expect(moneyK(0)).toBe('0.0K')
    expect(moneyK(25500)).toBe('25.5K')
    expect(moneyK(12345)).toBe('12.3K')
  })

  it('moneyWan：年包按万展示，一位小数；null 显示 --', () => {
    expect(moneyWan(null)).toBe('--')
    expect(moneyWan(0)).toBe('0.0 万')
    expect(moneyWan(300000)).toBe('30.0 万')
    expect(moneyWan(285000)).toBe('28.5 万')
  })

  it('置信度三档齐全且各有说明；学历 / 公司类型下拉选项与后端口径一致', () => {
    expect(Object.keys(CONFIDENCE_META).sort()).toEqual(['HIGH', 'LOW', 'MEDIUM'])
    expect(CONFIDENCE_META.HIGH).toMatchObject({ label: '较高', type: 'success' })
    expect(CONFIDENCE_META.MEDIUM).toMatchObject({ label: '一般', type: 'warning' })
    expect(CONFIDENCE_META.LOW).toMatchObject({ label: '较低', type: 'info' })
    expect(Object.values(CONFIDENCE_META).every((m) => m.hint.length > 0)).toBe(true)
    expect(EDUCATION_OPTIONS).toEqual(['大专', '本科', '硕士', '博士'])
    expect(COMPANY_OPTIONS).toEqual(['大厂', '中厂', '创业', '国企', '外企'])
  })
})
