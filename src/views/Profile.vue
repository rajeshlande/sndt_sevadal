<template>
  <v-container>
    <v-row class="justify-center">
      <v-col cols="12" md="8" lg="6">
        <!-- Success Message -->
        <v-alert
          v-model="showSuccess"
          type="success"
          closable
          class="mb-4"
        >
          {{ successMessage }}
        </v-alert>

        <!-- Error Message -->
        <v-alert
          v-model="showError"
          type="error"
          closable
              class="mb-4"
        >
          {{ errorMessage }}
        </v-alert>

        <v-card class="pa-4">
          <v-card-title class="text-center">
            <v-avatar size="96">
              <v-img src="/profile-icon.svg" alt="Profile Icon" />
            </v-avatar>
            <h2 class="text-h5 mb-2">{{ userName }}</h2>
            <v-chip
              color="primary"
              variant="outlined"
              class="mb-4"
            >
              {{ userRole }}
            </v-chip>
            <v-chip
              v-if="user?.units"
              color="secondary"
              variant="outlined"
              class="mb-4 ml-2"
            >
              {{ unitInfo }}
            </v-chip>
          </v-card-title>

          <v-card-text>
            <v-form ref="profileForm" v-model="isFormValid">
                  <v-text-field
                    v-model="fullName"
                    label="Full Name"
                :rules="[v => !!v || 'Full name is required']"
                required
                  ></v-text-field>

                  <v-text-field
                v-model="userEmail"
                    label="Email"
                    disabled
                  ></v-text-field>

              <div class="d-flex justify-end mt-4">
            <v-btn
              color="primary"
                  :loading="loading"
                  :disabled="!isFormValid || loading"
                  @click="saveProfile"
            >
                  Save Profile
            </v-btn>
              </div>
            </v-form>

            <!-- Password Change Section -->
            <v-divider class="my-4"></v-divider>
            <h3 class="text-h6 mb-4">Change Password</h3>
          <v-form ref="passwordForm" v-model="isPasswordFormValid">
            <v-text-field
                v-model="currentPassword"
              label="Current Password"
              type="password"
              :rules="[v => !!v || 'Current password is required']"
              required
            ></v-text-field>

            <v-text-field
                v-model="newPassword"
              label="New Password"
              type="password"
              :rules="[
                v => !!v || 'New password is required',
                  v => v.length >= 6 || 'Password must be at least 6 characters'
              ]"
              required
            ></v-text-field>

            <v-text-field
                v-model="confirmPassword"
              label="Confirm New Password"
              type="password"
              :rules="[
                v => !!v || 'Please confirm your password',
                  v => v === newPassword || 'Passwords do not match'
              ]"
              required
            ></v-text-field>

              <div class="d-flex justify-end mt-4">
          <v-btn
            color="primary"
                  variant="tonal"
                  :loading="loading"
                  :disabled="!isPasswordFormValid || loading"
            @click="changePassword"
          >
                  Change Password
          </v-btn>
              </div>
            </v-form>
          </v-card-text>
      </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { supabase } from '@/lib/supabase'

interface UserData {
  id: string
  full_name: string | null
  role: 'admin' | 'sevadal_adhikari' | 'moderator'
  unit_id: string | null
  created_at: string | null
  units?: {
    id: string
    number: number
    name: string | null
  } | null
}

interface DatabaseUser {
  id: string
  full_name: string | null
  role: 'admin' | 'sevadal_adhikari' | 'moderator'
  unit_id: string | null
  created_at: string | null
  units?: {
    id: string
    number: number
    name: string | null
  } | null
}

// Type guard function to check if data matches DatabaseUser interface
const isDatabaseUser = (data: unknown): data is DatabaseUser => {
  if (!data || typeof data !== 'object') return false;
  
  const user = data as Record<string, unknown>;
  const hasValidUnits = !user.units || (
    typeof user.units === 'object' &&
    user.units !== null &&
    typeof (user.units as any).id === 'string' &&
    typeof (user.units as any).number === 'number' &&
    ((user.units as any).name === null || typeof (user.units as any).name === 'string')
  );

  return (
    typeof user.id === 'string' &&
    (user.full_name === null || typeof user.full_name === 'string') &&
    (user.role === 'admin' || user.role === 'sevadal_adhikari' || user.role === 'moderator') &&
    (user.unit_id === null || typeof user.unit_id === 'string') &&
    (user.created_at === null || typeof user.created_at === 'string') &&
    hasValidUnits
  );
};

const authStore = useAuthStore()
const loading = ref(false)
const isFormValid = ref(false)
const isPasswordFormValid = ref(false)
const profileForm = ref<{ validate: () => boolean } | null>(null)
const passwordForm = ref<{ validate: () => boolean } | null>(null)
const user = ref<UserData | null>(null)
const fullName = ref('')
const currentPassword = ref('')
const newPassword = ref('')
const confirmPassword = ref('')
const showSuccess = ref(false)
const showError = ref(false)
const successMessage = ref('')
const errorMessage = ref('')

// Default user icon
const defaultAvatar = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'

// Get user's email from auth store
const userEmail = computed(() => authStore.user?.email || '')
const userName = computed(() => fullName.value || 'User')
const userRole = computed(() => user.value?.role || 'User')

const unitInfo = computed(() => {
  if (!user.value?.units) return 'No Unit Assigned'
  const unit = user.value.units
  return `Unit ${unit.number}${unit.name ? ` - ${unit.name}` : ''}`
})

const showMessage = (message: string, type: 'success' | 'error') => {
  if (type === 'success') {
    successMessage.value = message
    showSuccess.value = true
    showError.value = false
  } else {
    errorMessage.value = message
    showError.value = true
    showSuccess.value = false
  }
}

const fetchUserProfile = async () => {
  try {
    loading.value = true
    const { data: { user: authUser } } = await supabase.auth.getUser()
    
    if (!authUser) return

    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .single()

    if (userError) throw userError

    // Fetch unit data separately if unit_id exists
    let unitData: { id: string; number: number; name: string | null } | null = null
    if (userData?.unit_id) {
      const { data: unit, error: unitError } = await supabase
        .from('units')
        .select('id, number, name')
        .eq('id', userData.unit_id)
        .single()
      
      if (!unitError && unit) {
        unitData = unit as { id: string; number: number; name: string | null }
      }
    }

    if (userData && isDatabaseUser(userData)) {
      user.value = {
        id: userData.id,
        full_name: userData.full_name,
        role: userData.role,
        unit_id: userData.unit_id,
        created_at: userData.created_at,
        units: unitData
      }
      fullName.value = userData.full_name || ''
    } else {
      console.error('Invalid user data structure:', userData)
      throw new Error('Invalid user data structure')
    }
  } catch (err) {
    console.error('Error fetching user profile:', err)
    showMessage('Error fetching profile data', 'error')
  } finally {
    loading.value = false
  }
}

const saveProfile = async () => {
  if (!user.value) return

  try {
    loading.value = true
    const { error } = await supabase
      .from('users')
      .update({
        full_name: fullName.value
      })
      .eq('id', user.value.id)
    
    if (error) throw error
    
    // Update local user data
    if (user.value) {
      user.value.full_name = fullName.value
    }
    showMessage('Profile updated successfully', 'success')
  } catch (err) {
    console.error('Error updating profile:', err)
    showMessage('Error updating profile', 'error')
  } finally {
    loading.value = false
  }
}

const changePassword = async () => {
  if (!isPasswordFormValid.value) return

  try {
    loading.value = true
    const { error } = await supabase.auth.updateUser({
      password: newPassword.value
    })

    if (error) throw error

    showMessage('Password changed successfully', 'success')
    currentPassword.value = ''
    newPassword.value = ''
    confirmPassword.value = ''
  } catch (err) {
    console.error('Error changing password:', err)
    showMessage('Error changing password', 'error')
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchUserProfile()
})
</script>

<style scoped>
.v-card {
  border-radius: 8px;
}

.v-avatar {
  border: 4px solid rgb(var(--v-theme-primary));
}
</style>