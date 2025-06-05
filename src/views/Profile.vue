<template>
  <v-container>
    <v-row justify="center">
      <v-col cols="12" md="8" lg="6">
        <v-card class="pa-4">
          <v-card-title class="text-center">
            <v-avatar size="120" class="mb-4">
              <v-img
                :src="defaultAvatar"
                alt="Profile Picture"
              ></v-img>
            </v-avatar>
            <h2 class="text-h5 mb-2">{{ userName }}</h2>
            <v-chip
              color="primary"
              variant="outlined"
              class="mb-4"
            >
              {{ userRole }}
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
            </v-form>
          </v-card-text>

          <v-card-actions class="justify-center">
            <v-btn
              color="primary"
              :loading="loading"
              :disabled="!isFormValid || loading"
              @click="saveProfile"
            >
              Save Changes
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { ref, onMounted, computed } from 'vue'
import { useAuthStore } from '../stores/auth'
import { supabase } from '@/lib/supabase'

interface UserData {
  id: string
  full_name: string | null
  role: 'admin' | 'sevadal_adhikari' | 'moderator'
  unit_id: string | null
  created_at: string | null
}

interface DatabaseUser {
  id: string
  full_name: string | null
  role: 'admin' | 'sevadal_adhikari' | 'moderator'
  unit_id: string | null
  created_at: string | null
}

export default defineComponent({
  name: 'Profile',
  setup() {
    const authStore = useAuthStore()
    const loading = ref(false)
    const isFormValid = ref(false)
    const profileForm = ref<{ validate: () => boolean } | null>(null)
    const user = ref<UserData | null>(null)
    const fullName = ref('')

    // Default user icon
    const defaultAvatar = 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y'

    // Get user's email from auth store
    const userEmail = computed(() => authStore.user?.email || '')
    const userName = computed(() => fullName.value || 'User')
    const userRole = computed(() => user.value?.role || 'User')

    const fetchUserProfile = async () => {
      try {
        loading.value = true
        const { data: { user: authUser } } = await supabase.auth.getUser()
        
        if (!authUser) return

        const { data: userData } = await supabase
          .from('users')
          .select('*')
          .eq('id', authUser.id)
          .single()

        if (userData) {
          // Type guard to ensure userData has the required properties
          const isDatabaseUser = (data: unknown): data is DatabaseUser => {
            return (
              typeof data === 'object' &&
              data !== null &&
              'id' in data &&
              'full_name' in data &&
              'role' in data &&
              'unit_id' in data &&
              'created_at' in data
            )
          }

          if (isDatabaseUser(userData)) {
            user.value = {
              id: userData.id,
              full_name: userData.full_name,
              role: userData.role,
              unit_id: userData.unit_id,
              created_at: userData.created_at
            }
            fullName.value = userData.full_name || ''
          }
        }
      } catch (err) {
        console.error('Error fetching user profile:', err)
      } finally {
        loading.value = false
      }
    }

    const saveProfile = async () => {
      if (!user.value) return

      try {
        loading.value = true
        await supabase
          .from('users')
          .update({
            full_name: fullName.value
          })
          .eq('id', user.value.id)
        
        // Update local user data
        if (user.value) {
          user.value.full_name = fullName.value
        }
      } catch (err) {
        console.error('Error updating profile:', err)
      } finally {
        loading.value = false
      }
    }

    onMounted(() => {
      fetchUserProfile()
    })

    return {
      loading,
      isFormValid,
      profileForm,
      user,
      fullName,
      defaultAvatar,
      userEmail,
      userName,
      userRole,
      saveProfile
    }
  }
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