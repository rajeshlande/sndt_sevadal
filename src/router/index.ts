import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AppLayout from '../components/layout/AppLayout.vue'
import Profile from '../views/Profile.vue'

// Error handling for dynamic imports
const handleImportError = (error: any, componentName: string) => {
  console.error(`Failed to load component ${componentName}:`, error)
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
    component: () => import('../views/Login.vue'),
    meta: { requiresAuth: false }
  },
  {
    path: '/signup',
    name: 'signup',
    component: () => import('../views/SignUp.vue'),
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
        component: () => import('../views/Dashboard.vue').catch(error => handleImportError(error, 'Dashboard')),
        meta: { requiresAuth: true, title: 'Dashboard - Member Management System' }
      },
      {
        path: 'home',
        redirect: '/dashboard' // Redirect home to dashboard
      },
      {
        path: 'events',
        name: 'events',
        component: () => import('../views/Events.vue'),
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
        component: () => import('../views/About.vue'),
        meta: { requiresAuth: false }
      },
      {
        path: 'sevadal-members',
        name: 'sevadal-members',
        component: () => import('../views/SevadalMembers.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'attendance',
        name: 'attendance',
        component: () => import('../views/Attendance.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'sevadal-member/:id',
        name: 'sevadal-member-details',
        component: () => import('../views/SevadalMemberDetails.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'sevadal-member/:id/edit',
        name: 'edit-sevadal-member',
        component: () => import('../views/EditSevadalMember.vue'),
        meta: { requiresAuth: true }
      },
      {
        path: 'register-sevadal',
        name: 'register-sevadal',
        component: () => import('../views/RegisterSevadal.vue'),
        meta: { requiresAuth: false }
      },
      {
        path: 'attendance-report',
        name: 'attendance-report',
        component: () => import('@/views/AttendanceReport.vue'),
        meta: {
          requiresAuth: true,
          title: 'Attendance Report'
        }
      },
      {
        path: 'event-attendance-report',
        name: 'event-attendance-report',
        component: () => import('@/views/EventAttendanceReport.vue'),
        meta: {
          requiresAuth: true,
          title: 'Event Attendance Report'
        }
      },
      {
        path: 'bulk-upload',
        name: 'bulk-upload',
        component: () => import('@/views/BulkUpload.vue'),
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
  const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin)
  
  // Ensure auth state is initialized
  if (!authStore.isInitialized) {
    await authStore.initialize()
  }

  // Dashboard-first authentication flow
  if (authStore.isAuthenticated) {
    // Check admin access first
    if (requiresAdmin) {
      if (!authStore.isAdmin) {
        console.log('Admin access denied:', {
          userRole: authStore.userRole,
          requiredRole: 'admin',
          path: to.path
        })
        next('/dashboard')
        return
      }
    }

    // If user is authenticated and trying to access login/signup, redirect to dashboard
    if (to.path === '/login' || to.path === '/signup') {
      next('/dashboard')
      return
    }
    
    // If user is authenticated and accessing root or home, redirect to dashboard
    if (to.path === '/' || to.path === '/home') {
      next('/dashboard')
      return
    }
    
    // Allow access to other authenticated routes
    next()
  } else {
    // User is not authenticated
    if (requiresAuth) {
      // Save the attempted URL for redirecting after login (default to dashboard)
      const redirectPath = to.path === '/' || to.path === '/home' ? '/dashboard' : to.fullPath
      next({
        path: '/login',
        query: { redirect: redirectPath }
      })
    } else {
      // Allow access to public routes
      next()
    }
  }
})

export default router