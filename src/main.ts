import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import 'vuetify/styles'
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
          'on-surface': '#566a7f',
          'on-background': '#566a7f'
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
          'on-surface': '#a8b1bb',
          'on-background': '#a8b1bb'
        }
      }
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
