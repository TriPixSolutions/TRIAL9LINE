'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { meetingSlots, meetingZone, torontoNow, validMeetingSlot, validPhone } from '@/lib/meeting-slots'

export function MeetingBooking() {
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [today, setToday] = useState('')
  const [timezone, setTimezone] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [confirmed, setConfirmed] = useState<{ type: string; phone: string }>()

  useEffect(() => {
    setToday(torontoNow().slice(0, 10))
    setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone)
  }, [])

  async function book(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const data = Object.fromEntries(new FormData(event.currentTarget))
    const phone = String(data.phone)
    if (!validMeetingSlot(date, time) || !validPhone(phone)) {
      setError('Enter a valid phone number and choose a future weekday time.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/schedule-meeting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const result = await response.json()
      if (!response.ok || !result.success) {
        setError(result.error || 'We couldn’t book your meeting. Please try again.')
        return
      }
      setConfirmed({ type: String(data.type), phone })
    } catch {
      setError('We couldn’t book your meeting. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return <section id="schedule-meeting" className="studio-container meeting-booking">
    <div>
      <h2>Schedule a Discovery Meeting</h2>
      <p>30-minute meetings, Monday to Friday, 9 am to 5 pm Toronto time.</p>
      <h3>Speak with us directly</h3>
      <a className="direct-call" href="tel:+12896236463">+1 (289) 623-6463</a>
    </div>
    {confirmed ? <div className="form-status" role="status">
      <h3>Meeting booked</h3>
      <p>{date} at {time} ({meetingZone}) · {confirmed.type}</p>
      <p>Your phone number: {confirmed.phone}</p>
    </div> : <form onSubmit={book} aria-busy={busy}>
      <fieldset disabled={busy} className="form-fields">
        <legend>Times in {meetingZone}{timezone && ` · Your timezone: ${timezone}`}</legend>
        <div className="form-field"><label htmlFor="meeting-date">Date</label><input id="meeting-date" type="date" name="date" required min={today || undefined} value={date} onChange={event => {
          const selected = event.target.value
          const available = !selected || meetingSlots.some(slot => validMeetingSlot(selected, slot))
          event.target.setCustomValidity(available ? '' : 'Choose a weekday with a future time slot.')
          setError(available ? '' : 'Choose a weekday with a future time slot.')
          setDate(selected)
          setTime('')
        }} /></div>
        <div className="form-field"><label htmlFor="meeting-time">Time</label><select id="meeting-time" name="time" required value={time} onChange={event => setTime(event.target.value)}>
          <option value="">Choose a time</option>
          {meetingSlots.filter(slot => validMeetingSlot(date, slot)).map(slot => <option key={slot}>{slot}</option>)}
        </select></div>
        <div className="form-field"><label htmlFor="meeting-name">Full name</label><input id="meeting-name" name="fullName" autoComplete="name" required minLength={2} maxLength={200} /></div>
        <div className="form-field"><label htmlFor="meeting-email">Email address</label><input id="meeting-email" name="email" autoComplete="email" type="email" required maxLength={254} /></div>
        <div className="form-field"><label htmlFor="meeting-phone">Phone number</label><input id="meeting-phone" name="phone" autoComplete="tel" type="tel" required maxLength={40} /></div>
        <div className="form-field"><label htmlFor="meeting-type">Meeting type</label><select id="meeting-type" name="type"><option>Phone Call</option><option>Video Call</option></select></div>
        <div className="form-field full"><label htmlFor="meeting-notes">Project or audit notes (optional)</label><textarea id="meeting-notes" name="notes" rows={3} maxLength={2000} /></div>
        <div hidden><input name="_hp_website" tabIndex={-1} autoComplete="off" /></div>
      </fieldset>
      {error && <p className="field-error" role="alert">{error}</p>}
      <button className="studio-action form-submit" type="submit" disabled={busy}>{busy ? 'Booking…' : 'Book Discovery Meeting'}</button>
      <p className="audit-privacy">See our <a href="/privacy">Privacy Policy</a>.</p>
    </form>}
  </section>
}
