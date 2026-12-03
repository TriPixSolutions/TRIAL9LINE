import { NextRequest } from 'next/server'
import { POST as submitInquiry } from '../inquiries/route'
import { validPhone } from '@/lib/meeting-slots'

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null)
  if (typeof body?.phone !== 'string' || !validPhone(body.phone)) {
    return Response.json({ error: 'Enter a valid phone number.' }, { status: 400 })
  }
  return submitInquiry(new NextRequest(request.url, {
    method: 'POST',
    headers: request.headers,
    body: JSON.stringify({
      ...body,
      businessName: 'Free audit request',
      serviceInterest: 'not-sure',
      message: 'Free audit request from the website popup.',
      privacyAcknowledged: true,
    }),
  }))
}
