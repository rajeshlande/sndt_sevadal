<template>
  <v-main>
    <v-container class="fill-height d-flex align-center flex-wrap">
    <v-row class="justify-center align-center">
      <v-col cols="12" sm="8" md="6" lg="4">
        <v-card class="elevation-12 pa-8">
          <!-- Header -->
          <div class="text-center mb-8">
            <v-icon
              icon="mdi-account-plus"
              size="64"
              color="primary"
              class="mb-4"
            ></v-icon>
            <h1 class="text-h4 font-weight-bold mb-2">
              Create Account
            </h1>
            <p class="text-body-1 text-medium-emphasis">
              Join Sevadal and start making a difference
            </p>
          </div>

          <!-- Sign Up Form -->
          <v-form
            ref="form"
            v-model="isFormValid"
            @submit.prevent="handleSignUp"
          >
            <!-- Full Name -->
            <v-text-field
              v-model="formData.fullName"
              label="Full Name"
              :rules="[rules.required, rules.minLength(3)]"
              prepend-inner-icon="mdi-account"
              variant="outlined"
              class="mb-4"
              inputmode="text"
              autocomplete="name"
              enterkeyhint="next"
            ></v-text-field>

            <!-- Email -->
            <v-text-field
              v-model="formData.email"
              label="Email"
              type="email"
              :rules="[rules.required, rules.email]"
              prepend-inner-icon="mdi-email"
              variant="outlined"
              class="mb-4"
              inputmode="email"
              autocomplete="email"
              enterkeyhint="next"
            ></v-text-field>

            <!-- Password -->
            <v-text-field
              v-model="formData.password"
              label="Password"
              :type="showPassword ? 'text' : 'password'"
              :rules="[rules.required, rules.password]"
              prepend-inner-icon="mdi-lock"
              :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
              @click:append-inner="showPassword = !showPassword"
              variant="outlined"
              class="mb-2"
              autocomplete="new-password"
              enterkeyhint="next"
            ></v-text-field>

            <!-- Password Requirements -->
            <v-expand-transition>
              <div v-if="formData.password" class="mb-4">
                <v-list density="compact" class="bg-transparent">
                  <v-list-item
                    v-for="(requirement, index) in passwordRequirements"
                    :key="index"
                    :title="requirement.text"
                    :prepend-icon="requirement.met ? 'mdi-check-circle' : 'mdi-circle-outline'"
                    :color="requirement.met ? 'success' : 'medium-emphasis'"
                    density="compact"
                    class="px-0"
                  ></v-list-item>
                </v-list>
              </div>
            </v-expand-transition>

            <!-- Confirm Password -->
            <v-text-field
              v-model="formData.confirmPassword"
              label="Confirm Password"
              :type="showConfirmPassword ? 'text' : 'password'"
              :rules="[rules.required, rules.confirmPassword]"
              prepend-inner-icon="mdi-lock-check"
              :append-inner-icon="showConfirmPassword ? 'mdi-eye-off' : 'mdi-eye'"
              @click:append-inner="showConfirmPassword = !showConfirmPassword"
              variant="outlined"
              class="mb-6"
              autocomplete="new-password"
              enterkeyhint="done"
            ></v-text-field>

            <!-- Terms and Conditions -->
            <v-checkbox
              v-model="formData.acceptTerms"
              :rules="[rules.required]"
              label="I agree to the Terms of Service and Privacy Policy"
              class="mb-6"
            >
              <template v-slot:append>
                <v-btn
                  variant="text"
                  color="primary"
                  size="small"
                  @click="showTerms = true"
                >
                  View Terms
                </v-btn>
              </template>
            </v-checkbox>

            <!-- Submit Button -->
            <v-btn
              block
              color="primary"
              size="large"
              type="submit"
              :loading="isLoading"
              :disabled="!isFormValid || isLoading"
              class="mb-4"
            >
              Create Account
            </v-btn>

            <!-- Login Link -->
            <div class="text-center">
              <span class="text-body-2 text-medium-emphasis">
                Already have an account?
              </span>
              <v-btn
                variant="text"
                color="primary"
                to="/login"
                class="ml-2"
              >
                Sign In
              </v-btn>
            </div>
          </v-form>
        </v-card>
      </v-col>
    </v-row>

    <!-- Terms Dialog -->
    <v-dialog
      v-model="showTerms"
      :max-width="$vuetify.display.smAndDown ? '100%' : '600'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : ''"
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title class="text-h5">
          Terms of Service and Privacy Policy
        </v-card-title>
        <v-card-text>
          <p class="mb-4">
            By creating an account with Sevadal, you agree to:
          </p>
          <v-list density="compact">
            <v-list-item
              v-for="(term, index) in terms"
              :key="index"
              :title="term"
              prepend-icon="mdi-check"
            ></v-list-item>
          </v-list>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            color="primary"
            variant="text"
            @click="showTerms = false"
          >
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Error Snackbar -->
    <v-snackbar
      v-model="showError"
      color="error"
      timeout="5000"
    >
      {{ errorMessage }}
      <template v-slot:actions>
        <v-btn
          variant="text"
          @click="showError = false"
        >
          Close
        </v-btn>
      </template>
    </v-snackbar>
    </v-container>
  </v-main>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { supabase } from '@/lib/supabase'

const router = useRouter()
const authStore = useAuthStore()
const form = ref<HTMLFormElement | null>(null)
const isFormValid = ref(false)
const isLoading = ref(false)
const showPassword = ref(false)
const showConfirmPassword = ref(false)
const showTerms = ref(false)
const showError = ref(false)
const errorMessage = ref('')

const formData = ref({
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
  acceptTerms: false
})

// Form validation rules
const rules = {
  required: (v: string) => !!v || 'This field is required',
  email: (v: string) => /.+@.+\..+/.test(v) || 'Please enter a valid email address',
  minLength: (length: number) => (v: string) => v.length >= length || `Minimum length is ${length} characters`,
  password: (v: string) => {
    const hasUpperCase = /[A-Z]/.test(v)
    const hasLowerCase = /[a-z]/.test(v)
    const hasNumbers = /\d/.test(v)
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(v)
    const isLongEnough = v.length >= 8

    if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar || !isLongEnough) {
      return 'Password must meet all requirements'
    }
    return true
  },
  confirmPassword: (v: string) => v === formData.value.password || 'Passwords do not match'
}

// Password requirements with validation
const passwordRequirements = computed(() => [
  {
    text: 'At least 8 characters long',
    met: formData.value.password.length >= 8
  },
  {
    text: 'Contains uppercase letter',
    met: /[A-Z]/.test(formData.value.password)
  },
  {
    text: 'Contains lowercase letter',
    met: /[a-z]/.test(formData.value.password)
  },
  {
    text: 'Contains number',
    met: /\d/.test(formData.value.password)
  },
  {
    text: 'Contains special character',
    met: /[!@#$%^&*(),.?":{}|<>]/.test(formData.value.password)
  }
])

// Terms of service
const terms = [
  'Use the platform for legitimate seva activities only',
  'Maintain accurate and up-to-date profile information',
  'Respect other users and maintain professional conduct',
  'Protect your account credentials and report any security concerns',
  'Comply with all applicable laws and regulations',
  'Allow us to send you important updates and notifications'
]

// Handle sign up
const handleSignUp = async () => {
  if (!form.value?.validate()) return

  try {
    isLoading.value = true

    // Sign up with Supabase
    const { data, error } = await supabase.auth.signUp({
      email: formData.value.email,
      password: formData.value.password,
      options: {
        data: {
          full_name: formData.value.fullName
        }
      }
    })

    if (error) throw error

    // Create user profile in the database
    if (data.user) {
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([
          {
            id: data.user.id,
            full_name: formData.value.fullName,
            email: formData.value.email,
            updated_at: new Date().toISOString()
          }
        ])

      if (profileError) throw profileError

      // Initialize user settings
      const { error: settingsError } = await supabase
        .from('user_settings')
        .insert([
          {
            user_id: data.user.id,
            theme: 'light',
            notifications: {
              email: {
                profile_updates: true,
                security_alerts: true,
                system_updates: true,
                newsletter: false
              },
              push: {
                profile_updates: true,
                security_alerts: true,
                system_updates: true,
                new_messages: true
              },
              types: {
                info: true,
                success: true,
                warning: true,
                error: true
              }
            }
          }
        ])

      if (settingsError) throw settingsError

      // Sign in the user
      await authStore.signIn(formData.value.email, formData.value.password)
      
      // Redirect to dashboard
      router.push('/dashboard')
    }
  } catch (error: any) {
    console.error('Sign up error:', error)
    errorMessage.value = error.message || 'An error occurred during sign up'
    showError.value = true
  } finally {
    isLoading.value = false
  }
}
</script>

<style scoped>
.v-card {
  border-radius: 12px;
}

.v-list-item {
  min-height: 32px;
}
</style> 