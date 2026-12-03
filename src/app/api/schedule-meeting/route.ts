import { NextRequest } from 'next/server'
import { z } from 'zod'
import { meetingZone, validMeetingSlot, validPhone } from '@/lib/meeting-slots'
import { submitInquiry } from '@/lib/submit-inquiry'

const booking = z.object({
  fullName: z.string().trim().min(2).max(200),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(40).refine(validPhone),
  date: z.string(),
  time: z.string(),
  type: z.enum(['Phone Call', 'Video Call']),
  notes: z.string().trim().max(2000),
  _hp_website: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const result = booking.safeParse(await request.json().catch(() => null))
  if (!result.success || !validMeetingSlot(result.data.date, result.data.time)) {
    return Response.json({ error: 'Enter valid contact details and choose a future weekday time.' }, { status: 400 })
  }
  const { date, time, type, notes, ...contact } = result.data
  return submitInquiry(new NextRequest(request.url, {
    method: 'POST',
    headers: request.headers,
    body: JSON.stringify({
      ...contact,
      businessName: 'Discovery meeting',
      serviceInterest: 'not-sure',
      message: `${type}\n${date} at ${time} (${meetingZone})\nNotes: ${notes || 'None'}`,
      privacyAcknowledged: true,
    }),
  }), `${date}T${time}`)
}
