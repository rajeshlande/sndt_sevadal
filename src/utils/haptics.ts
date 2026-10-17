// Multimodal Audio-Haptic Feedback Utility
// Follows Apple Design Principle: Causality, Harmony & Utility

export type HapticType = 'success' | 'warning' | 'error' | 'light' | 'selection'

export function triggerHaptic(type: HapticType = 'light'): void {
  if (typeof window === 'undefined' || !('vibrate' in navigator)) {
    return
  }

  try {
    switch (type) {
      case 'success':
        // Crisp 40ms pulse on successful scan / confirmation
        navigator.vibrate(40)
        break
      case 'error':
        // Two quick pulses for failure / error
        navigator.vibrate([60, 40, 60])
        break
      case 'warning':
        // Slightly heavier single buzz
        navigator.vibrate(80)
        break
      case 'selection':
        // Very subtle 15ms tick on tab or option change
        navigator.vibrate(15)
        break
      case 'light':
      default:
        // Gentle 20ms tap response
        navigator.vibrate(20)
        break
    }
  } catch {
    // Graceful fallback if vibration is not allowed or supported
  }
}

export const hapticSuccess = () => triggerHaptic('success')
export const hapticError = () => triggerHaptic('error')
export const hapticWarning = () => triggerHaptic('warning')
export const hapticSelection = () => triggerHaptic('selection')
export const hapticLight = () => triggerHaptic('light')

