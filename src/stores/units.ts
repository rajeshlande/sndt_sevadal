import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'

export interface Unit {
  id: string
  number: number
  name: string | null
  kshetra_id: string | null
  created_at: string | null
}

export const useUnitsStore = defineStore('units', () => {
  const units = ref<Unit[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Fetch all units
  const fetchUnits = async () => {
    try {
      loading.value = true
      error.value = null

      const { data, error: fetchError } = await supabase
        .from('units')
        .select('*')
        .order('number', { ascending: true })

      if (fetchError) throw fetchError

      units.value = (data as unknown as Unit[]) || []
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'An error occurred'
      console.error('Error fetching units:', err)
    } finally {
      loading.value = false
    }
  }

  // Get unit by ID
  const getUnitById = (id: string) => {
    return units.value.find(unit => unit.id === id)
  }

  // Get formatted unit name
  const getUnitName = (id: string) => {
    const unit = getUnitById(id)
    if (!unit) return 'Unknown Unit'
    return unit.name ? `Unit ${unit.number} - ${unit.name}` : `Unit ${unit.number}`
  }

  return {
    units,
    loading,
    error,
    fetchUnits,
    getUnitById,
    getUnitName
  }
}) 