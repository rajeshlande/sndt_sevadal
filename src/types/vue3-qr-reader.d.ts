declare module 'vue3-qr-reader' {
  export const QrStream: {
    new (): {
      $emit: (event: 'decode', result: string) => void
      $emit: (event: 'error', error: any) => void
    }
  }
}
