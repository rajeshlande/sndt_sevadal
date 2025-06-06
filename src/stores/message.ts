import { defineStore } from 'pinia'
import { ref } from 'vue'

export type MessageType = 'success' | 'error' | 'warning' | 'info'

interface Message {
  text: string
  type: MessageType
  timeout?: number
}

export const useMessageStore = defineStore('message', () => {
  const show = ref(false)
  const message = ref<Message>({
    text: '',
    type: 'info',
    timeout: 3000
  })

  const showMessage = (text: string, type: MessageType = 'info', timeout: number = 3000) => {
    message.value = {
      text,
      type,
      timeout
    }
    show.value = true
  }

  const hideMessage = () => {
    show.value = false
  }

  return {
    show,
    message,
    showMessage,
    hideMessage
  }
}) 