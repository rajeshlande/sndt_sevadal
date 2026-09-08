/**
 * @docs Event categories include Morning Satsang
 * Morning Satsang is a first-class EventCategory (v0.6.1). Those events are excluded from
 * general Attendance, Event Attendance Report, Member Attendance Report, and Dashboard Recent Events.
 * @date 2026-04-12
 * @tags events, morning-satsang, categories
 */
export type EventStatus = 'ongoing' | 'upcoming' | 'past'
export type EventCategory = 'Satsang' | 'Morning Satsang' | 'Nari Satsang' | 'Sevadal Training Camp' | 'Samagam' | 'Blood Donation Camp' | 'Swatchata Abhiyan' | 'Annual Satsang Program' | 'other'
export type ParticipationGender = 'male' | 'female' | 'both'

export interface Event {
  event_id: string
  event_name: string
  event_date: string
  location: string | null
  created_by: string | null
  created_at: string | null
  updated_at: string | null
  remarks: string | null
  status: EventStatus
  category: EventCategory
  participation_gender: ParticipationGender
  formatted_date?: string
}

export interface CreateEvent {
  event_name: string
  event_date: string
  location?: string
  remarks?: string
  category?: EventCategory
  participation_gender?: ParticipationGender
  created_by?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export interface EventWithMetadata extends Event {
  formatted_date: string
}
