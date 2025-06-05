import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

interface UserProfile {
  id: string
  full_name: string | null
  role: 'admin' | 'sevadal_adhikari' | 'moderator'
  unit_id: string | null
  created_at: string | null
}

interface UserWithRole extends User {
  role?: 'admin' | 'sevadal_adhikari' | 'moderator'
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const profile = ref<UserProfile | null>(null)
  const isInitialized = ref(false)

  const isAuthenticated = computed(() => !!user.value)
  const currentUser = computed(() => user.value)
  const userRole = computed(() => profile.value?.role)
  const isAdmin = computed(() => profile.value?.role === 'admin')
  const isSevadalAdhikari = computed(() => profile.value?.role === 'sevadal_adhikari')
  const isModerator = computed(() => profile.value?.role === 'moderator')

  const isUserProfile = (data: any): data is UserProfile => {
    return data && 
      typeof data.id === 'string' && 
      typeof data.full_name === 'string' && 
      typeof data.role === 'string' &&
      (data.unit_id === null || typeof data.unit_id === 'string') &&
      (data.created_at === null || typeof data.created_at === 'string');
  };

  const initialize = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session) {
        user.value = session.user
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', session.user.id)
          .single()

        if (profileError) throw profileError
        if (profileData && isUserProfile(profileData)) {
          profile.value = profileData
        } else {
          profile.value = null
        }
      }

      supabase.auth.onAuthStateChange(async (_, session) => {
        user.value = session?.user ?? null
        if (session?.user) {
          const { data: profileData, error: profileError } = await supabase
            .from('users')
            .select('*')
            .eq('id', session.user.id)
            .single()

          if (profileError) throw profileError
          if (profileData && isUserProfile(profileData)) {
            profile.value = profileData
          } else {
            profile.value = null
          }
        } else {
          profile.value = null
        }
      })
    } catch (error) {
      console.error('Error initializing auth:', error)
    } finally {
      isInitialized.value = true
    }
  }

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })
    if (error) throw error
    return data
  }

  const signUp = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    })
    if (error) throw error
    return data
  }

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
      user.value = null
      profile.value = null
    } catch (error) {
      console.error('Error signing out:', error)
      throw error
    }
  }

  // Reset password
  const resetPassword = async (email: string) => {
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email)
      if (error) throw error
    } catch (error) {
      console.error('Error resetting password:', error)
      throw error
    }
  }

  // Update password
  const updatePassword = async (newPassword: string) => {
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      })
      if (error) throw error
    } catch (error) {
      console.error('Error updating password:', error)
      throw error
    }
  }

  return {
    user,
    profile,
    isInitialized,
    isAuthenticated,
    currentUser,
    userRole,
    isAdmin,
    isSevadalAdhikari,
    isModerator,
    initialize,
    signIn,
    signUp,
    signOut,
    resetPassword,
    updatePassword
  }
}) 