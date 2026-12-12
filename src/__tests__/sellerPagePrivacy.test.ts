import { toPublicSeller } from '@/lib/publicSeller'
import { readFileSync } from 'fs'
import type { User } from '@/lib/types'

test('drops email, role and account state', () => {
  const result = toPublicSeller({ displayName: 'A', gmuEmail: 'a@gmu.edu', role: 'admin', accountState: 'active' } as User)
  expect(JSON.stringify(result)).not.toMatch(/gmu\.edu|admin|accountState/)
})

test('the seller page only passes the filtered seller to client components', () => {
  const page = readFileSync('src/app/seller/[id]/page.tsx', 'utf8')
  expect(page).toContain('seller={toPublicSeller(seller)}')
  expect(page).not.toContain('seller={seller}')
})
