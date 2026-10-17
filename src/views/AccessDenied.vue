<template>
  <v-main>
    <v-container class="fill-height d-flex align-center flex-wrap">
    <v-responsive class="align-center text-center fill-height">
      <v-card class="mx-auto" max-width="600">
        <v-card-text class="pa-8">
          <v-icon
            size="80"
            color="error"
            class="mb-4"
          >
            mdi-shield-lock
          </v-icon>
          
          <h1 class="text-h4 font-weight-bold mb-4">
            Access Denied
          </h1>
          
          <p class="text-body-1 mb-6">
            You don't have permission to access this feature. This area is restricted to administrators only.
          </p>
          
          <v-divider class="my-6"></v-divider>
          
          <div class="text-left mb-6">
            <h3 class="text-h6 mb-3">What you can do:</h3>
            <ul class="text-body-2">
              <li>Contact your system administrator for access</li>
              <li>Return to the dashboard</li>
              <li>Access other available features</li>
            </ul>
          </div>
          
          <v-row class="ga-2">
            <v-col cols="12" sm="6">
              <v-btn
                color="primary"
                size="large"
                block
                prepend-icon="mdi-view-dashboard"
                to="/dashboard"
              >
                Go to Dashboard
              </v-btn>
            </v-col>
            <v-col cols="12" sm="6">
              <v-btn
                variant="outlined"
                size="large"
                block
                prepend-icon="mdi-arrow-left"
                @click="$router.go(-1)"
              >
                Go Back
              </v-btn>
            </v-col>
          </v-row>
          
          <v-alert
            type="info"
            variant="tonal"
            class="mt-6"
          >
            <template v-slot:title>
              Need Help?
            </template>
            If you believe you should have access to this feature, please contact your administrator.
          </v-alert>
        </v-card-text>
      </v-card>
    </v-responsive>
    </v-container>
  </v-main>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'

const authStore = useAuthStore()

onMounted(() => {
  console.warn(`Access denied: User ${authStore.currentUser?.id} with role ${authStore.userRole} attempted to access admin-only route`)
})
</script>

<style scoped>
.fill-height {
  min-height: 100dvh;
}
</style>
