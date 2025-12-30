import { defineStore } from 'pinia'
import { ref, computed, onMounted, watch } from 'vue'
import { supabase } from '@/lib/supabase'
import type { Event, CreateEvent, EventWithMetadata, EventStatus, EventCategory } from '@/types/event'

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


export const useEventsStore = defineStore('events', () => {
  const events = ref<EventWithMetadata[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const search = ref('')
  const statusFilter = ref('All')

  // Watch for changes in search and status filter to refetch data
  watch([search, statusFilter], () => {
    console.log('Filter changed:', { search: search.value, status: statusFilter.value })
    fetchEvents() // Refetch with new filters
  })

  // Sort events: upcoming first, then ongoing, then past - all in descending date order
  const sortedEvents = computed(() => {
    return [...events.value].sort((a, b) => {
      // First sort by status: upcoming > ongoing > past
      const statusOrder = { 'upcoming': 1, 'ongoing': 2, 'past': 3 };
      const statusComparison = statusOrder[a.status] - statusOrder[b.status];
      
      // If same status, sort by date (newest first)
      if (statusComparison === 0) {
        return new Date(b.event_date).getTime() - new Date(a.event_date).getTime();
      }
      
      return statusComparison;
    });
  });
  
  const filteredEvents = computed(() => sortedEvents.value)

  // Fetch all events using RPC function
  const fetchEvents = async () => {
    loading.value = true
    error.value = null
    try {
      const { data, error: fetchError } = await supabase.rpc('list_events_enriched', {
        p_search: search.value || null,
        p_status: statusFilter.value === 'All' ? null : statusFilter.value,
        p_sort_order: 'desc' // Changed to 'desc' to get latest events first
      })

      if (fetchError) throw fetchError
      
      if (data) {
        // Map RPC response to EventWithMetadata format
        events.value = (data as any[]).map((record: any) => ({
          event_id: record.event_id,
          event_name: record.event_name,
          event_date: record.event_date,
          location: record.location,
          created_by: record.created_by,
          created_at: record.created_at,
          updated_at: record.updated_at,
          remarks: record.remarks,
          category: record.category as EventCategory,
          participation_gender: record.participation_gender as 'male' | 'female' | 'both',
          status: record.status as EventStatus,
          formatted_date: record.formatted_date
        }))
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
