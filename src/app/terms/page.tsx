import type { Metadata } from 'next'
import { LegalDoc, LegalPage } from '@/components/LegalPage'
import { SUPPORT_EMAIL } from '@/lib/support'

export const metadata: Metadata = { title: 'Terms of Use | Mason Market' }

const en: LegalDoc = {
  title: 'Terms of Use',
  updated: 'Last updated December 18, 2026',
  sections: [
    { heading: 'Who can use Mason Market', body: [
      'You need a GMU email address. One account per person, and you are responsible for what happens on it.',
    ] },
    { heading: 'What you may not post or do', body: [
      'No illegal, stolen, counterfeit or recalled items. No weapons, drugs, alcohol, tobacco, live animals, or academic work sold to be submitted as someone else\'s.',
      'No harassment, spam, scams, or collecting other people\'s information.',
      'Only post photos and text you have the right to use, and describe items honestly.',
    ] },
    { heading: 'Buying and selling', body: [
      'Deals are between buyer and seller. Mason Market does not take payments, ship items, inspect them, or guarantee any sale.',
      'Meet in a public place on campus and check the item before you pay.',
    ] },
    { heading: 'Moderation', body: [
      'We may hide listings or suspend accounts that break these terms or put other people at risk. Use the Report button to flag a problem.',
    ] },
    { heading: 'No warranty', body: [
      'The site is provided as is. To the extent the law allows, we are not liable for losses from a trade or from the site being unavailable.',
    ] },
    { heading: 'Contact', body: [`Mason Market is not affiliated with or endorsed by George Mason University. Contact us at ${SUPPORT_EMAIL}.`] },
  ],
}

const ko: LegalDoc = {
  title: '이용약관',
  updated: '최종 수정일: 2026년 12월 18일',
  sections: [
    { heading: '이용 대상', body: [
      'GMU 이메일이 필요합니다. 한 사람당 하나의 계정만 사용할 수 있으며, 계정에서 일어나는 활동에 대한 책임은 본인에게 있습니다.',
    ] },
    { heading: '금지 사항', body: [
      '불법, 도난, 위조, 리콜 제품은 올릴 수 없습니다. 무기, 마약, 주류, 담배, 살아 있는 동물, 타인의 과제로 제출할 목적의 학업 결과물도 금지됩니다.',
      '괴롭힘, 스팸, 사기, 타인의 정보 수집을 금지합니다.',
      '사용할 권리가 있는 사진과 글만 올리고, 물건을 사실대로 설명하세요.',
    ] },
    { heading: '거래', body: [
      '거래는 구매자와 판매자 사이에서 이루어집니다. Mason Market은 결제, 배송, 물품 검수를 하지 않으며 거래를 보증하지 않습니다.',
      '캠퍼스 내 공개된 장소에서 만나고, 결제 전에 물건을 확인하세요.',
    ] },
    { heading: '운영 정책', body: [
      '약관을 어기거나 다른 사람을 위험하게 하는 매물은 숨기고 계정은 정지할 수 있습니다. 문제가 있으면 신고 버튼을 사용하세요.',
    ] },
    { heading: '보증의 부인', body: [
      '사이트는 있는 그대로 제공됩니다. 법이 허용하는 범위에서, 거래나 서비스 중단으로 인한 손해에 책임지지 않습니다.',
    ] },
    { heading: '문의', body: [`Mason Market은 George Mason University와 제휴하거나 승인받은 서비스가 아닙니다. 문의: ${SUPPORT_EMAIL}`] },
  ],
}

export default function TermsPage() {
  return <LegalPage en={en} ko={ko} />
}
