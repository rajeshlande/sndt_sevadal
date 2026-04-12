<template>
  <v-app>
    <!-- Navigation Drawer -->
    <v-navigation-drawer
      v-model="drawer"
      :rail="rail"
      permanent
      @mouseenter="rail = false"
      @mouseleave="rail = true"
    >
      <v-list-item
        prepend-avatar="/profile-icon.svg"
        :title="authStore.profile?.full_name || 'Loading...'"
      >
        <template v-slot:append>
          <v-btn
            variant="text"
            icon="mdi-chevron-left"
            @click.stop="rail = !rail"
          ></v-btn>
        </template>
      </v-list-item>

      <v-divider></v-divider>

      <v-list density="compact" nav>
        <v-list-item
          v-for="item in menuItems"
          :key="item.title"
          :value="item.title"
          :to="item.to"
          :prepend-icon="item.icon"
          :title="item.title"
        >
        </v-list-item>
      </v-list>
    </v-navigation-drawer>

    <!-- App Bar -->
    <v-app-bar>
      <v-app-bar-nav-icon @click="drawer = !drawer"></v-app-bar-nav-icon>
      <v-toolbar-title>Sevadal</v-toolbar-title>
      <v-spacer></v-spacer>

      <!-- Remove Theme Toggle since it depends on settings store -->

      <!-- User Menu -->
      <v-menu>
        <template v-slot:activator="{ props }">
          <v-btn
            icon
            v-bind="props"
          >
            <v-avatar size="32">
              <v-img src="/profile-icon.svg"></v-img>
            </v-avatar>
          </v-btn>
        </template>

        <v-list>
          <v-list-item
            prepend-icon="mdi-account"
            title="Profile"
            to="/profile"
          ></v-list-item>
          <!-- Remove Settings menu item -->
          <v-divider></v-divider>
          <v-list-item
            prepend-icon="mdi-logout"
            title="Logout"
            @click="logout"
          ></v-list-item>
        </v-list>
      </v-menu>
    </v-app-bar>

    <!-- Main Content -->
    <v-main>
      <v-container fluid>
        <router-view></router-view>
      </v-container>
    </v-main>

    <!-- Snackbar for unauthorized access -->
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
  </v-app>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../../stores/auth'

interface MenuItem {
  title: string
  icon: string
  to: string
  adminOnly?: boolean
}

const router = useRouter()
const authStore = useAuthStore()
// Remove settingsStore import and initialization

const drawer = ref(true)
const rail = ref(true)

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
  const authStore = useAuthStore()
  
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

const navigateTo = (route: string) => {
  router.push(route)
}

const logout = async () => {
  try {
    await authStore.signOut(); // Corrected function call
    router.push('/login') // Redirect to login page after successful logout
  } catch (error) {
    console.error('Error during logout:', error)
    showSnackbar('Failed to logout. Please try again.', 'error')
  }
};

// Add a watcher to debug auth state changes
watch(() => authStore.currentUser, (newUser) => {
  console.log('Auth state changed:', {
    user: newUser,
    role: newUser?.role,
    isAuthenticated: authStore.isAuthenticated
  })
}, { immediate: true })
</script>

<style scoped>
.v-navigation-drawer {
  transition: width 0.2s ease-in-out;
}
</style>