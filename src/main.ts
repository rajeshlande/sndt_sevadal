import './styles/layers.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import 'vuetify/styles'
import './styles/vuetify-v3-compat.css'
import '@mdi/font/css/materialdesignicons.css'

import { setupLogger } from '@/utils/logger'
import './style.css'
import './styles/sneat-theme.scss'
import App from './App.vue'
import router from './router'

// Create Vuetify instance with theme configuration
const vuetify = createVuetify({
  components,
  directives,
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: {
      mdi
    }
  },
  display: {
    // Keep v3 breakpoints so existing mdAndUp / layout logic stays stable
    thresholds: {
      md: 960,
      lg: 1280,
      xl: 1920,
      xxl: 2560
    }
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        dark: false,
        colors: {
          primary: '#696cff',
          secondary: '#8592a3',
          accent: '#03c3ec',
          error: '#ff3e1d',
          info: '#03c3ec',
          success: '#71dd37',
          warning: '#ffab00',
          surface: '#ffffff',
          background: '#f5f5f9',
          'on-primary': '#ffffff',
          'on-secondary': '#ffffff',
          'on-error': '#ffffff',
          'on-info': '#ffffff',
          'on-success': '#ffffff',
          'on-warning': '#000000',
          'on-surface': '#566a7f',
          'on-background': '#566a7f',
          'on-surface-variant': '#8592a3'
        }
      },
      dark: {
        dark: true,
        colors: {
          primary: '#696cff',
          secondary: '#8592a3',
          accent: '#03c3ec',
          error: '#ff3e1d',
          info: '#03c3ec',
          success: '#71dd37',
          warning: '#ffab00',
          surface: '#2b2c40',
          background: '#25293c',
          'on-primary': '#ffffff',
          'on-secondary': '#ffffff',
          'on-error': '#ffffff',
          'on-info': '#ffffff',
          'on-success': '#ffffff',
          'on-warning': '#000000',
          'on-surface': '#a8b1bb',
          'on-background': '#a8b1bb',
          'on-surface-variant': '#8592a3'
        }
      }
    }
  },
  defaults: {
    VBtn: {
      class: 'text-uppercase'
    }
  }
})

// Create Pinia instance
const pinia = createPinia()

setupLogger()

// Create and mount the app
const app = createApp(App)
app.use(vuetify)
app.use(pinia)
app.use(router)
app.mount('#app')
