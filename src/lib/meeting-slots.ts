export const meetingZone = 'America/Toronto'
export const meetingSlots = Array.from({ length: 16 }, (_, index) =>
  `${String(9 + Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '30' : '00'}`)

export function validPhone(phone: string) {
  return /^\+?[\d ().-]+$/.test(phone.trim()) && /^\d{7,15}$/.test(phone.replace(/\D/g, ''))
}

export function torontoNow(now = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: meetingZone, dateStyle: 'short', timeStyle: 'short',
  }).format(now)
}

export function validMeetingSlot(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !meetingSlots.includes(time)) return false
  const day = new Date(date + 'T00:00:00Z')
  return !isNaN(day.getTime()) && day.toISOString().slice(0, 10) === date &&
    day.getUTCDay() > 0 && day.getUTCDay() < 6 && `${date} ${time}` > torontoNow()
}
