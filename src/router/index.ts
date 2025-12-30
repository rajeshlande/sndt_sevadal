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
router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()
  const requiresAuth = to.matched.some(record => record.meta.requiresAuth)
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin || record.meta.adminOnly)
  
  // Ensure auth state is initialized
  if (!authStore.isInitialized) {
    await authStore.initialize()
  }

  // Dashboard-first authentication flow
  if (authStore.isAuthenticated) {
    // Check admin access first
    if (requiresAdmin) {
      if (!authStore.isAdmin) {
        logger.log('Admin access denied:', {
          user: authStore.currentUser,
          role: authStore.currentUser?.role
        })
        next('/dashboard')
        return
      }
    }

    // If route requires auth and user is authenticated, proceed
    if (requiresAuth) {
      next()
      return
    }

    // If user is authenticated and trying to access auth pages, redirect to dashboard
    if (to.meta.requiresAuth === false) {
      next('/dashboard')
      return
    }
  } else {
    // If route requires auth and user is not authenticated, redirect to login
    if (requiresAuth) {
      next('/login')
      return
    }
  }

  // Default case: proceed to requested route
  next()
})

export default router