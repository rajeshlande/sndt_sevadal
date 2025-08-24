import { defineStore } from 'pinia'
import { ref, computed, onMounted, watch } from 'vue'
import { supabase } from '@/lib/supabase'
import type { Event, CreateEvent, EventWithMetadata, EventStatus, EventCategory } from '@/types/event'
import { toISTDateString, getTodayIST, formatDateIST, compareDatesIST, getEventCategory } from '@/utils/dateUtils'

  type DatabaseEvent = {
  event_id: string
  event_name: string
  event_date: string
  location: string | null
  created_by: string | null
  created_at: string | null
  updated_at: string | null
  remarks: string | null
  category: EventCategory | null
    participation_gender: 'male' | 'female' | 'both' | null
}

// Helper function to calculate event status
const calculateEventStatus = (eventDate: string): EventStatus => {
  const today = getTodayIST()
  const eventDateIST = toISTDateString(eventDate)

  if (eventDateIST === today) {
    return 'ongoing'
  } else if (eventDateIST > today) {
    return 'upcoming'
  } else {
    return 'past'
  }
}

  const createEventWithMetadata = (dbEvent: DatabaseEvent): EventWithMetadata => {
  const eventDate = dbEvent.event_date
  // Ensure category is a valid EventCategory or default to 'other'
  const validCategories: EventCategory[] = ['Satsang', 'Nari Satsang', 'Sevadal Training Camp', 'Samagam', 'Blood Donation Camp', 'Swatchata Abhiyan', 'Annual Satsang Program', 'other']
  const category = validCategories.includes(dbEvent.category as EventCategory) 
    ? dbEvent.category as EventCategory 
    : 'other'
    
    return {
    ...dbEvent,
    status: getEventCategory(eventDate),
    category,
      participation_gender: (dbEvent.participation_gender ?? 'both') as 'male' | 'female' | 'both',
    formatted_date: formatDateIST(eventDate)
  }
}

export const useEventsStore = defineStore('events', () => {
  const events = ref<EventWithMetadata[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const search = ref('')
  const statusFilter = ref('All')

  // Watch for changes in search and status filter
  watch([search, statusFilter], () => {
    console.log('Filter changed:', { search: search.value, status: statusFilter.value })
  })

  // Sort and categorize events
  const sortedEvents = computed(() => {
    const today = getTodayIST()
    
    // Remove duplicates using Map
    const uniqueEventsMap = new Map()
    events.value.forEach(event => {
      uniqueEventsMap.set(event.event_id, event)
    })
    const uniqueEvents = Array.from(uniqueEventsMap.values())
    
    // Categorize events
    const ongoing = uniqueEvents.filter(event => toISTDateString(event.event_date) === today)
    const upcoming = uniqueEvents.filter(event => toISTDateString(event.event_date) > today)
    const past = uniqueEvents.filter(event => toISTDateString(event.event_date) < today)

    // Sort each category
    ongoing.sort((a, b) => compareDatesIST(a.event_date, b.event_date))
    upcoming.sort((a, b) => compareDatesIST(a.event_date, b.event_date))
    past.sort((a, b) => compareDatesIST(b.event_date, a.event_date)) // Descending for past events

    // Add category and formatted date to each event
    const addEventMetadata = (event: Event, status: EventStatus): EventWithMetadata => {
      const validCategories: EventCategory[] = ['Satsang', 'Nari Satsang', 'Sevadal Training Camp', 'Samagam', 'Blood Donation Camp', 'Swatchata Abhiyan', 'Annual Satsang Program', 'other']
      const category = validCategories.includes(event.category as EventCategory) 
        ? event.category as EventCategory 
        : 'other'

      return {
        ...event,
        formatted_date: formatDateIST(event.event_date),
        category,
        status
      }
    }

    // Combine all categories with metadata
    return [
      ...ongoing.map(event => addEventMetadata(event, 'ongoing')),
      ...upcoming.map(event => addEventMetadata(event, 'upcoming')),
      ...past.map(event => addEventMetadata(event, 'past'))
    ]
  })

  // Filter events based on search and status
  const filteredEvents = computed(() => {
    const filtered = sortedEvents.value.filter(event => {
      if (!event) return false

      // Check search filter - search in name, location, and status
      const matchesSearch = !search.value || 
        event.event_name?.toLowerCase().includes(search.value.toLowerCase()) ||
        event.location?.toLowerCase().includes(search.value.toLowerCase()) ||
        event.status?.toLowerCase().includes(search.value.toLowerCase())

      // Check status filter
      const matchesStatus = statusFilter.value === 'All' || event.status === statusFilter.value

      return matchesSearch && matchesStatus
    })

    console.log('Filtered events:', filtered)
    return filtered
  })

  // Fetch all events
  const fetchEvents = async () => {
    loading.value = true
    error.value = null
    try {
      const { data, error: fetchError } = await supabase
        .from('events')
        .select('*')
        .order('event_date', { ascending: true })

      if (fetchError) throw fetchError
      
      if (data) {
        events.value = (data as DatabaseEvent[]).map(createEventWithMetadata)
      }
    } catch (err) {
      console.error('Error fetching events:', err)
      error.value = err instanceof Error ? err.message : 'Failed to fetch events'
    } finally {
      loading.value = false
    }
  }

  // Create a new event
  const createEvent = async (eventData: CreateEvent) => {
    try {
      loading.value = true
      const { data, error } = await supabase
        .from('events')
        .insert([
          {
            event_name: eventData.event_name,
            event_date: eventData.event_date,
            location: eventData.location,
            remarks: eventData.remarks,
            category: eventData.category,
            participation_gender: eventData.participation_gender
          }
        ])
        .select()
        .single()

      if (error) throw error
      return data
    } finally {
      loading.value = false
    }
  }

  // Update an existing event
  const updateEvent = async (eventId: string, eventData: Partial<CreateEvent>) => {
    try {
      loading.value = true
      const { data, error } = await supabase
        .from('events')
        .update({
          event_name: eventData.event_name,
          event_date: eventData.event_date,
          location: eventData.location,
          remarks: eventData.remarks,
          category: eventData.category,
          participation_gender: eventData.participation_gender
        })
        .eq('event_id', eventId)
        .select()
        .single()

      if (error) throw error
      return data
    } finally {
      loading.value = false
    }
  }

  // Delete an event
  const deleteEvent = async (eventId: string) => {
    loading.value = true
    error.value = null
    try {
      const { error: deleteError } = await supabase
        .from('events')
        .delete()
        .eq('event_id', eventId)

      if (deleteError) throw deleteError

      events.value = events.value.filter(e => e.event_id !== eventId)
    } catch (err) {
      console.error('Error deleting event:', err)
      error.value = err instanceof Error ? err.message : 'Failed to delete event'
      throw err
    } finally {
      loading.value = false
    }
  }

  // Initialize store
  onMounted(fetchEvents)

  return {
    events,
    loading,
    error,
    search,
    statusFilter,
    sortedEvents,
    filteredEvents,
    fetchEvents,
    createEvent,
    updateEvent,
    deleteEvent
  }
})
