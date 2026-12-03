import type { NextRequest } from 'next/server'
import { submitInquiry } from '@/lib/submit-inquiry'

export function POST(request: NextRequest) {
  return submitInquiry(request)
}
