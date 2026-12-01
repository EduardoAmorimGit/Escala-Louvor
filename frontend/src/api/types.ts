export type Role = 'ADMIN' | 'MUSICIAN'
export type ScaleStatus = 'DRAFT' | 'PUBLISHED'
export type AvailabilityStatus = 'AVAILABLE' | 'UNAVAILABLE' | 'PENDING'

export interface AuthUser {
  id: number
  fullName: string
  email: string
  role: Role
}

export interface AuthResponse {
  token: string
  expiresAt: string
  user: AuthUser
}

export interface Instrument {
  id: number
  name: string
  displayOrder: number
  active: boolean
  vocal: boolean
}

export interface InstrumentRef {
  id: number
  name: string
  vocal: boolean
}

export interface Musician {
  id: number
  fullName: string
  email: string
  phone: string | null
  active: boolean
  instruments: InstrumentRef[]
  createdAt: string
}

export interface Service {
  id: number
  date: string
  time: string
  dayOfWeek: string
  dayLabel: string
  description: string
  notes: string | null
  active: boolean
  scaleStatus: ScaleStatus
  publishedAt: string | null
  assignmentCount: number
  songCount: number
}

export interface MonthData {
  year: number
  month: number
  generated: boolean
  availabilityOpen: boolean
  activeCount: number
  inactiveCount: number
  services: Service[]
}

export interface GenerateResult {
  created: number
  skipped: number
  month: MonthData
}

export interface OpenMonth {
  year: number
  month: number
  /** Período de disponibilidade aberto; fechado = mostra só os cultos escalados. */
  open: boolean
}

export interface MyServiceAvailability {
  serviceId: number
  date: string
  time: string
  dayLabel: string
  description: string
  available: boolean | null
  myFunctions: string[]
}

export interface MyMonthAvailability {
  year: number
  month: number
  open: boolean
  responded: boolean
  lastUpdate: string | null
  publishedScales: number
  services: MyServiceAvailability[]
}

export interface MusicianAvailability {
  id: number
  fullName: string
  instruments: InstrumentRef[]
  status: AvailabilityStatus
}

export interface SkillGroup {
  instrumentId: number
  name: string
  musicians: MusicianAvailability[]
}

export interface ServiceAvailability {
  service: Service
  availableBySkill: SkillGroup[]
  musicians: MusicianAvailability[]
  availableCount: number
  unavailableCount: number
  pendingCount: number
}

export interface MonthAvailabilityOverview {
  year: number
  month: number
  generated: boolean
  availabilityOpen: boolean
  activeMusicians: number
  musiciansPending: number
  services: { service: Service; availableCount: number; unavailableCount: number; pendingCount: number }[]
  musicians: { id: number; fullName: string; availableCount: number; unavailableCount: number; pendingCount: number }[]
}

export interface Assignment {
  id: number
  userId: number
  fullName: string
  instrumentId: number
  functionName: string
  vocal: boolean
  userActive: boolean
  participation: Participation
  availability: AvailabilityStatus
}

export interface ScaleData {
  service: Service
  assignments: Assignment[]
  candidates: MusicianAvailability[]
}

export interface Song {
  id: number
  title: string
  artist: string | null
  originalKey: string | null
  link: string | null
  notes: string | null
  singerKeys: { userId: number; fullName: string; key: string }[]
}

export interface PersonRef {
  id: number
  fullName: string
}

export interface RepertoireItem {
  id: number
  position: number
  songId: number
  title: string
  artist: string | null
  originalKey: string | null
  key: string | null
  link: string | null
  notes: string | null
  vocalists: VocalistRef[]
}

export interface VocalistRef {
  id: number
  fullName: string
  key: string | null
}

export interface SingerKey {
  songId: number
  userId: number
  key: string
}

/** CONFIRMED: marcou disponibilidade ou confirmou; PENDING: precisa confirmar; DECLINED: recusou. */
export type Participation = 'CONFIRMED' | 'PENDING' | 'DECLINED'

export interface TeamMember {
  userId: number
  fullName: string
  functions: { name: string; vocal: boolean }[]
  participation: Participation
}

export interface ServiceDetail {
  service: Service
  team: TeamMember[]
  repertoire: RepertoireItem[]
  myFunctions: string[]
  myParticipation: Participation | null
}

export interface MyScaleEntry {
  service: Service
  myFunctions: string[]
  teamSize: number
  songCount: number
  participation: Participation
}

export interface OpenMonthStatus {
  year: number
  month: number
  pendingMusicians: number
  responded: boolean
}

export interface AdminDashboard {
  upcomingServices: Service[]
  musiciansTotal: number
  musiciansActive: number
  pendingResponses: number
  unpublishedScales: number
  openMonths: OpenMonthStatus[]
}

export interface MusicianDashboard {
  nextScale: MyScaleEntry | null
  publishedScales: MyScaleEntry[]
  pendingConfirmations: MyScaleEntry[]
  openMonths: OpenMonthStatus[]
  notices: { level: 'info' | 'warning'; message: string }[]
}
