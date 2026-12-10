import React from 'react'
import { Body, Button, Container, Head, Heading, Html, Link, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'
import { emailContentTitle } from '../email-presentation'

interface Row { label: string; value: string }
interface Props {
  name?: string
  title?: string
  showSubject?: boolean
  message?: string
  rows?: Row[]
  ctaLabel?: string
  ctaUrl?: string
}

/** Matches the admin email preview (header band, card body, help footer). */
const Email = ({ name, title, showSubject = true, message, rows, ctaLabel, ctaUrl }: Props) => {
  const paras = (message || '').split(/\n{2,}/).filter(Boolean)
  const contentTitle = emailContentTitle(title || 'Account update', showSubject)
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{showSubject ? title || 'Account update from VietAi' : message || 'Account update from VietAi'}</Preview>
      <Body style={main}>
        <Container style={card}>
          <Section style={header}>
            <Text style={brand}>VietAi</Text>
            <Text style={tagline}>AI-powered trading &amp; investing</Text>
          </Section>
          <Section style={content}>
            {contentTitle && <Heading style={h1}>{contentTitle}</Heading>}
            <Text style={intro}>{name ? `Hi ${name},` : 'Hi there,'}</Text>
            {paras.map((p, i) => (
              <Text key={i} style={text}>
                {p.split('\n').map((line, j) => (<React.Fragment key={j}>{j > 0 ? <br /> : null}{line}</React.Fragment>))}
              </Text>
            ))}
            {rows && rows.length > 0 ? (
              <Section style={box}>
                {rows.map((r, i) => (
                  <Text key={i} style={row}><span style={label}>{r.label}: </span><strong>{r.value}</strong></Text>
                ))}
              </Section>
            ) : null}
            {ctaUrl ? <Section style={{ marginTop: '24px' }}><Button href={ctaUrl} style={button}>{ctaLabel || 'Open VietAi'}</Button></Section> : null}
          </Section>
          <Section style={foot}>
            <Text style={footer}>
              Need help? Contact <Link href="mailto:support@vietai.dev" style={{ color: '#2563eb' }}>support@vietai.dev</Link>.<br />
              © {new Date().getFullYear()} VietAi. Trading involves risk.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => d.title || 'Account update — VietAi',
  displayName: 'Account notification',
  previewData: {
    name: 'Jane', title: 'Deposit approved', message: 'Your deposit has been confirmed and added to your balance.',
    rows: [{ label: 'Amount', value: '$500.00' }, { label: 'Fee', value: '$5.00' }],
    ctaLabel: 'View transactions', ctaUrl: 'https://vietai.dev/wallet',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Inter, Segoe UI, Arial, sans-serif', color: '#0f172a', padding: '32px 12px' }
const card = { maxWidth: '560px', borderRadius: '16px', overflow: 'hidden', border: '1px solid #e2e8f0' }
const header = { backgroundColor: '#2563eb', backgroundImage: 'linear-gradient(135deg,#2563eb,#0ea5e9)', padding: '24px 28px' }
const brand = { fontSize: '20px', fontWeight: 700, color: '#ffffff', margin: 0 }
const tagline = { fontSize: '12px', color: '#dbeafe', margin: '2px 0 0' }
const content = { padding: '28px' }
const h1 = { margin: '0 0 8px', fontSize: '20px', fontWeight: 700, color: '#0f172a' }
const intro = { margin: '0 0 18px', fontSize: '14px', lineHeight: '22px', color: '#475569' }
const text = { margin: '0 0 14px', fontSize: '14px', lineHeight: '22px', color: '#334155' }
const box = { backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '10px 14px' }
const row = { color: '#0f172a', fontSize: '14px', margin: '4px 0' }
const label = { color: '#64748b' }
const button = { backgroundColor: '#2563eb', color: '#ffffff', borderRadius: '10px', padding: '12px 22px', fontSize: '14px', fontWeight: 600, textDecoration: 'none' }
const foot = { padding: '20px 28px', backgroundColor: '#f8fafc' }
const footer = { fontSize: '12px', color: '#64748b', lineHeight: '18px', margin: 0 }
