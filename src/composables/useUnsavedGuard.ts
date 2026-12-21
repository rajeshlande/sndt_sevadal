import { onBeforeRouteLeave } from 'vue-router'
import { onMounted, onUnmounted, type Ref } from 'vue'

/**
 * Warn before losing unsaved form edits (UI UX Pro Max F-04:
 * `unsaved-changes-guard`). Only warns when `isDirty` is true.
 */
export function useUnsavedGuard(
  isDirty: Ref<boolean>,
  message = 'You have unsaved changes. Leave this page?'
): void {
  const onBeforeUnload = (e: BeforeUnloadEvent) => {
    if (isDirty.value) {
      e.preventDefault()
      e.returnValue = message
    }
  }

  onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
  onUnmounted(() => window.removeEventListener('beforeunload', onBeforeUnload))

  onBeforeRouteLeave(() => {
    if (isDirty.value && !window.confirm(message)) return false
    return true
  })
}
