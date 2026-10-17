<template>
  <v-main>
    <v-container class="fill-height d-flex align-center flex-wrap login-container">
    <v-row class="justify-center align-center">
      <v-col cols="12" sm="10" md="6" lg="4" class="login-col">
        <v-card class="elevation-12 login-card">
          <v-card-title class="text-center pt-4 pt-sm-6">
            <v-icon
              icon="mdi-account-circle"
              size="48"
              color="primary"
              class="mb-3 mb-sm-4"
            ></v-icon>
            <div class="text-h5 text-h4-sm font-weight-bold">Welcome Back</div>
            <div class="text-subtitle-1 text-medium-emphasis">
              Sign in to continue to Sevadal
            </div>
          </v-card-title>

          <v-card-text>
            <v-form
              ref="form"
              v-model="isFormValid"
              @submit.prevent="handleSubmit"
            >
              <v-text-field
                v-model="email"
                label="Email"
                type="email"
                :rules="emailRules"
                required
                autocomplete="email"
                prepend-inner-icon="mdi-email"
                variant="outlined"
                class="mb-4"
                inputmode="email"
                enterkeyhint="next"
              ></v-text-field>

              <v-text-field
                v-model="password"
                label="Password"
                :type="showPassword ? 'text' : 'password'"
                :rules="passwordRules"
                required
                autocomplete="current-password"
                prepend-inner-icon="mdi-lock"
                :append-inner-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
                @click:append-inner="showPassword = !showPassword"
                variant="outlined"
                class="mb-4"
                inputmode="text"
                enterkeyhint="done"
              ></v-text-field>

              <div class="d-flex align-center justify-space-between mb-4">
                <v-checkbox
                  v-model="rememberMe"
                  label="Remember me"
                  hide-details
                  density="compact"
                ></v-checkbox>
                <v-btn
                  variant="text"
                  color="primary"
                  @click="showResetDialog = true"
                >
                  Forgot Password?
                </v-btn>
              </div>

              <v-btn
                block
                color="primary"
                size="large"
                type="submit"
                :loading="isLoading"
                :disabled="!isFormValid || isLoading"
                class="login-button"
              >
                Sign In
              </v-btn>
            </v-form>
          </v-card-text>

          <v-card-text class="text-center">
            <div class="text-body-2">
              Don't have an account?
              <router-link
                to="/signup"
                class="text-decoration-none font-weight-bold"
              >
                Sign Up
              </router-link>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Password Reset Dialog -->
    <v-dialog
      v-model="showResetDialog"
      :max-width="$vuetify.display.smAndDown ? '100%' : '400'"
      :class="$vuetify.display.smAndDown ? 'mobile-bottom-sheet' : 'mobile-dialog'"
    >
      <v-card>
        <div v-if="$vuetify.display.smAndDown" class="bottom-sheet-handle"></div>
        <v-card-title>Reset Password</v-card-title>
        <v-card-text>
          <v-form
            ref="resetForm"
            v-model="isResetFormValid"
            @submit.prevent="handleResetPassword"
          >
            <v-text-field
              v-model="resetEmail"
              label="Email"
              type="email"
              :rules="emailRules"
              required
              autocomplete="email"
              prepend-inner-icon="mdi-email"
              variant="outlined"
              inputmode="email"
              enterkeyhint="done"
            ></v-text-field>
          </v-form>
        </v-card-text>
        <v-card-actions>
          <v-spacer></v-spacer>
          <v-btn
            variant="text"
            @click="showResetDialog = false"
          >
            Cancel
          </v-btn>
          <v-btn
            color="primary"
            :loading="isResetting"
            :disabled="!isResetFormValid || isResetting"
            @click="handleResetPassword"
          >
            Send Reset Link
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Snackbar for notifications -->
    <v-snackbar
      v-model="showSnackbar"
      :color="snackbarColor"
      :timeout="3000"
      location="top"
    >
      {{ snackbarText }}
    </v-snackbar>
    </v-container>
  </v-main>
</template>

<style scoped>
.login-container {
  min-height: 100dvh;
  padding: 20px;
  padding-top: env(safe-area-inset-top, 20px);
  padding-bottom: env(safe-area-inset-bottom, 20px);
}

.login-col {
  width: 100%;
}

.login-card {
  border-radius: 12px;
  overflow: hidden;
}

.login-button {
  min-height: 48px;
}

/* Mobile adjustments */
@media (max-width: 600px) {
  .login-container {
    padding: 12px;
  }
  
  .login-col {
    width: 100%;
  }
  
  .login-button {
    min-height: 44px;
  }
}

/* Responsive text sizes */
@media (max-width: 768px) {
  .text-h4-sm {
    font-size: 1.5rem !important;
  }
}
</style>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()

// Form refs and state
const form = ref()
const resetForm = ref()
const isFormValid = ref(false)
const isResetFormValid = ref(false)
const isLoading = ref(false)
const isResetting = ref(false)
const showPassword = ref(false)
const rememberMe = ref(false)
const showResetDialog = ref(false)

// Form data
const email = ref('')
const password = ref('')
const resetEmail = ref('')

// Snackbar state
const showSnackbar = ref(false)
const snackbarText = ref('')
const snackbarColor = ref('success')

// Validation rules
const emailRules = [
  (v: string) => !!v || 'Email is required',
  (v: string) => /.+@.+\..+/.test(v) || 'Email must be valid'
]

const passwordRules = [
  (v: string) => !!v || 'Password is required',
  (v: string) => v.length >= 8 || 'Password must be at least 8 characters'
]

// Handle form submission
const handleSubmit = async () => {
  if (!form.value?.validate()) return

  try {
    isLoading.value = true
    await authStore.signIn(email.value, password.value)
    
    // Dashboard-first authentication: redirect to dashboard by default
    const redirectPath = route.query.redirect as string || '/dashboard'
    router.push(redirectPath)
  } catch (error: any) {
    showSnackbar.value = true
    snackbarColor.value = 'error'
    snackbarText.value = error.message || 'Failed to sign in'
  } finally {
    isLoading.value = false
  }
}

// Handle password reset
const handleResetPassword = async () => {
  if (!resetForm.value?.validate()) return

  try {
    isResetting.value = true
    await authStore.resetPassword(resetEmail.value)
    
    showResetDialog.value = false
    showSnackbar.value = true
    snackbarColor.value = 'success'
    snackbarText.value = 'Password reset link sent to your email'
    resetEmail.value = ''
  } catch (error: any) {
    showSnackbar.value = true
    snackbarColor.value = 'error'
    snackbarText.value = error.message || 'Failed to send reset link'
  } finally {
    isResetting.value = false
  }
}

// Initialize auth state
onMounted(async () => {
  try {
    await authStore.initialize()
    
    // If user is already authenticated, redirect to home
    if (authStore.isAuthenticated) {
      router.push('/')
    }
  } catch (error) {
    console.error('Error initializing auth:', error)
  }
})
</script>

<style scoped>
.v-card {
  border-radius: 12px;
}
</style> 