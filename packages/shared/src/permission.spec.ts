import { describe, expect, it } from 'vitest'

import { hasAllPermissions, hasAnyPermission, hasPermission } from './permission'

describe('permission 判断', () => {
  it('精确命中才算有权限', () => {
    expect(hasPermission(['app:resume:read', 'app:job:read'], 'app:resume:read')).toBe(true)
    expect(hasPermission(['app:resume:read'], 'app:resume:write')).toBe(false)
    expect(hasPermission([], 'app:resume:read')).toBe(false)
  })

  it('超管通配符（* 或 *:*:*）直接放行', () => {
    expect(hasPermission(['*'], 'admin:user:delete')).toBe(true)
    expect(hasPermission(['*:*:*'], 'app:resume:read')).toBe(true)
  })

  it('hasAnyPermission：任一命中即可', () => {
    const granted = ['app:resume:read']
    expect(hasAnyPermission(granted, ['app:resume:write', 'app:resume:read'])).toBe(true)
    expect(hasAnyPermission(granted, ['app:job:read', 'app:offer:read'])).toBe(false)
  })

  it('hasAllPermissions：必须全部命中', () => {
    const granted = ['app:resume:read', 'app:resume:write']
    expect(hasAllPermissions(granted, ['app:resume:read', 'app:resume:write'])).toBe(true)
    expect(hasAllPermissions(granted, ['app:resume:read', 'app:job:read'])).toBe(false)
  })

  it('通配符对 any / all 同样生效', () => {
    expect(hasAnyPermission(['*'], ['app:resume:read'])).toBe(true)
    expect(hasAllPermissions(['*:*:*'], ['app:resume:read', 'app:job:write'])).toBe(true)
  })
})
