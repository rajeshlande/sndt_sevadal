import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AppLayout from '../components/layout/AppLayout.vue'
import Profile from '../views/Profile.vue'
import { logger } from '@/utils/logger'

// Error handling for dynamic imports
const handleImportError = (error: any, componentName: string) => {
  logger.error(`Failed to load component ${componentName}:`, error)
  // Return a fallback component
  return import('../views/Home.vue').catch(() => {
    // Ultimate fallback
    return {
      template: '<div class="pa-4"><h2>Error Loading Page</h2><p>Please refresh the page.</p></div>'
    }
  })
}

const routes: Array<RouteRecordRaw> = [
  // Public routes
  {
    path: '/login',
    name: 'login',
    component: () => import(
      /* webpackChunkName: "auth" */
      /* viteChunkName: "auth" */
      '../views/Login.vue'
    ),
    meta: { requiresAuth: false }
  },
  {
    path: '/signup',
    name: 'signup',
    component: () => import(
      /* webpackChunkName: "auth" */
      /* viteChunkName: "auth" */
      '../views/SignUp.vue'
    ),
    meta: { requiresAuth: false }
  },
  {
    path: '/access-denied',
    name: 'access-denied',
    component: () => import(
      /* webpackChunkName: "access-denied" */
      /* viteChunkName: "access-denied" */
      '../views/AccessDenied.vue'
    ),
    meta: { requiresAuth: false }
  },
  // Protected routes - Dashboard-first architecture
  {
    path: '/',
    component: AppLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        redirect: '/dashboard' // Redirect root to dashboard
      },
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import(
          /* webpackChunkName: "dashboard" */
          /* viteChunkName: "dashboard" */
          '../views/Dashboard.vue'
        ).catch(error => handleImportError(error, 'Dashboard')),
        meta: { requiresAuth: true, title: 'Dashboard - Member Management System' }
      },
      {
        path: 'home',
        redirect: '/dashboard' // Redirect home to dashboard
      },
      {
        path: 'events',
        name: 'events',
        component: () => import(
          /* webpackChunkName: "events" */
          /* viteChunkName: "events" */
          '../views/Events.vue'
        ),
        meta: { requiresAuth: true }
      },
      {
        path: 'profile',
        name: 'profile',
        component: Profile,
        meta: { requiresAuth: true }
      },
      {
        path: 'about',
        name: 'about',
        component: () => import(
          /* webpackChunkName: "about" */
          /* viteChunkName: "about" */
          '../views/About.vue'
        ),
        meta: { requiresAuth: false }
      },
      {
        path: 'sevadal-members',
        name: 'sevadal-members',
        component: () => import(
          /* webpackChunkName: "members" */
          /* viteChunkName: "members" */
          '../views/SevadalMembers.vue'
        ),
        meta: { requiresAuth: true }
      },
      {
        path: 'attendance',
        name: 'attendance',
        component: () => import(
          /* webpackChunkName: "attendance" */
          /* viteChunkName: "attendance" */
          '../views/Attendance.vue'
        ),
        meta: { requiresAuth: true }
      },
      {
        path: 'qr-attendance',
        name: 'qr-attendance',
        component: () => import(
          /* webpackChunkName: "qr-attendance" */
          /* viteChunkName: "qr-attendance" */
          '../views/QRAttendance.vue'
        ),
        meta: { requiresAuth: true }
      },
      {
        path: 'sevadal-member/:id',
        name: 'sevadal-member-details',
        component: () => import(
          /* webpackChunkName: "members" */
          /* viteChunkName: "members" */
          '../views/SevadalMemberDetails.vue'
        ),
        meta: { requiresAuth: true }
      },
      {
        path: 'sevadal-member/:id/edit',
        name: 'edit-sevadal-member',
        component: () => import(
          /* webpackChunkName: "members" */
          /* viteChunkName: "members" */
          '../views/EditSevadalMember.vue'
        ),
        meta: { requiresAuth: true }
      },
      {
        path: 'register-sevadal',
        name: 'register-sevadal',
        component: () => import(
          /* webpackChunkName: "members" */
          /* viteChunkName: "members" */
          '../views/RegisterSevadal.vue'
        ),
        meta: { requiresAuth: false }
      },
      {
        path: 'attendance-report',
        name: 'attendance-report',
        component: () => import(
          /* webpackChunkName: "reports" */
          /* viteChunkName: "reports" */
          '@/views/AttendanceReport.vue'
        ),
        meta: {
          requiresAuth: true,
          title: 'Attendance Report'
        }
      },
      {
        path: 'event-attendance-report',
        name: 'event-attendance-report',
        component: () => import(
          /* webpackChunkName: "reports" */
          /* viteChunkName: "reports" */
          '@/views/EventAttendanceReport.vue'
        ),
        meta: {
          requiresAuth: true,
          title: 'Event Attendance Report'
        }
      },
      {
        path: 'morning-satsang-attendance',
        name: 'morning-satsang-attendance',
        component: () => import(
          /* webpackChunkName: "morning-satsang" */
          /* viteChunkName: "morning-satsang" */
          '@/views/MorningSatsangAttendance.vue'
        ),
        meta: {
          requiresAuth: true,
          title: 'Morning Satsang Attendance'
        }
      },
      {
        path: 'bulk-upload',
        name: 'bulk-upload',
        component: () => import(
          /* webpackChunkName: "admin" */
          /* viteChunkName: "admin" */
          '@/views/BulkUpload.vue'
        ),
        meta: {
          requiresAuth: true,
          requiresAdmin: true,
          title: 'Bulk Upload Members'
        }
      },
      {
        path: 'id-card-operations',
        name: 'id-card-operations',
        component: () => import(
          /* webpackChunkName: "id-card-operations" */
          /* viteChunkName: "id-card-operations" */
          '@/views/IDCardOperations.vue'
        ),
        meta: {
          requiresAuth: true,
          title: 'ID Card Operations'
        }
      },
      {
        path: 'qr-code-management',
        name: 'qr-code-management',
        component: () => import(
          /* webpackChunkName: "qr-management" */
          /* viteChunkName: "qr-management" */
          '@/views/QRCodeManagement.vue'
        ),
        meta: {
          requiresAuth: true,
          requiresAdmin: true,
          title: 'QR Code Management'
        }
      },
      {
        path: 'backup-management',
        name: 'backup-management',
        component: () => import(
          /* webpackChunkName: "backup-management" */
          /* viteChunkName: "backup-management" */
          '@/views/BackupManagement.vue'
        ),
        meta: {
          requiresAuth: true,
          requiresAdmin: true,
          title: 'Backup Management'
        }
      }
    ]
},
  // Catch all route - redirect to dashboard if authenticated, login if not
  {
    path: '/:pathMatch(.*)*',
    redirect: to => {
      const authStore = useAuthStore()
      return authStore.isAuthenticated ? '/dashboard' : '/login'
    }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// Enhanced navigation guard for dashboard-first architecture
router.beforeEach(async (to) => {
  const authStore = useAuthStore()
  const requiresAuth = to.meta.requiresAuth !== false && to.matched.some(record => record.meta.requiresAuth)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin || record.meta.adminOnly)
  
  // Ensure auth state is initialized
  if (!authStore.isInitialized) {
    await authStore.initialize()
  }

  if (authStore.isAuthenticated) {
    // If route requires admin and user is not admin, redirect to access denied
    if (requiresAdmin && !authStore.isAdmin) {
      console.warn(`Access denied: User ${authStore.currentUser?.id} attempted to access admin route: ${to.path}`)
      return '/access-denied'
    }

    // If user is authenticated and trying to access auth pages, redirect to dashboard
    if (to.name === 'login' || to.name === 'signup') {
      return '/dashboard'
    }

    // If route requires auth and user is authenticated, proceed
    if (requiresAuth) {
      return true
    }
  } else {
    // If route requires auth and user is not authenticated, redirect to login
    if (requiresAuth) {
      return '/login'
    }
  }

  // For all other cases, proceed
  return true
})

// F-03: move focus to the main region on navigation (screen readers/keyboard)
router.afterEach(() => {
  requestAnimationFrame(() => {
    document.getElementById('main-content')?.focus({ preventScroll: true })
  })
})

export default router