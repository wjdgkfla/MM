export const CATEGORIES = [
  'textbooks',
  'sublease',
  'electronics',
  'furniture',
  'clothing',
  'supplies',
  'free',
  'other',
] as const

export const CONDITIONS = ['new', 'like-new', 'good', 'fair'] as const

export const CAMPUS_LOCATIONS = ['fairfax', 'arlington', 'sci-tech'] as const

export const PICKUP_ZONES = [
  // Fairfax
  'jc-lobby',
  'fenwick-entrance',
  'sub1-desk',
  'hub-lobby',
  'engineering-atrium',
  'innovation-hall-lobby',
  'horizon-hall',
  'exploratory-hall',
  'aquatic-center',
  'shenandoah-deck',
  'mason-pond-deck',
  'potomac-courtyard',
  // Arlington (Mason Square)
  'van-metre-hall',
  'hazel-hall-lobby',
  'vernon-smith-hall',
  'fuse',
  // Sci-Tech (Manassas)
  'colgan-hall',
  'johnson-hall',
  'discovery-hall',
  'beacon-hall',
  'life-sciences-building',
  'freedom-center',
  'hylton-center',
  // Off campus, and a place the seller types into the pickup notes
  'off-campus-fairfax',
  'off-campus-arlington',
  'off-campus-main-university',
  'off-campus-flats-university',
  'custom',
  // No longer offered, kept so old listings and meetups still read correctly
  'founders-hall-lobby',
  'sci-tech-kiosk',
] as const

export const CAMPUS_ZONE_MAP: Record<(typeof CAMPUS_LOCATIONS)[number], (typeof PICKUP_ZONES)[number][]> = {
  fairfax: ['jc-lobby', 'fenwick-entrance', 'sub1-desk', 'hub-lobby', 'engineering-atrium', 'innovation-hall-lobby', 'horizon-hall', 'exploratory-hall', 'aquatic-center', 'shenandoah-deck', 'mason-pond-deck', 'potomac-courtyard', 'off-campus-main-university', 'off-campus-flats-university', 'off-campus-fairfax', 'custom'],
  arlington: ['van-metre-hall', 'hazel-hall-lobby', 'vernon-smith-hall', 'fuse', 'off-campus-arlington', 'custom'],
  'sci-tech': ['colgan-hall', 'johnson-hall', 'discovery-hall', 'beacon-hall', 'life-sciences-building', 'freedom-center', 'hylton-center', 'off-campus-fairfax', 'custom'],
}

export const LISTING_STATUSES = ['available', 'reserved', 'sold'] as const
export const LISTING_KINDS = ['sell', 'wanted'] as const
export const LISTING_MODERATION_STATES = ['visible', 'flagged', 'hidden'] as const
export const REPORT_REASONS = [
  'spam',
  'scam-concern',
  'prohibited-item',
  'misleading-description',
  'harassment',
  'duplicate-listing',
] as const
export const REPORT_STATUSES = ['open', 'reviewed', 'resolved'] as const

export type Category = (typeof CATEGORIES)[number]
export type Condition = (typeof CONDITIONS)[number]
export type CampusLocation = (typeof CAMPUS_LOCATIONS)[number]
export type PickupZone = (typeof PICKUP_ZONES)[number]
export type ListingStatus = (typeof LISTING_STATUSES)[number]
export type ListingKind = (typeof LISTING_KINDS)[number]
export type ListingModerationState = (typeof LISTING_MODERATION_STATES)[number]
export type ReportReason = (typeof REPORT_REASONS)[number]
export type ReportStatus = (typeof REPORT_STATUSES)[number]
export type UserRole = 'student' | 'admin'
export type UserAccountState = 'active' | 'suspended'
export type TrustBadge = 'verified-gmu' | 'new-seller' | 'trusted-seller' | 'verification-pending'
export type CampusVerificationState = 'verified' | 'pending'

export interface SellerProfileSnapshot {
  displayName: string
  bio?: string
  profileImageUrl?: string
  trustBadge: TrustBadge
  reputationScore: number
  isGmuVerified: boolean
  isStudentSeller: boolean
  homeCampus: CampusLocation
  lastActiveAt: string
  campusVerification: CampusVerificationState
}

export interface Listing {
  /** Only the admin moderation view receives removed listings. */
  deletedAt?: string
  id: string
  title: string
  description: string
  price: number
  category: Category
  condition: Condition
  status: ListingStatus
  listingKind: ListingKind
  moderationState: ListingModerationState
  imageUrls: string[]
  coverImageUrl?: string
  sellerId: string
  sellerProfile: SellerProfileSnapshot
  campusLocation: CampusLocation
  pickupZone: PickupZone
  pickupNotes: string
  courseCode?: string
  professorName?: string
  edition?: string
  bundleNotes?: string
  tags: string[]
  favoriteCount: number
  viewCount?: number
  isStale?: boolean
  isExpired?: boolean
  expiresAt?: string
  lastRefreshedAt?: string
  isFavorited?: boolean
  createdAt: string
  updatedAt: string
}

export interface User {
  id: string
  role: UserRole
  accountState: UserAccountState
  displayName: string
  gmuEmail: string
  gmuEmailVerified: boolean
  profileImageUrl?: string
  bio?: string
  marketingEmailOptIn?: boolean
  isStudentSeller: boolean
  homeCampus: CampusLocation
  campusVerification: CampusVerificationState
  lastActiveAt: string
  joinedAt: string
  trustBadge: TrustBadge
  reputationScore: number
  listingCount: number
  sessionVersion: number
}

/** The only user fields anyone, signed in or not, may see about a seller. */
export type PublicSeller = Pick<
  User,
  'displayName' | 'gmuEmailVerified' | 'homeCampus' | 'joinedAt' | 'lastActiveAt' | 'trustBadge' | 'isStudentSeller'
>

export type MessageType = 'text' | 'offer' | 'meetup'
export type OfferStatus = 'pending' | 'accepted' | 'declined' | 'withdrawn' | 'superseded'
export const MEETUP_STATUSES = ['proposed', 'confirmed', 'rescheduled', 'cancelled', 'completed'] as const
export type MeetupStatus = (typeof MEETUP_STATUSES)[number]
export const PRESENCE_STATUSES = ['on_the_way', 'arrived'] as const
export type PresenceStatus = (typeof PRESENCE_STATUSES)[number]

export interface Message {
  id: string
  listingId: string
  fromUserId: string
  toUserId: string
  body: string
  type?: MessageType
  offerAmount?: number
  offerStatus?: OfferStatus
  parentOfferMessageId?: string
  expiresAt?: string
  meetupStatus?: MeetupStatus
  meetupZone?: PickupZone
  meetupTime?: string
  presenceStatus?: PresenceStatus
  createdAt: string
}

export type NotificationType =
  | 'new-message'
  | 'offer-update'
  | 'meetup-update'
  | 'price-drop'
  | 'saved-search-match'
  | 'wanted-match'
  | 'listing-expiry'
  | 'moderation'
  | 'account'

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  body: string
  link?: string
  meta?: Record<string, unknown>
  isRead: boolean
  createdAt: string
}

export interface SavedSearch {
  id: string
  userId: string
  label: string
  query: string
  filters: Record<string, unknown>
  createdAt: string
  lastNotifiedAt?: string
}

export interface PriceWatch {
  userId: string
  listingId: string
  lastSeenPrice: number
  createdAt: string
}

export const RATING_TAGS = [
  'fast-response',
  'item-as-described',
  'safe-meetup',
  'good-communication',
  'easy-transaction',
] as const
export type RatingTag = (typeof RATING_TAGS)[number]
export type RatingScore = 1 | -1

export interface Rating {
  id: string
  sellerId: string
  buyerId: string
  listingId: string
  transactionId: string
  reviewerId: string
  revieweeId: string
  score: RatingScore
  tags: RatingTag[]
  createdAt: string
}

export const RATING_TAG_LABELS: Record<RatingTag, string> = {
  'fast-response': 'Fast response',
  'item-as-described': 'Item as described',
  'safe-meetup': 'Safe meetup',
  'good-communication': 'Good communication',
  'easy-transaction': 'Easy transaction',
}

export interface SessionUser {
  id: string
  name: string
  email: string
}

export interface Report {
  id: string
  listingId: string
  sellerId: string
  reportedByUserId: string
  reason: ReportReason
  notes?: string
  includeSeller: boolean
  status: ReportStatus
  createdAt: string
}

export type AdminActivityAction =
  | 'listing-flagged'
  | 'listing-hidden'
  | 'listing-unhidden'
  | 'listing-removed'
  | 'listing-status-changed'
  | 'user-role-promoted'
  | 'user-role-demoted'
  | 'user-suspended'
  | 'user-activated'
  | 'report-reviewed'
  | 'report-resolved'
  | 'report-reopened'

export interface AdminActivityLog {
  id: string
  actorUserId: string
  actorDisplayName: string
  action: AdminActivityAction
  targetType: 'listing' | 'user' | 'report'
  targetId: string
  notes?: string
  createdAt: string
}

export const CATEGORY_LABELS: Record<Category, string> = {
  textbooks: 'Textbooks',
  sublease: 'Subleases',
  electronics: 'Electronics',
  furniture: 'Furniture',
  clothing: 'Clothing',
  supplies: 'School Supplies',
  free: 'Free Stuff',
  other: 'Other',
}

/** Sublease prices are monthly rent; everything else is a one-off price. */
export function formatPrice(price: number | string, category: Category): string {
  if (Number(price) === 0) return 'Free'
  return `$${price}${category === 'sublease' ? '/mo' : ''}`
}

export const CONDITION_LABELS: Record<Condition, string> = {
  new: 'Brand New',
  'like-new': 'Like New',
  good: 'Good',
  fair: 'Fair',
}

export const LOCATION_LABELS: Record<CampusLocation, string> = {
  fairfax: 'Fairfax Campus',
  arlington: 'Arlington Campus',
  'sci-tech': 'Sci-Tech Campus',
}

export const PICKUP_ZONE_LABELS: Record<PickupZone, string> = {
  'jc-lobby': 'Johnson Center Lobby',
  'fenwick-entrance': 'Fenwick Library Entrance',
  'sub1-desk': 'SUB I Front Desk',
  'hub-lobby': 'The Hub Lobby',
  'engineering-atrium': 'Engineering Atrium',
  'innovation-hall-lobby': 'Innovation Hall Lobby',
  'horizon-hall': 'Horizon Hall',
  'exploratory-hall': 'Exploratory Hall',
  'aquatic-center': 'Aquatic and Fitness Center',
  'shenandoah-deck': 'Shenandoah Parking Deck',
  'mason-pond-deck': 'Mason Pond Parking Deck',
  'potomac-courtyard': 'Potomac Heights Courtyard',
  'van-metre-hall': 'Van Metre Hall',
  'hazel-hall-lobby': 'Hazel Hall Lobby',
  'vernon-smith-hall': 'Vernon Smith Hall',
  fuse: 'Fuse at Mason Square',
  'colgan-hall': 'Colgan Hall',
  'johnson-hall': 'Katherine G. Johnson Hall',
  'discovery-hall': 'Discovery Hall',
  'beacon-hall': 'Beacon Hall',
  'life-sciences-building': 'Life Sciences and Engineering Building',
  'freedom-center': 'Freedom Aquatic and Fitness Center',
  'hylton-center': 'Hylton Performing Arts Center',
  'off-campus-fairfax': 'Off-campus near Fairfax',
  'off-campus-arlington': 'Off-campus near Arlington',
  'off-campus-main-university': 'Main on University',
  'off-campus-flats-university': 'The Flats on University',
  custom: 'Other place',
  'founders-hall-lobby': 'Founders Hall Lobby',
  'sci-tech-kiosk': 'Sci-Tech Student Kiosk',
}

/** What to show for a listing's spot: the seller's own words for a custom place. */
export function placeLabel(zone: PickupZone, notes?: string): string {
  return zone === 'custom' && notes ? notes : PICKUP_ZONE_LABELS[zone]
}

/** Keeps the zone if the campus has it, else that campus's first one. */
export function zoneFor(campus: CampusLocation, zone: PickupZone): PickupZone {
  return CAMPUS_ZONE_MAP[campus].includes(zone) ? zone : CAMPUS_ZONE_MAP[campus][0]
}

export const STATUS_LABELS: Record<ListingStatus, string> = {
  available: 'Available',
  reserved: 'Reserved',
  sold: 'Sold',
}

export const TRUST_BADGE_LABELS: Record<TrustBadge, string> = {
  'verified-gmu': 'Verified GMU',
  'new-seller': 'New Seller',
  'trusted-seller': 'Trusted Seller',
  'verification-pending': 'Verification Pending',
}

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: 'Spam',
  'scam-concern': 'Scam concern',
  'prohibited-item': 'Prohibited item',
  'misleading-description': 'Misleading description',
  harassment: 'Harassment',
  'duplicate-listing': 'Duplicate listing',
}

export const TRANSACTION_STATUSES = [
  'initiated',
  'reserved',
  'meetup_scheduled',
  'completed',
  'cancelled',
  'disputed',
] as const
export type TransactionStatus = (typeof TRANSACTION_STATUSES)[number]

export interface Transaction {
  id: string
  listingId: string
  sellerId: string
  buyerId: string
  acceptedOfferMessageId?: string
  askingPrice: number
  agreedPrice?: number
  status: TransactionStatus
  meetupZone?: PickupZone
  meetupTime?: string
  meetupProposedBy?: string
  sellerConfirmedAt?: string
  buyerConfirmedAt?: string
  completedAt?: string
  cancelledAt?: string
  cancellationReason?: string
  /** Set by the transaction API for the signed-in viewer. */
  canReview?: boolean
  createdAt: string
  updatedAt: string
}
