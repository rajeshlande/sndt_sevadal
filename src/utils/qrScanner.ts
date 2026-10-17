// QR Code Scanner Utility
// Uses device camera to scan QR codes
import jsQR from 'jsqr'

export interface QRScannerResult {
  success: boolean
  data?: string
  error?: string
}

export class QRScanner {
  private videoElement: HTMLVideoElement | null = null
  private canvasElement: HTMLCanvasElement | null = null
  private scanning = false
  private stream: MediaStream | null = null

  async startScanning(): Promise<QRScannerResult> {
    try {
      // Request camera permission
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' }
      })
      
      this.stream = stream
      
      // Create video element
      this.videoElement = document.createElement('video')
      this.videoElement.srcObject = stream
      this.videoElement.playsInline = true
      this.videoElement.className = 'camera-feed'
      
      // Find the video container and append video element
      const container = document.getElementById('qr-scanner-video-container')
      if (container) {
        // Clear placeholder and add video
        container.innerHTML = ''
        container.appendChild(this.videoElement)
      }
      
      // Wait for video to be ready
      await new Promise((resolve, reject) => {
        this.videoElement!.onloadedmetadata = () => {
          this.videoElement!.play()
          resolve(undefined)
        }
        this.videoElement!.onerror = reject
        setTimeout(reject, 5000) // Timeout after 5 seconds
      })
      
      // Create canvas for processing
      this.canvasElement = document.createElement('canvas')
      this.canvasElement.setAttribute('willReadFrequently', 'true')
      
      // Set canvas context optimization
      const ctx = this.canvasElement.getContext('2d', { willReadFrequently: true })
      if (ctx) {
        // Store context for reuse
        ;(this as any).canvasContext = ctx
      }
      
      this.scanning = true
      
      // Start scanning loop
      return await this.scanLoop()
    } catch (error) {
      console.error('Camera access error:', error)
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Camera access denied'
      }
    }
  }

  stopScanning(): void {
    this.scanning = false
    
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop())
      this.stream = null
    }
    
    if (this.videoElement) {
      this.videoElement.srcObject = null
      // Remove video element from DOM
      if (this.videoElement.parentNode) {
        this.videoElement.parentNode.removeChild(this.videoElement)
      }
      this.videoElement = null
    }
    
    if (this.canvasElement) {
      this.canvasElement = null
    }
  }

  private async scanLoop(): Promise<QRScannerResult> {
    return new Promise((resolve) => {
      let frameCount = 0
      const scanFrame = () => {
        if (!this.scanning || !this.videoElement || !this.canvasElement) {
          resolve({ success: false, error: 'Scanning stopped' })
          return
        }

        // Wait for video to be ready
        if (this.videoElement.videoWidth === 0 || this.videoElement.videoHeight === 0) {
          requestAnimationFrame(scanFrame)
          return
        }

        // Scan every 5 frames to improve performance
        frameCount++
        if (frameCount % 5 !== 0) {
          requestAnimationFrame(scanFrame)
          return
        }

        const context = this.canvasElement.getContext('2d')
        if (!context) {
          resolve({ success: false, error: 'Canvas context not available' })
          return
        }

        // Draw video frame to canvas
        this.canvasElement.width = this.videoElement.videoWidth
        this.canvasElement.height = this.videoElement.videoHeight
        context.drawImage(this.videoElement, 0, 0)

        // Get image data
        const imageData = context.getImageData(0, 0, this.canvasElement.width, this.canvasElement.height)
        
        // Try to detect QR code (simplified version)
        // In production, you'd use a proper QR code library like jsQR
        const result = this.detectQRCode(imageData)
        
        if (result) {
          this.stopScanning()
          resolve({ success: true, data: result })
          return
        }

        // Continue scanning
        requestAnimationFrame(scanFrame)
      }

      // Wait a bit for video to initialize
      setTimeout(() => {
        requestAnimationFrame(scanFrame)
      }, 1000)
    })
  }

  private detectQRCode(imageData: ImageData): string | null {
    // Use jsQR library for actual QR code detection
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "dontInvert",
    })
    
    if (code) {
      return code.data
    }
    
    return null
  }

  // Fallback method for environments without camera support
  static async requestManualQRCode(): Promise<QRScannerResult> {
    return new Promise((resolve) => {
      const qrCode = prompt('Enter QR code manually:')
      if (qrCode) {
        resolve({ success: true, data: qrCode })
      } else {
        resolve({ success: false, error: 'No QR code entered' })
      }
    })
  }
}

// Check if camera is available
export function isCameraAvailable(): boolean {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)
}

// Check if device uses touch/coarse pointer
export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(pointer: coarse)').matches
}
