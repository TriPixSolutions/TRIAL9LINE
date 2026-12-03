import type { Metadata } from 'next'
import { ContactForm } from '@/components/public/ContactForm'
import { seoMetadata } from '@/lib/seo'
export const metadata: Metadata = seoMetadata({ title: 'Contact a Creative Agency in Toronto', description: 'Contact Trail9ine Media in Toronto for video production, content creation, food photography, branding, social media and digital marketing projects.', path: '/contact' })
export default async function ContactPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams
  return <section className="studio-container contact-grid contact-simple">
    <div className="contact-intro">
      <h1>Contact us</h1>
      <p>Let’s talk about what you need.</p>
      <a className="direct-call" href="tel:+12896236463">Call +1 (289) 623-6463</a>
    </div>
    <div id="schedule-meeting"><ContactForm key={service || 'default'} initialService={service} /></div>
  </section>
}
