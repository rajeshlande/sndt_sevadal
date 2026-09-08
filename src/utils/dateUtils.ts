/**
 * @docs All report dates use Asia Kolkata IST
 * formatDateIST and getDateRangeForFilter return YYYY-MM-DD in IST for RPC params and Excel/CSV
 * filenames. Fixes dateRange.split TypeError when Date objects were passed (v0.4.8).
 * @date 2026-03-16
 * @tags dates, ist, attendance-report
 */
import { format, parseISO, isValid, isDate } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'

// Type for valid date input
type DateInput = Date | string | null | undefined

// Helper to safely parse a date
const safeParseDate = (date: DateInput): Date | null => {
  try {
    if (!date) return null
    
    let parsedDate: Date
    if (isDate(date)) {
      parsedDate = date
    } else if (typeof date === 'string') {
      // Try parsing ISO string first
      parsedDate = parseISO(date)
      if (!isValid(parsedDate)) {
        // If ISO parsing fails, try parsing as local date
        parsedDate = new Date(date)
      }
    } else {
      return null
    }

    return isValid(parsedDate) && !isNaN(parsedDate.getTime()) ? parsedDate : null
  } catch (error) {
    console.warn('Error parsing date:', error)
    return null
  }
}

// Convert date to IST timezone and return yyyy-mm-dd string
export const toISTDateString = (date: DateInput): string => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to toISTDateString:', date)
      return ''
    }
    return format(toZonedTime(parsedDate, 'Asia/Kolkata'), 'yyyy-MM-dd')
  } catch (error) {
    console.error('Error in toISTDateString:', error)
    return ''
  }
}

// Get today's date in IST timezone as yyyy-mm-dd string
export const getTodayIST = (): string => {
  return toISTDateString(new Date())
}

// Format date to dd-MMM-yyyy in IST timezone
export const formatEventDate = (date: DateInput): string => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to formatEventDate:', date)
      return ''
    }
    return format(toZonedTime(parsedDate, 'Asia/Kolkata'), 'dd-MMM-yyyy')
  } catch (error) {
    console.error('Error in formatEventDate:', error)
    return ''
  }
}

// Compare two dates in IST timezone
export const compareDatesIST = (date1: DateInput, date2: DateInput): number => {
  try {
    const d1 = toISTDateString(date1)
    const d2 = toISTDateString(date2)
    if (!d1 || !d2) return 0
    return d1.localeCompare(d2)
  } catch (error) {
    console.error('Error in compareDatesIST:', error)
    return 0
  }
}

export const toIST = (date: DateInput): Date => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to toIST:', date)
      return new Date()
    }
    return toZonedTime(parsedDate, 'Asia/Kolkata')
  } catch (error) {
    console.error('Error in toIST:', error)
    return new Date()
  }
}

export const isToday = (date: DateInput): boolean => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to isToday:', date)
      return false
    }

    const today = new Date()
    const compareDate = toIST(parsedDate)
    
    return (
      compareDate.getDate() === today.getDate() &&
      compareDate.getMonth() === today.getMonth() &&
      compareDate.getFullYear() === today.getFullYear()
    )
  } catch (error) {
    console.error('Error in isToday:', error)
    return false
  }
}

export const getEventCategory = (date: DateInput): 'ongoing' | 'upcoming' | 'past' => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to getEventCategory:', date)
      return 'past'
    }

    const today = new Date()
    const eventDate = toIST(parsedDate)

    if (isToday(eventDate)) {
      return 'ongoing'
    }

    return eventDate > today ? 'upcoming' : 'past'
  } catch (error) {
    console.error('Error in getEventCategory:', error)
    return 'past'
  }
}

export const formatDate = (date: DateInput): string => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to formatDate:', date)
      return ''
    }
    return format(parsedDate, 'dd/MM/yyyy')
  } catch (error) {
    console.error('Error in formatDate:', error)
    return ''
  }
}

export const formatDateTime = (date: DateInput): string => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to formatDateTime:', date)
      return ''
    }
    return format(parsedDate, 'dd/MM/yyyy HH:mm')
  } catch (error) {
    console.error('Error in formatDateTime:', error)
    return ''
  }
}

export const formatDateIST = (date: DateInput): string => {
  try {
    if (!date) return ''
    const d = new Date(date)
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(d)
  } catch (error) {
    console.error('Error in formatDateIST:', error)
    return ''
  }
}

export const formatTime = (date: DateInput): string => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to formatTime:', date)
      return ''
    }
    return format(parsedDate, 'HH:mm')
  } catch (error) {
    console.error('Error in formatTime:', error)
    return ''
  }
}

export const formatDateForInput = (date: DateInput): string => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to formatDateForInput:', date)
      return ''
    }
    return format(parsedDate, 'yyyy-MM-dd')
  } catch (error) {
    console.error('Error in formatDateForInput:', error)
    return ''
  }
}

export const formatDateTimeForInput = (date: DateInput): string => {
  try {
    const parsedDate = safeParseDate(date)
    if (!parsedDate) {
      console.warn('Invalid date provided to formatDateTimeForInput:', date)
      return ''
    }
    return format(parsedDate, "yyyy-MM-dd'T'HH:mm")
  } catch (error) {
    console.error('Error in formatDateTimeForInput:', error)
    return ''
  }
}

export const getDateRangeForFilter = (
  type: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'custom',
  selectedQuarter?: number,
  selectedYear?: number
): { start: string; end: string } => {
  const now = new Date()
  const year = selectedYear || now.getFullYear()
  const month = now.getMonth()

  switch (type) {
    case 'monthly':
      return {
        start: formatDateIST(new Date(year, month, 1)),
        end: formatDateIST(new Date(year, month + 1, 0))
      }
    case 'quarterly':
      // Use selected quarter if provided, otherwise calculate from current month
      const quarter = selectedQuarter || Math.floor(month / 3) + 1
      const startMonth = (quarter - 1) * 3 // 0 for Q1, 3 for Q2, 6 for Q3, 9 for Q4
      return {
        start: formatDateIST(new Date(year, startMonth, 1)),
        end: formatDateIST(new Date(year, startMonth + 3, 0))
      }
    case 'semi-annual':
      const halfYear = Math.floor(month / 6) + 1
      const halfYearStart = new Date(year, (halfYear - 1) * 6, 1)
      return {
        start: formatDateIST(halfYearStart),
        end: formatDateIST(new Date(year, (halfYear - 1) * 6 + 6, 0))
      }
    case 'annual':
      return {
        start: formatDateIST(new Date(year, 0, 1)),
        end: formatDateIST(new Date(year, 11, 31))
      }
    default:
      return {
        start: formatDateIST(new Date(year, month, 1)),
        end: formatDateIST(new Date(year, month + 1, 0))
      }
  }
}

export const formatDateForDisplay = (date: string): string => {
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short'
  })
}

export function normalizeDate(date: string | Date | number): Date {
  return new Date(date)
}

export const getAttendanceColor = (percentage: number): string => {
  if (percentage >= 75) return 'success'
  if (percentage >= 50) return 'warning'
  return 'error'
} 