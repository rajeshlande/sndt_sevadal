<template>
  <v-container fluid class="pa-4">
    <!-- Header Section -->
    <div class="d-flex align-center mb-6">
      <div>
        <h1 class="text-h4 mb-2">Profile</h1>
        <v-breadcrumbs :items="['Home', 'Profile']" class="pa-0"></v-breadcrumbs>
      </div>
      <v-spacer></v-spacer>
      <v-btn
        color="primary"
        prepend-icon="mdi-content-save"
        @click="saveProfile"
        :loading="loading"
      >
        Save Changes
      </v-btn>
    </div>

    <!-- Profile Content -->
    <v-row>
      <!-- Left Column -->
      <v-col cols="12" md="4">
        <!-- Profile Card -->
        <v-card elevation="2" class="mb-4">
          <v-card-text class="text-center">
            <v-avatar
              size="120"
              class="mb-4"
              color="primary"
            >
              <v-img
                :src="profileData.avatar || 'https://randomuser.me/api/portraits/men/85.jpg'"
                alt="Profile Picture"
              ></v-img>
            </v-avatar>
            <h2 class="text-h5 mb-2">{{ profileData.full_name }}</h2>
            <v-chip
              color="primary"
              variant="outlined"
              class="mb-4"
            >
              {{ profileData.role }}
            </v-chip>
            <v-file-input
              v-model="profileData.newAvatar"
              label="Change Profile Picture"
              accept="image/*"
              prepend-icon="mdi-camera"
              :rules="[v => !v || v.size < 2000000 || 'Image size should be less than 2 MB']"
              class="mt-4"
            ></v-file-input>
          </v-card-text>
        </v-card>

        <!-- Unit Information -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-office-building" class="me-2"></v-icon>
            Unit Information
          </v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-map-marker" color="primary"></v-icon>
                </template>
                <v-list-item-title>Unit Number</v-list-item-title>
                <template v-slot:append>
                  <span class="text-h6">{{ unitData?.number || 'N/A' }}</span>
                </template>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-domain" color="success"></v-icon>
                </template>
                <v-list-item-title>Unit Name</v-list-item-title>
                <template v-slot:append>
                  <span class="text-h6">{{ unitData?.name || 'N/A' }}</span>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <!-- Account Information -->
        <v-card elevation="2">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-account-cog" class="me-2"></v-icon>
            Account Information
          </v-card-title>
          <v-card-text>
            <v-list>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-calendar" color="info"></v-icon>
                </template>
                <v-list-item-title>Member Since</v-list-item-title>
                <template v-slot:append>
                  <span class="text-h6">{{ formatDate(profileData.created_at) }}</span>
                </template>
              </v-list-item>
              <v-list-item>
                <template v-slot:prepend>
                  <v-icon icon="mdi-shield-check" color="warning"></v-icon>
                </template>
                <v-list-item-title>Account Status</v-list-item-title>
                <template v-slot:append>
                  <v-chip color="success" size="small">Active</v-chip>
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- Right Column -->
      <v-col cols="12" md="8">
        <!-- Personal Information -->
        <v-card elevation="2" class="mb-4">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-account" class="me-2"></v-icon>
            Personal Information
          </v-card-title>
          <v-card-text>
            <v-form ref="profileForm" v-model="isFormValid">
              <v-row>
                <v-col cols="12">
                  <v-text-field
                    v-model="profileData.full_name"
                    label="Full Name"
                    :rules="[v => !!v || 'Full name is required']"
                    required
                  ></v-text-field>
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="profileData.email"
                    label="Email"
                    type="email"
                    :rules="[
                      v => !!v || 'Email is required',
                      v => /.+@.+\..+/.test(v) || 'Email must be valid'
                    ]"
                    required
                    disabled
                  ></v-text-field>
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="profileData.phone"
                    label="Phone Number"
                    :rules="[
                      v => !!v || 'Phone number is required',
                      v => /^[0-9]{10}$/.test(v) || 'Phone number must be 10 digits'
                    ]"
                    required
                  ></v-text-field>
                </v-col>
              </v-row>
            </v-form>
          </v-card-text>
        </v-card>

        <!-- Security -->
        <v-card elevation="2">
          <v-card-title class="text-h6">
            <v-icon icon="mdi-shield-lock" class="me-2"></v-icon>
            Security
          </v-card-title>
          <v-card-text>
            <v-btn
              color="primary"
              variant="outlined"
              prepend-icon="mdi-lock-reset"
              @click="showChangePasswordDialog = true"
            >
              Change Password
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Change Password Dialog -->
    <v-dialog v-model="showChangePasswordDialog" max-width="500px">
      <v-card>
        <v-card-title class="text-h5">Change Password</v-card-title>
        <v-card-text>
          <v-form ref="passwordForm" v-model="isPasswordFormValid">
            <v-text-field
              v-model="passwordData.currentPassword"
              label="Current Password"
              type="password"
              :rules="[v => !!v || 'Current password is required']"
              required
            ></v-text-field>
            <v-text-field
              v-model="passwordData.newPassword"
              label="New Password"
              type="password"
              :rules="[
                v => !!v || 'New password is required',
                v => v.length >= 8 || 'Password must be at least 8 characters'
              ]"
              required
            ></v-text-field>
            <v-text-field
              v-model="passwordData.confirmPassword"
              label="Confirm New Password"
              type="password"
              :rules="[
                v => !!v || 'Please confirm your password',
                v => v === passwordData.newPassword || 'Passwords do not match'
              ]"
              required
            ></v-text-field>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            color="grey-darken-1"
            variant="text"
            @click="showChangePasswordDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            :disabled="!isPasswordFormValid"
            :loading="changingPassword"
            @click="changePassword"
          >
            Update Password
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="3000"
    >
      {{ snackbar.text }}
      <template v-slot:actions>
        <v-btn
          variant="text"
          @click="snackbar.show = false"
        >
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </v-container>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { supabase } from '@/lib/supabase'

interface UnitData {
  id: string
  number: number
  name: string
  kshetra_id: string
  created_at: string
}

interface ProfileData {
  full_name: string
  email: string
  phone: string
  role: string
  avatar: string | null
  newAvatar: File | null
  created_at: string | null
}

const authStore = useAuthStore()
const loading = ref(false)
const changingPassword = ref(false)
const isFormValid = ref(false)
const isPasswordFormValid = ref(false)
const showChangePasswordDialog = ref(false)
const profileForm = ref<{ validate: () => boolean } | null>(null)
const passwordForm = ref<{ validate: () => boolean } | null>(null)
const unitData = ref<UnitData | null>(null)

const profileData = ref<ProfileData>({
  full_name: '',
  email: '',
  phone: '',
  role: '',
  avatar: null,
  newAvatar: null,
  created_at: null
})

const passwordData = ref({
  currentPassword: '',
  newPassword: '',
  confirmPassword: ''
})

const snackbar = ref({
  show: false,
  text: '',
  color: 'success'
})

const formatDate = (date: string | null) => {
  if (!date) return 'N/A'
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

const fetchProfile = async () => {
  try {
    loading.value = true
    const user = authStore.user
    if (!user) {
      console.error('No user found in auth store')
      return
    }

    // Fetch user data from users table
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('*, units(*)')
      .eq('id', user.id)
      .single()

    if (userError) throw userError

    if (userData) {
      profileData.value = {
        full_name: typeof userData.full_name === 'string' ? userData.full_name : '',
        email: user.email || '',
        phone: typeof userData.phone === 'string' ? userData.phone : '',
        role: typeof userData.role === 'string' ? userData.role : '',
        avatar: null,
        newAvatar: null,
        created_at: typeof userData.created_at === 'string' ? userData.created_at : null
      }

      if (userData.units && typeof userData.units === 'object' && 'id' in userData.units) {
        unitData.value = userData.units as UnitData;
      } else {
        unitData.value = null;
      }
    }
  } catch (error) {
    console.error('Error fetching profile:', error)
    showSnackbar('Failed to load profile data', 'error')
  } finally {
    loading.value = false
  }
}

const saveProfile = async () => {
  if (!profileForm.value?.validate()) return

  try {
    loading.value = true
    const user = authStore.user
    if (!user) {
      showSnackbar('User not authenticated', 'error')
      return
    }

    // Validate the data before sending
    if (!profileData.value.full_name?.trim()) {
      showSnackbar('Full name is required', 'error')
      return
    }

    // Log the request details
    console.log('User Update Request:', {
      userId: user.id,
      payload: {
        full_name: profileData.value.full_name,
        phone: profileData.value.phone
      }
    })

    // Update user data in users table
    const { data: updatedUser, error: updateError } = await supabase
      .from('users')
      .update({
        full_name: profileData.value.full_name
      })
      .eq('id', user.id)
      .select()
      .single()

    if (updateError) {
      console.error('Error updating user:', {
        error: updateError,
        code: updateError.code,
        message: updateError.message,
        details: updateError.details,
        hint: updateError.hint
      })
      throw new Error(updateError.message || 'Failed to update profile')
    }

    // Log successful update
    console.log('User updated successfully:', updatedUser)

    // Update local state
    profileData.value = {
      ...profileData.value,
      full_name: updatedUser.full_name
    }

    showSnackbar('Profile updated successfully', 'success')
  } catch (error: any) {
    console.error('Profile update error:', {
      error,
      message: error.message,
      code: error.code,
      details: error.details,
      hint: error.hint,
      stack: error.stack
    })

    // Show user-friendly error message
    const errorMessage = error.message || 'An unexpected error occurred'
    showSnackbar(errorMessage, 'error')
  } finally {
    loading.value = false
  }
}

const changePassword = async () => {
  if (!passwordForm.value?.validate()) return

  try {
    changingPassword.value = true
    const { error } = await supabase.auth.updateUser({
      password: passwordData.value.newPassword
    })

    if (error) throw error

    showChangePasswordDialog.value = false
    passwordData.value = {
      currentPassword: '',
      newPassword: '',
      confirmPassword: ''
    }
    showSnackbar('Password updated successfully', 'success')
  } catch (error) {
    console.error('Error changing password:', error)
    showSnackbar('Failed to update password', 'error')
  } finally {
    changingPassword.value = false
  }
}

const showSnackbar = (text: string, color: 'success' | 'error') => {
  snackbar.value = {
    show: true,
    text,
    color
  }
}

onMounted(() => {
  fetchProfile()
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