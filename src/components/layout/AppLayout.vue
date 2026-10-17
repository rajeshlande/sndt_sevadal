<template>
  <v-layout class="app-layout">
    <!-- Navigation Drawer - Permanent rail with hover-to-expand as in origin repo -->
    <v-navigation-drawer
      v-model="drawer"
      :rail="rail"
      permanent
      @mouseenter="rail = false"
      @mouseleave="rail = true"
    >
      <v-list-item
        prepend-avatar="/profile-icon.svg"
        :title="!rail ? userDisplayName : undefined"
        :subtitle="!rail ? userRoleDisplay : undefined"
        class="drawer-header"
      >
        <template v-if="!rail" v-slot:append>
          <v-btn
            variant="text"
            icon="mdi-chevron-left"
            @click.stop="rail = !rail"
            aria-label="Toggle navigation rail"
          ></v-btn>
        </template>
      </v-list-item>

      <v-divider></v-divider>

      <v-list density="compact" nav>
        <v-list-item
          v-for="item in menuItems"
          :key="item.to"
          :to="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
        ></v-list-item>
      </v-list>
    </v-navigation-drawer>

    <!-- App Bar -->
    <v-app-bar elevation="1">
      <v-app-bar-nav-icon
        @click="drawer = !drawer"
        aria-label="Toggle navigation drawer"
      ></v-app-bar-nav-icon>

      <v-toolbar-title class="font-weight-bold">
        Sevadal
      </v-toolbar-title>

      <v-spacer></v-spacer>

      <!-- User Menu -->
      <v-menu>
        <template v-slot:activator="{ props }">
          <v-btn
            icon
            v-bind="props"
            aria-label="User account menu"
          >
            <v-avatar size="32">
              <v-img src="/profile-icon.svg" alt="User avatar"></v-img>
            </v-avatar>
          </v-btn>
        </template>

        <v-list density="comfortable" elevation="8" class="rounded-lg">
          <v-list-item
            prepend-avatar="/profile-icon.svg"
            :title="userDisplayName"
            :subtitle="userRoleDisplay"
            class="py-2"
          ></v-list-item>
          <v-divider class="my-1"></v-divider>
          <v-list-item
            prepend-icon="mdi-account"
            title="Profile"
            to="/profile"
          ></v-list-item>
          <v-list-item
            prepend-icon="mdi-information"
            title="About"
            to="/about"
          ></v-list-item>
          <v-divider class="my-1"></v-divider>
          <v-list-item
            prepend-icon="mdi-logout"
            title="Sign Out"
            class="text-error"
            @click="logout"
          ></v-list-item>
        </v-list>
      </v-menu>
    </v-app-bar>

    <!-- Main Content Area -->
    <v-main class="app-main">
      <v-container fluid class="pa-4 pa-sm-6">
        <router-view></router-view>
      </v-container>
    </v-main>

    <!-- Global feedback snackbar -->
    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="3000"
      location="top"
    >
      <div class="d-flex align-center">
        <v-icon
          v-if="snackbar.text.startsWith('mdi-')"
          :icon="snackbar.text.split(' ')[0]"
          class="me-2"
        />
        <span>{{ snackbar.text.split(' ').slice(1).join(' ') }}</span>
      </div>
    </v-snackbar>
  </v-layout>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const drawer = ref(true)
const rail = ref(true)

const userDisplayName = computed(() => {
  return authStore.profile?.full_name || (authStore.user as any)?.user_metadata?.full_name || 'User'
})

const userRoleDisplay = computed(() => {
  if (authStore.isAdmin) return 'Administrator'
  if (authStore.isSevadalAdhikari) return 'Sevadal Adhikari'
  if (authStore.isModerator) return 'Moderator'
  if (authStore.profile?.role) {
    const r = authStore.profile.role
    return r.charAt(0).toUpperCase() + r.slice(1)
  }
  return 'Member'
})

const snackbar = ref({
  show: false,
  text: '',
  color: 'error'
})

const showSnackbar = (text: string, color: 'error' | 'success' = 'error') => {
  snackbar.value = {
    show: true,
    text,
    color
  }
}

const menuItems = computed(() => {
  const items = [
    {
      title: 'Dashboard',
      icon: 'mdi-view-dashboard',
      to: '/dashboard'
    },
    {
      title: 'Events',
      icon: 'mdi-calendar',
      to: '/events'
    },
    {
      title: 'Attendance',
      icon: 'mdi-check-circle',
      to: '/attendance'
    },
    {
      title: 'QR Attendance',
      icon: 'mdi-qrcode-scan',
      to: '/qr-attendance'
    },
    {
      title: 'Attendance Report',
      icon: 'mdi-file-document',
      to: '/attendance-report'
    },
    {
      title: 'Event Attendance Report',
      icon: 'mdi-calendar-check',
      to: '/event-attendance-report'
    },
    {
      title: 'Morning Satsang Attendance',
      icon: 'mdi-weather-sunset-up',
      to: '/morning-satsang-attendance'
    },
    {
      title: 'Sevadal Members',
      icon: 'mdi-account-group',
      to: '/sevadal-members'
    }
  ]

  // Add admin-only items if user is admin
  if (authStore.isAdmin) {
    items.push(
      {
        title: 'ID Cards',
        icon: 'mdi-credit-card',
        to: '/id-card-operations'
      },
      {
        title: 'QR Code Management',
        icon: 'mdi-qrcode-edit',
        to: '/qr-code-management'
      },
      {
        title: 'Bulk Upload',
        icon: 'mdi-upload',
        to: '/bulk-upload'
      }
    )
  }

  // Add common menu items
  items.push(
    {
      title: 'Profile',
      icon: 'mdi-account',
      to: '/profile'
    },
    {
      title: 'About',
      icon: 'mdi-information',
      to: '/about'
    }
  )

  return items
})

const logout = async () => {
  try {
    await authStore.signOut()
    router.push('/login')
  } catch (error) {
    console.error('Error during logout:', error)
    showSnackbar('Failed to logout. Please try again.', 'error')
  }
}
</script>

<style scoped>
.app-layout {
  min-height: 100dvh;
  width: 100%;
}

.v-navigation-drawer {
  transition: width 0.2s ease-in-out;
}

.drawer-header {
  min-height: 56px;
  max-height: 56px;
  display: flex;
  align-items: center;
}

.v-navigation-drawer--rail :deep(.drawer-header) {
  min-height: 56px !important;
  max-height: 56px !important;
  padding: 0 !important;
  justify-content: center;
}

.v-navigation-drawer--rail :deep(.drawer-header .v-list-item__prepend) {
  margin: 0 !important;
}

.app-main {
  min-height: 100dvh;
}
</style>