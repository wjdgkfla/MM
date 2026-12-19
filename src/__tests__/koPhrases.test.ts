import { toKorean } from '@/lib/i18n/koPhrases'

test('translates exact, composed and relative-time text', () => {
  expect(toKorean('Brand New')).toBe('새 상품')
  expect(toKorean('3d ago')).toBe('3일 전')
  expect(toKorean('2mo ago')).toBe('2개월 전')
  expect(toKorean('Blocked Alex')).toBe('Alex님을 차단했습니다')
  expect(toKorean('Listing marked as sold')).toBe('판매 완료로 변경했습니다')
  expect(toKorean('IKEA desk')).toBe('IKEA desk')
  expect(toKorean(' on campus ')).toBe(' on campus ')
})
