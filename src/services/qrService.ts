import { supabase } from '@/lib/supabase'

export interface QRCodeData {
  member_id: string
  full_name: string
  new_p_no?: string
  timestamp?: number
  signature?: string
}

export interface QRValidationResult {
  success: boolean
  member?: {
    id: string
    full_name: string
    new_p_no?: string
    gender?: string
    designation?: string
    group_local?: string
  }
  error?: string
}

export class QRService {
  /**
   * Parse QR code data from string
   */
  static parseQRCode(qrData: string): QRCodeData | null {
    try {
      // Try to parse as JSON first
      const parsed = JSON.parse(qrData)
      
      // Validate required fields
      if (!parsed.member_id || !parsed.full_name) {
        throw new Error('Invalid QR code format: missing required fields')
      }
      
      return {
        member_id: parsed.member_id,
        full_name: parsed.full_name,
        new_p_no: parsed.new_p_no,
        timestamp: parsed.timestamp,
        signature: parsed.signature
      }
    } catch (error) {
      // If JSON parsing fails, check if it's a raw QR code stored in database
      // We'll handle this differently in validateQRCode
      console.log('QR code is not JSON format, checking as raw value')
      return null
    }
  }

  /**
   * Validate QR code against member data in database
   */
  static async validateQRCode(qrData: string): Promise<QRValidationResult> {
    // First try to parse as JSON format
    const parsedData = this.parseQRCode(qrData)
    
    if (parsedData) {
      // Handle JSON format QR codes
      return this.validateJSONQRCode(parsedData)
    } else {
      // Handle raw QR codes stored in database
      return this.validateRawQRCode(qrData)
    }
  }

  /**
   * Validate JSON format QR code
   */
  private static async validateJSONQRCode(parsedData: QRCodeData): Promise<QRValidationResult> {
    try {
      // Query member by ID and validate QR data
      const { data: member, error } = await supabase
        .from('sevadal_members')
        .select('id, full_name, new_p_no, gender, designation, group_local, status, qr_code')
        .eq('id', parsedData.member_id)
        .eq('status', 'Active')
        .single()

      if (error || !member) {
        return {
          success: false,
          error: 'Member not found or inactive'
        }
      }

      // Validate QR data matches member data
      if (member.full_name !== parsedData.full_name) {
        return {
          success: false,
          error: 'QR code does not match member data'
        }
      }

      // Validate new_p_no if present in QR
      if (parsedData.new_p_no && member.new_p_no !== parsedData.new_p_no) {
        return {
          success: false,
          error: 'Personal number does not match'
        }
      }

      // Check if QR code is stored in member record
      if (member.qr_code && member.qr_code !== JSON.stringify(parsedData)) {
        return {
          success: false,
          error: 'QR code does not match stored record'
        }
      }

      return {
        success: true,
        member: {
          id: member.id as string,
          full_name: member.full_name as string,
          new_p_no: member.new_p_no as string | undefined,
          gender: member.gender as string | undefined,
          designation: member.designation as string | undefined,
          group_local: member.group_local as string | undefined
        }
      }
    } catch (error) {
      console.error('Error validating JSON QR code:', error)
      return {
        success: false,
        error: 'Validation error'
      }
    }
  }

  /**
   * Validate raw QR code stored in database
   */
  private static async validateRawQRCode(qrData: string): Promise<QRValidationResult> {
    try {
      // Query member by qr_code field
      const { data: member, error } = await supabase
        .from('sevadal_members')
        .select('id, full_name, new_p_no, gender, designation, group_local, status, qr_code')
        .eq('qr_code', qrData)
        .eq('status', 'Active')
        .single()

      if (error || !member) {
        return {
          success: false,
          error: 'QR code not found or member inactive'
        }
      }

      return {
        success: true,
        member: {
          id: member.id as string,
          full_name: member.full_name as string,
          new_p_no: member.new_p_no as string | undefined,
          gender: member.gender as string | undefined,
          designation: member.designation as string | undefined,
          group_local: member.group_local as string | undefined
        }
      }
    } catch (error) {
      console.error('Error validating raw QR code:', error)
      return {
        success: false,
        error: 'Validation error'
      }
    }
  }

  /**
   * Update member's QR code in database
   */
  static async updateMemberQRCode(memberId: string, qrData: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase
        .from('sevadal_members')
        .update({ 
          qr_code: qrData,
          updated_at: new Date().toISOString()
        })
        .eq('id', memberId)

      if (error) {
        return {
          success: false,
          error: error.message
        }
      }

      return { success: true }
    } catch (error) {
      console.error('Error updating QR code:', error)
      return {
        success: false,
        error: 'Failed to update QR code'
      }
    }
  }

  /**
   * Generate QR code data for a member
   */
  static generateQRCodeData(member: {
    id: string
    full_name: string
    new_p_no?: string
  }): string {
    const qrData: QRCodeData = {
      member_id: member.id,
      full_name: member.full_name,
      new_p_no: member.new_p_no,
      timestamp: Date.now()
    }

    return JSON.stringify(qrData)
  }

  /**
   * Check if member already has QR code
   */
  static async hasQRCode(memberId: string): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('sevadal_members')
        .select('qr_code')
        .eq('id', memberId)
        .single()

      return !error && !!data?.qr_code
    } catch (error) {
      console.error('Error checking QR code:', error)
      return false
    }
  }
}
