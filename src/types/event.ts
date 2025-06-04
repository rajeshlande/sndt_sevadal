export type EventStatus = 'ongoing' | 'upcoming' | 'past'
export type EventCategory = 'meeting' | 'celebration' | 'workshop' | 'other'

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
}

export interface EventWithMetadata extends Event {
  formatted_date: string
}
