import React from 'react'
import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from '@react-email/components'
import type { TemplateEntry } from './registry'

export interface NewsletterDispatchSection {
  heading: string
  body: string
  image?: string
  caption?: string
}

export interface NewsletterDispatchProps {
  kicker?: string
  categoryLabel?: string
  headline?: string
  subtitle?: string
  summary?: string
  dateLabel?: string
  readTime?: string
  highlightLabel?: string
  highlightValue?: string
  heroImage?: string
  heroCaption?: string
  sections?: NewsletterDispatchSection[]
  galleryImages?: { src: string; caption?: string }[]
  approvalMode?: boolean
  ctaLabel?: string
  ctaUrl?: string
}

export const NewsletterDispatchEmail = ({
  kicker = 'VIET AI INSTITUTIONAL BRIEF',
  categoryLabel = 'AI Systems & Markets',
  headline = 'VIET AI Quantitative & Global Liquidity Briefing',
  subtitle = 'Daily Institutional Strategy & Treasury Report',
  summary = '',
  dateLabel = new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }),
  readTime = '6 min read',
  highlightLabel = 'Featured Desk Metric',
  highlightValue = '99.98%',
  heroImage,
  heroCaption,
  sections = [],
  approvalMode = false,
  ctaLabel = 'Open Platform Dashboard',
  ctaUrl = 'https://vietai.dev/dashboard',
}: NewsletterDispatchProps) => {
  let figureIndex = heroImage ? 1 : 0

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`${headline} — ${summary || subtitle}`.slice(0, 140)}</Preview>
      <Body style={canvas}>
        <Container style={sheet}>
          {/* Classic Editorial Publication Masthead */}
          <Section style={masthead}>
            <Row>
              <Column style={{ width: '58%', verticalAlign: 'middle' }}>
                <Text style={wordmark}>VIET AI</Text>
                <Text style={deskSub}>{kicker}</Text>
              </Column>
              <Column style={{ width: '42%', textAlign: 'right', verticalAlign: 'middle' }}>
                <Text style={editionMeta}>
                  {dateLabel}
                  <br />
                  {readTime}
                </Text>
              </Column>
            </Row>
          </Section>

          {/* Optional Admin Review Banner */}
          {approvalMode ? (
            <Section style={approvalBanner}>
              <Text style={approvalText}>
                <strong>ADMIN APPROVAL REQUIRED:</strong> This edition is queued in{' '}
                <strong>Pending Approval</strong>. Review copy and visuals below before approving for member distribution.
              </Text>
            </Section>
          ) : null}

          {/* Headline, Deck & Key Desk Figure */}
          <Section style={headerBlock}>
            <Text style={categoryKicker}>{categoryLabel}</Text>
            <Heading as="h1" style={h1}>
              {headline}
            </Heading>
            {subtitle ? <Text style={deckSubtitle}>{subtitle}</Text> : null}
            {summary ? <Text style={leadText}>{summary}</Text> : null}

            <Section style={kpiBox}>
              <Row>
                <Column style={{ width: '58%', verticalAlign: 'middle' }}>
                  <Text style={kpiLabel}>{highlightLabel}</Text>
                </Column>
                <Column style={{ width: '42%', textAlign: 'right', verticalAlign: 'middle' }}>
                  <Text style={kpiValue}>{highlightValue}</Text>
                </Column>
              </Row>
            </Section>
          </Section>

          {/* Compact Lead Editorial Photograph (Strictly Proportioned) */}
          {heroImage ? (
            <Section style={figureWrap}>
              <Img
                src={heroImage}
                alt={headline}
                width="536"
                height="200"
                style={heroImgStyle}
              />
              <Text style={figureCaption}>
                Fig. 1 — {heroCaption || headline}
              </Text>
            </Section>
          ) : null}

          {/* Clean Long-Form Editorial Sections (Max 2 Compact Inline Figures) */}
          {sections.map((sec, idx) => {
            const paragraphs = sec.body
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean)

            const showImage = Boolean(sec.image)
            const currentFigNum = showImage ? ++figureIndex : 0

            return (
              <Section key={idx} style={sectionBlock}>
                <Hr style={rule} />
                <Heading as="h2" style={h2}>
                  {sec.heading}
                </Heading>
                {paragraphs.map((para, pIdx) => (
                  <Text key={pIdx} style={bodyText}>
                    {para}
                  </Text>
                ))}
                {showImage && sec.image ? (
                  <Section style={inlineFigureWrap}>
                    <Img
                      src={sec.image}
                      alt={sec.heading}
                      width="536"
                      height="168"
                      style={inlineImgStyle}
                    />
                    {sec.caption ? (
                      <Text style={figureCaption}>
                        Fig. {currentFigNum} — {sec.caption}
                      </Text>
                    ) : null}
                  </Section>
                ) : null}
              </Section>
            )
          })}

          {/* Understated Executive Action */}
          <Section style={ctaSection}>
            <Hr style={rule} />
            <Section style={{ paddingTop: '22px' }}>
              <Button href={ctaUrl} style={ctaButton}>
                {ctaLabel}
              </Button>
            </Section>
          </Section>

          {/* Quiet Institutional Footer */}
          <Section style={footerSection}>
            <Text style={footerText}>
              VIET AI Institutional Research &amp; Wealth Advisory ·{' '}
              <Link href="mailto:support@vietai.dev" style={{ color: '#0f172a', textDecoration: 'underline' }}>
                support@vietai.dev
              </Link>
              <br />
              © {new Date().getFullYear()} VIET AI. Digital assets and algorithmic mandates carry investment risk.
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export const template = {
  component: NewsletterDispatchEmail,
  subject: (d: Record<string, any>) =>
    d.approvalMode
      ? `[Admin Review] ${d.headline || 'VIET AI Institutional Brief'}`
      : d.headline || 'VIET AI Institutional Brief',
  displayName: 'Executive Editorial Newsletter',
  previewData: {
    kicker: 'VIET AI QUANTITATIVE DISPATCH',
    categoryLabel: 'AI Systems & Execution',
    headline: 'VIET AI Neural Engine v4.8 Expands Cross-Venue Liquidity Capture',
    subtitle: 'Daily Quantitative Intelligence & Execution Research',
    summary:
      'Algorithmic execution latency upgrades lifted net fill precision across 14 spot, commodity, and derivative liquidity venues.',
    highlightLabel: '24h Execution Uptime',
    highlightValue: '99.98%',
    heroImage:
      'https://plus.unsplash.com/premium_photo-1764705618971-bf125023ac6e?auto=format&fit=crop&w=960&h=400&q=80',
    heroCaption: 'High-throughput AI server aisle executing quantitative inference and order routing.',
    sections: [
      {
        heading: '01. Cross-Venue Execution Upgrades',
        body: 'Latency compression across London and New York market overlap windows improved automated order fill precision across all active accounts.',
      },
      {
        heading: '02. Risk Calibration & Liquidity Depth',
        body: 'Co-located telemetry pipelines monitor realized spread dispersion across major currency and commodity benchmarks.',
        image:
          'https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=960&h=400&q=80',
        caption: 'Real-time BTC/USD candlestick depth monitored across global liquidity venues.',
      },
    ],
    ctaLabel: 'Review & Approve in Admin',
    ctaUrl: 'https://vietai.dev/admin',
  },
} satisfies TemplateEntry

const canvas = {
  backgroundColor: '#f4f4f1',
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  color: '#18181b',
  padding: '28px 12px',
}

const sheet = {
  maxWidth: '600px',
  backgroundColor: '#ffffff',
  borderTop: '4px solid #18181b',
  borderRight: '1px solid #e4e4e7',
  borderBottom: '1px solid #e4e4e7',
  borderLeft: '1px solid #e4e4e7',
  borderRadius: '4px',
  overflow: 'hidden',
}

const masthead = {
  padding: '20px 32px 16px',
  borderBottom: '1px solid #e4e4e7',
  backgroundColor: '#ffffff',
}

const wordmark = {
  margin: '0 0 2px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '20px',
  lineHeight: '24px',
  fontWeight: 700,
  letterSpacing: '0.06em',
  color: '#09090b',
}

const deskSub = {
  margin: 0,
  fontSize: '10px',
  lineHeight: '14px',
  fontWeight: 600,
  letterSpacing: '0.14em',
  textTransform: 'uppercase' as const,
  color: '#71717a',
}

const editionMeta = {
  margin: 0,
  fontSize: '11px',
  lineHeight: '16px',
  color: '#71717a',
}

const approvalBanner = {
  backgroundColor: '#fefce8',
  borderBottom: '1px solid #fde047',
  padding: '12px 32px',
}

const approvalText = {
  margin: 0,
  fontSize: '12px',
  lineHeight: '18px',
  color: '#854d0e',
}

const headerBlock = {
  padding: '26px 32px 14px',
}

const categoryKicker = {
  margin: '0 0 8px',
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '0.12em',
  textTransform: 'uppercase' as const,
  color: '#1d4ed8',
}

const h1 = {
  margin: '0 0 10px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '25px',
  lineHeight: '32px',
  fontWeight: 700,
  color: '#09090b',
  letterSpacing: '-0.015em',
}

const deckSubtitle = {
  margin: '0 0 14px',
  fontSize: '13px',
  lineHeight: '19px',
  color: '#71717a',
}

const leadText = {
  margin: '0 0 18px',
  fontSize: '15px',
  lineHeight: '24px',
  color: '#27272a',
}

const kpiBox = {
  backgroundColor: '#fafaf9',
  border: '1px solid #e4e4e7',
  borderRadius: '4px',
  padding: '12px 16px',
}

const kpiLabel = {
  margin: 0,
  fontSize: '11px',
  fontWeight: 600,
  letterSpacing: '0.08em',
  textTransform: 'uppercase' as const,
  color: '#52525b',
}

const kpiValue = {
  margin: 0,
  fontSize: '18px',
  fontWeight: 700,
  color: '#047857',
  fontVariantNumeric: 'tabular-nums',
}

const figureWrap = {
  padding: '8px 32px 18px',
}

const heroImgStyle = {
  display: 'block',
  width: '100%',
  maxWidth: '536px',
  height: '200px',
  maxHeight: '200px',
  objectFit: 'cover' as const,
  borderRadius: '4px',
  border: '1px solid #e4e4e7',
}

const inlineFigureWrap = {
  margin: '16px 0 4px',
}

const inlineImgStyle = {
  display: 'block',
  width: '100%',
  maxWidth: '536px',
  height: '168px',
  maxHeight: '168px',
  objectFit: 'cover' as const,
  borderRadius: '4px',
  border: '1px solid #e4e4e7',
}

const figureCaption = {
  margin: '7px 0 0',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontStyle: 'italic' as const,
  fontSize: '11px',
  lineHeight: '16px',
  color: '#71717a',
}

const sectionBlock = {
  padding: '4px 32px 16px',
}

const rule = {
  borderColor: '#e4e4e7',
  margin: '0 0 18px',
}

const h2 = {
  margin: '0 0 10px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '17px',
  lineHeight: '24px',
  fontWeight: 700,
  color: '#09090b',
}

const bodyText = {
  margin: '0 0 12px',
  fontSize: '14.5px',
  lineHeight: '24px',
  color: '#27272a',
}

const ctaSection = {
  padding: '4px 32px 26px',
  textAlign: 'center' as const,
}

const ctaButton = {
  backgroundColor: '#18181b',
  color: '#ffffff',
  borderRadius: '4px',
  padding: '12px 28px',
  fontSize: '13px',
  fontWeight: 600,
  letterSpacing: '0.02em',
  textDecoration: 'none',
  display: 'inline-block',
}

const footerSection = {
  padding: '18px 32px',
  backgroundColor: '#fafaf9',
  borderTop: '1px solid #e4e4e7',
}

const footerText = {
  margin: 0,
  fontSize: '11px',
  lineHeight: '18px',
  color: '#71717a',
  textAlign: 'center' as const,
}
