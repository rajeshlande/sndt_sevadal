import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

interface UserProfile {
  id: string
  full_name?: string | null
  role: 'admin' | 'sevadal_adhikari' | 'moderator'
  unit_id?: string | null
  created_at?: string | null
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
    return !!data &&
      typeof data.id === 'string' &&
      typeof data.role === 'string'
  }

  const fetchProfile = async (sessionUser: User | null) => {
    if (!sessionUser) {
      profile.value = null
      return
    }

    try {
      const { data: profileData, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', sessionUser.id)
        .maybeSingle()

      if (profileError) {
        console.warn('Could not load user profile from users table:', profileError.message)
      }

      if (profileData && isUserProfile(profileData)) {
        const enriched: UserProfile = { ...profileData }
        if (!enriched.full_name && sessionUser.user_metadata?.full_name) {
          enriched.full_name = sessionUser.user_metadata.full_name
        }
        profile.value = enriched
      } else {
        // SECURITY (skills audit SB-B): never derive roles from user_metadata
        // (user-editable) and never default to admin. No users row means an
        // unprovisioned account — member-level UI only (DB RLS agrees: all
        // role helpers return false without a users row).
        profile.value = null
      }
    } catch (err) {
      console.warn('Error loading user profile:', err)
      profile.value = null
    }
  }

  const initialize = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        user.value = session.user
        await fetchProfile(session.user)
      } else {
        user.value = null
        profile.value = null
      }

      supabase.auth.onAuthStateChange(async (_, session) => {
        try {
          user.value = session?.user ?? null
          if (session?.user) {
            await fetchProfile(session.user)
          } else {
            profile.value = null
          }
        } catch (err) {
          console.error('Error handling auth state change:', err)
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