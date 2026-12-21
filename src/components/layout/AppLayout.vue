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
        <template v-for="(item, i) in menuItems" :key="item.to">
        <v-list-subheader v-if="i === 0 || menuItems[i - 1].group !== item.group">{{ item.group }}</v-list-subheader>
        <v-list-item
          :to="item.to"
          :prepend-icon="item.icon"
          :title="t(item.title)"
        ></v-list-item>
        </template>
      </v-list>
    </v-navigation-drawer>

    <!-- App Bar -->
    <v-app-bar elevation="1">
    <a class="skip-link" href="#main-content">Skip to content</a>
      <v-app-bar-nav-icon
        @click="drawer = !drawer"
        aria-label="Toggle navigation drawer"
      ></v-app-bar-nav-icon>

      <v-toolbar-title class="font-weight-bold">
        Sevadal
      </v-toolbar-title>

      <v-spacer></v-spacer>

      <!-- Language switcher -->
      <LanguageSwitcher />

      <!-- User Menu -->
      <v-btn
          :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'"
          :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
          variant="text"
          @click="toggleTheme"
        />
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
            :title="t('common.profile')"
            to="/profile"
          ></v-list-item>
          <v-list-item
            prepend-icon="mdi-information"
            :title="t('common.about')"
            to="/about"
          ></v-list-item>
          <v-divider class="my-1"></v-divider>
          <v-list-item
            prepend-icon="mdi-logout"
            :title="t('common.signOut')"
            class="text-error"
            @click="logout"
          ></v-list-item>
        </v-list>
      </v-menu>
    </v-app-bar>

    <!-- Main Content Area -->
    <v-main id="main-content" tabindex="-1" class="app-main">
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
import { useTheme } from 'vuetify'
const theme = useTheme()
const isDark = computed(() => theme.global.name.value === 'dark')
const toggleTheme = () => {
  theme.global.name.value = isDark.value ? 'light' : 'dark'
  localStorage.setItem('sevadal-theme', theme.global.name.value)
}
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import LanguageSwitcher from '@/components/layout/LanguageSwitcher.vue'

const router = useRouter()
const authStore = useAuthStore()
const { t } = useI18n()

const drawer = ref(true)
const rail = ref(true)

const userDisplayName = computed(() => {
  return authStore.profile?.full_name || (authStore.user as any)?.user_metadata?.full_name || t('common.user')
})

const userRoleDisplay = computed(() => {
  if (authStore.isAdmin) return t('roles.administrator')
  if (authStore.isSevadalAdhikari) return t('roles.sevadalAdhikari')
  if (authStore.isModerator) return t('roles.moderator')
  if (authStore.profile?.role) {
    const r = authStore.profile.role
    return r.charAt(0).toUpperCase() + r.slice(1)
  }
  return t('roles.member')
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
      title: 'nav.dashboard',
      icon: 'mdi-view-dashboard',
      to: '/dashboard'
    },
    {
      title: 'nav.events',
      icon: 'mdi-calendar',
      to: '/events'
    },
    {
      title: 'nav.attendance',
      icon: 'mdi-check-circle',
      to: '/attendance'
    },
    {
      title: 'nav.qrAttendance',
      icon: 'mdi-qrcode-scan',
      to: '/qr-attendance'
    },
    {
      title: 'nav.attendanceReport',
      icon: 'mdi-file-document',
      to: '/attendance-report'
    },
    {
      title: 'nav.eventAttendanceReport',
      icon: 'mdi-calendar-check',
      to: '/event-attendance-report'
    },
    {
      title: 'nav.morningSatsang',
      icon: 'mdi-weather-sunset-up',
      to: '/morning-satsang-attendance'
    },
    {
      title: 'nav.members',
      icon: 'mdi-account-group',
      to: '/sevadal-members'
    }
  ]

  // Add admin-only items if user is admin
  if (authStore.isAdmin) {
    items.push(
      {
        title: 'nav.idCards',
        icon: 'mdi-credit-card',
        to: '/id-card-operations'
      },
      {
        title: 'nav.qrManagement',
        icon: 'mdi-qrcode-edit',
        to: '/qr-code-management'
      },
      {
        title: 'nav.bulkUpload',
        icon: 'mdi-upload',
        to: '/bulk-upload'
      }
    )
  }

  // Add common menu items
  items.push(
    {
      title: 'nav.profile',
      icon: 'mdi-account',
      to: '/profile'
    },
    {
      title: 'nav.about',
      icon: 'mdi-information',
      to: '/about'
    }
  )

  const section = (to: string) =>
    to === '/dashboard' ? 'Overview'
    : ['/events', '/attendance', '/qr-attendance'].includes(to) ? 'Attendance'
    : to.includes('report') ? 'Reports'
    : to.startsWith('/morning-satsang') ? 'Morning Satsang'
    : ['/sevadal-members', '/bulk-upload', '/qr-code-management', '/id-card-operations'].includes(to) ? 'Members & Cards'
    : 'Account'
  return items.map(it => ({ ...it, group: section(it.to) }))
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