<template>
  <v-card
    :class="[
      'analytics-card',
      'elevation-2',
      { 'analytics-card--loading': loading }
    ]"
    :style="cardStyle"
    @click="$emit('click')"
  >
    <v-card-text class="pa-6">
      <!-- Loading State -->
      <div v-if="loading" class="d-flex align-center justify-center" style="min-height: 120px;">
        <v-progress-circular
          :color="iconColor"
          indeterminate
          size="40"
        />
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="d-flex flex-column align-center justify-center text-center" style="min-height: 120px;">
        <v-icon color="error" size="48" class="mb-2">mdi-alert-circle</v-icon>
        <span class="text-caption text-error">{{ error }}</span>
        <v-btn
          variant="text"
          color="error"
          size="small"
          class="mt-2"
          @click.stop="$emit('retry')"
        >
          Retry
        </v-btn>
      </div>

      <!-- Content -->
      <div v-else class="analytics-content">
        <!-- Header Row -->
        <div class="d-flex align-center justify-space-between mb-4">
          <div class="analytics-icon-wrapper" :style="iconWrapperStyle">
            <v-icon
              :color="iconColor"
              :size="iconSize"
              class="analytics-icon"
            >
              {{ icon }}
            </v-icon>
          </div>
          
          <div v-if="trend" class="d-flex align-center">
            <v-icon
              :color="trendColor"
              size="16"
              class="mr-1"
            >
              {{ trendIcon }}
            </v-icon>
            <span :class="`text-caption font-weight-medium text-${trendColor}`">
              {{ trend }}%
            </span>
          </div>
        </div>

        <!-- Main Value -->
        <div class="analytics-value mb-2">
          <span class="text-h3 font-weight-bold" :style="{ color: valueColor }">
            {{ formattedValue }}
          </span>
          <span v-if="suffix" class="text-h5 font-weight-medium ml-1 text-medium-emphasis">
            {{ suffix }}
          </span>
        </div>

        <!-- Title and Subtitle -->
        <div class="analytics-text">
          <h3 class="text-subtitle-1 font-weight-semibold mb-1 text-high-emphasis">
            {{ title }}
          </h3>
          <p v-if="subtitle" class="text-caption text-medium-emphasis mb-0">
            {{ subtitle }}
          </p>
        </div>

        <!-- Additional Info -->
        <div v-if="additionalInfo" class="analytics-additional mt-3 pt-3" style="border-top: 1px solid rgba(var(--v-border-color), 0.12);">
          <div class="d-flex align-center justify-space-between">
            <span class="text-caption text-medium-emphasis">{{ additionalInfo.label }}</span>
            <span class="text-caption font-weight-medium text-high-emphasis">{{ additionalInfo.value }}</span>
          </div>
        </div>
      </div>
    </v-card-text>

    <!-- Hover Overlay -->
    <v-overlay
      v-model="isHovered"
      contained
      class="analytics-overlay"
      opacity="0.05"
    />
  </v-card>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

interface AdditionalInfo {
  label: string
  value: string | number
}

interface Props {
  title: string
  value: number | string
  icon: string
  iconColor?: string
  gradientColors?: [string, string]
  loading?: boolean
  error?: string | null
  subtitle?: string
  suffix?: string
  trend?: number
  additionalInfo?: AdditionalInfo
  clickable?: boolean
  iconSize?: string | number
}

const props = withDefaults(defineProps<Props>(), {
  iconColor: 'primary',
  gradientColors: () => ['#667eea', '#764ba2'],
  loading: false,
  error: null,
  clickable: false,
  iconSize: 32
})

const emit = defineEmits<{
  click: []
  retry: []
}>()

const isHovered = ref(false)

// Computed properties
const formattedValue = computed(() => {
  if (typeof props.value === 'number') {
    return props.value.toLocaleString()
  }
  return props.value
})

const cardStyle = computed(() => {
  if (props.gradientColors) {
    return {
      background: `linear-gradient(135deg, ${props.gradientColors[0]} 0%, ${props.gradientColors[1]} 100%)`,
      color: 'white',
      cursor: props.clickable ? 'pointer' : 'default'
    }
  }
  return {
    cursor: props.clickable ? 'pointer' : 'default'
  }
})

const iconWrapperStyle = computed(() => {
  if (props.gradientColors) {
    return {
      backgroundColor: 'rgba(255, 255, 255, 0.2)',
      borderRadius: '12px',
      padding: '12px',
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }
  return {
    backgroundColor: `rgba(var(--v-theme-${props.iconColor}), 0.1)`,
    borderRadius: '12px',
    padding: '12px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center'
  }
})

const valueColor = computed(() => {
  return props.gradientColors ? 'white' : 'rgb(var(--v-theme-on-surface))'
})

const trendColor = computed(() => {
  if (!props.trend) return 'grey'
  return props.trend > 0 ? 'success' : props.trend < 0 ? 'error' : 'grey'
})

const trendIcon = computed(() => {
  if (!props.trend) return 'mdi-minus'
  return props.trend > 0 ? 'mdi-trending-up' : 'mdi-trending-down'
})
</script>

<style scoped lang="scss">
.analytics-card {
  position: relative;
  transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
  border-radius: 16px !important;
  overflow: hidden;

  @media (hover: hover) and (pointer: fine) {
    &:hover {
      transform: translateY(-4px);
      box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15) !important;
    }
  }

  &:active {
    transform: scale(0.98);
  }

  &--loading {
    pointer-events: none;
  }
}

.analytics-content {
  position: relative;
  z-index: 1;
}

.analytics-icon {
  transition: transform 0.3s ease;
}

@media (hover: hover) and (pointer: fine) {
  .analytics-card:hover .analytics-icon {
    transform: scale(1.1);
  }
}

.analytics-value {
  line-height: 1.2;
}

.analytics-overlay {
  pointer-events: none;
}

// Dark theme adjustments
.v-theme--dark {
  .analytics-card:not([style*="background"]) {
    background: rgba(var(--v-theme-surface), 1) !important;
    border: 1px solid rgba(var(--v-border-color), 0.12);
  }
}

// Responsive design
@media (max-width: 600px) {
  .analytics-card {
    .v-card-text {
      padding: 16px !important;
    }
    
    .analytics-value .text-h3 {
      font-size: 1.75rem !important;
    }
  }
}

// Animation for loading state
@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

.analytics-card--loading {
  animation: pulse 2s infinite;
}
</style>