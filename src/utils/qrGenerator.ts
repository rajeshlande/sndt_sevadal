// Simple QR Code Generator for Testing
// This creates demo QR codes for testing the scanner

export function generateTestQRCode(memberData: any): string {
  // Create a simple JSON string with member data
  const qrData = {
    type: 'member',
    id: memberData.id || 'test-member-id',
    qr_code: memberData.qr_code || 'test-qr-code-' + Date.now(),
    full_name: memberData.full_name || 'Test Member',
    new_p_no: memberData.new_p_no || 'TEST001',
    timestamp: new Date().toISOString()
  }
  
  return JSON.stringify(qrData)
}

export function generateCardQRCode(cardData: any): string {
  // Create a simple JSON string with card data
  const qrData = {
    type: 'card',
    id: cardData.id || 'test-card-id',
    card_number: cardData.card_number || 'TEST001',
    qr_code: cardData.qr_code || 'test-card-qr-' + Date.now(),
    member_id: cardData.member_id || 'test-member-id',
    timestamp: new Date().toISOString()
  }
  
  return JSON.stringify(qrData)
}

// Parse QR code data back to object
export function parseQRCode(qrString: string): any {
  try {
    return JSON.parse(qrString)
  } catch (error) {
    // If it's not JSON, return as string
    return { data: qrString, type: 'raw' }
  }
}
