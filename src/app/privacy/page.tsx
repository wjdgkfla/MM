import type { Metadata } from 'next'
import { LegalDoc, LegalPage } from '@/components/LegalPage'
import { SUPPORT_EMAIL } from '@/lib/support'

export const metadata: Metadata = { title: 'Privacy Policy | Mason Market' }

const en: LegalDoc = {
  title: 'Privacy Policy',
  updated: 'Last updated December 18, 2026',
  sections: [
    { heading: 'What we collect', body: [
      'Your GMU email, display name, home campus, and, if you add them, a bio and profile photo.',
      'What you post and do here: listings and their photos, messages and offers, meetup plans, ratings, reports, saved items and searches, and price watches.',
      'If you turn on push notifications, the address your browser gives us for sending them.',
      'Your IP address, kept briefly to limit abusive traffic.',
    ] },
    { heading: 'What other people see', body: [
      'Signed out or signed in, people can see your listings, display name, bio, profile photo, campus, join date, recent activity and ratings.',
      'Messages are visible to the two people in the conversation. Site administrators can access stored data when handling reports and abuse.',
      'Photos are shrunk in your browser before upload, which removes location data.',
    ] },
    { heading: 'Cookies', body: [
      'We use one cookie to keep you signed in, and browser storage for preferences such as language. We do not use advertising cookies.',
    ] },
    { heading: 'Who processes it', body: [
      'Supabase stores the database, files and sign-in accounts, and sends account emails. Vercel hosts the site. We do not sell your data.',
    ] },
    { heading: 'Deleting your account', body: [
      'You can delete your account in Settings. That removes your listings, uploaded photos, saved items and notifications, and replaces your name and email. Messages and completed trades stay visible to the other person, shown as "Deleted user". Ratings and reports are kept. We also keep a one-way fingerprint of your email, so that signing up again with it restores your rating history and any blocks against you.',
    ] },
    { heading: 'Contact', body: [`Questions or requests: ${SUPPORT_EMAIL}`] },
  ],
}

const ko: LegalDoc = {
  title: '개인정보 처리방침',
  updated: '최종 수정일: 2026년 12월 18일',
  sections: [
    { heading: '수집하는 정보', body: [
      'GMU 이메일, 표시 이름, 주 캠퍼스, 그리고 직접 추가한 경우 자기소개와 프로필 사진.',
      '이 사이트에서 올리거나 이용한 내용: 매물과 사진, 메시지와 가격 제안, 만남 약속, 평가, 신고, 저장한 매물과 검색, 가격 알림.',
      '푸시 알림을 켠 경우, 알림을 보내기 위해 브라우저가 제공하는 주소.',
      '과도한 요청을 막기 위해 잠시 보관하는 IP 주소.',
    ] },
    { heading: '다른 사람에게 보이는 정보', body: [
      '로그인 여부와 관계없이 누구나 매물, 표시 이름, 자기소개, 프로필 사진, 캠퍼스, 가입일, 최근 활동, 평가를 볼 수 있습니다.',
      '메시지는 대화하는 두 사람에게만 보입니다. 사이트 관리자는 신고 및 악용 처리를 위해 저장된 데이터에 접근할 수 있습니다.',
      '사진은 업로드 전에 브라우저에서 크기를 줄이며, 이 과정에서 위치 정보가 제거됩니다.',
    ] },
    { heading: '쿠키', body: [
      '로그인 유지를 위한 쿠키 하나와, 언어 같은 설정을 위한 브라우저 저장소를 사용합니다. 광고 쿠키는 사용하지 않습니다.',
    ] },
    { heading: '처리 업체', body: [
      'Supabase가 데이터베이스, 파일, 로그인 계정을 저장하고 계정 관련 이메일을 발송합니다. Vercel이 사이트를 호스팅합니다. 데이터를 판매하지 않습니다.',
    ] },
    { heading: '계정 삭제', body: [
      '설정에서 계정을 삭제할 수 있습니다. 매물, 업로드한 사진, 저장 항목, 알림이 삭제되고 이름과 이메일이 지워집니다. 메시지와 완료된 거래는 상대방에게 "Deleted user"로 계속 보입니다. 평가와 신고 기록은 보관됩니다. 또한 같은 이메일로 다시 가입하면 평가 기록과 나에 대한 차단이 복원되도록, 이메일의 단방향 식별값을 보관합니다.',
    ] },
    { heading: '문의', body: [`문의 및 요청: ${SUPPORT_EMAIL}`] },
  ],
}

export default function PrivacyPage() {
  return <LegalPage en={en} ko={ko} />
}
