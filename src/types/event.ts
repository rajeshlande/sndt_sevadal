export type EventStatus = 'ongoing' | 'upcoming' | 'past'
export type EventCategory = 'Satsang' | 'Sevadal Training Camp' | 'Samagam' | 'Blood Donation Camp' | 'Swatchata Abhiyan' | 'other'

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
  formatted_date?: string
}

export interface CreateEvent {
  event_name: string
  event_date: string
  location?: string
  remarks?: string
  category?: EventCategory
  created_by?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export interface EventWithMetadata extends Event {
  formatted_date: string
}
