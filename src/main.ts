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
import './assets/mobile.css'

import { setupLogger } from '@/utils/logger'
import './style.css'
import './styles/sneat-theme.scss'
import './styles/tokens.css'
import App from './App.vue'
import router from './router'
import { i18n } from './i18n'
import { lightColors, darkColors } from './styles/tokens'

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
        colors: lightColors
      },
      dark: {
        dark: true,
        colors: darkColors
      }
    }
  },

})

// Create Pinia instance
const pinia = createPinia()

setupLogger()

// Create and mount the app
const app = createApp(App)
app.use(vuetify)
app.use(i18n)
app.use(pinia)
app.use(router)
app.mount('#app')
