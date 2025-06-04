import { isPast, isToday, isFuture } from 'date-fns'

export const getEventCategory = (date: string): 'ongoing' | 'upcoming' | 'past' => {
  const eventDate = new Date(date)
  
  if (isPast(eventDate) && !isToday(eventDate)) {
    return 'past'
  } else if (isToday(eventDate)) {
    return 'ongoing'
  } else {
    return 'upcoming'
  }
} 