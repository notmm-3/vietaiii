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
import type {
  NewsletterFeaturedStory,
  NewsletterInsightsBlock,
  NewsletterInvestingGuide,
  NewsletterMarketCard,
  NewsletterMarketOverview,
  NewsletterNewsStory,
} from '../newsletter-assets'

export interface NewsletterDispatchSection {
  heading: string
  body: string
  image?: string
  caption?: string
}

export interface NewsletterDispatchProps {
  kicker?: string
  categoryLabel?: string
  editionNumber?: string
  headline?: string
  subtitle?: string
  summary?: string
  dateLabel?: string
  readTime?: string
  highlightLabel?: string
  highlightValue?: string
  heroImage?: string
  heroCaption?: string
  marketOverview?: NewsletterMarketOverview
  featuredStory?: NewsletterFeaturedStory
  investingGuide?: NewsletterInvestingGuide
  cryptoNews?: NewsletterNewsStory[]
  stockNews?: NewsletterNewsStory[]
  investingInsights?: NewsletterInsightsBlock
  economyNews?: NewsletterNewsStory[]
  sections?: NewsletterDispatchSection[]
  approvalMode?: boolean
  readOnlineUrl?: string
  websiteUrl?: string
  archiveUrl?: string
  privacyUrl?: string
  unsubscribeUrl?: string
  trackingPixelUrl?: string
  ctaLabel?: string
  ctaUrl?: string
}

function renderStoryRows(stories: NewsletterNewsStory[], sectionTitle: string, accentColor: string) {
  if (!stories || stories.length === 0) return null
  return (
    <Section style={blockWrap}>
      <Hr style={hairRule} />
      <Text style={{ ...deskEyebrow, color: accentColor }}>{sectionTitle}</Text>
      {stories.slice(0, 5).map((story, idx) => (
        <Section
          key={idx}
          style={{
            paddingTop: idx === 0 ? '6px' : '14px',
            paddingBottom: '14px',
            borderBottom: idx < stories.slice(0, 5).length - 1 ? '1px solid #ecece8' : 'none',
          }}
        >
          <Row>
            <Column style={{ width: '74%', paddingRight: '14px', verticalAlign: 'top' }}>
              <Text style={storyMeta}>
                {story.source}
                {story.tag ? ` · ${story.tag}` : ''}
              </Text>
              <Link href={story.url} style={storyHeadlineLink}>
                {story.title}
              </Link>
              <Text style={storySummary}>{story.summary}</Text>
              <Link href={story.url} style={readMoreLink}>
                Read More →
              </Link>
            </Column>
            {story.image ? (
              <Column style={{ width: '26%', verticalAlign: 'top', textAlign: 'right' }}>
                <Link href={story.url}>
                  <Img
                    src={story.image}
                    alt={story.title}
                    width="124"
                    height="82"
                    style={thumbImgStyle}
                  />
                </Link>
              </Column>
            ) : null}
          </Row>
        </Section>
      ))}
    </Section>
  )
}

function renderMarketCard(card: NewsletterMarketCard) {
  const isUp = card.change24h >= 0
  const deltaColor = isUp ? '#047857' : '#b91c1c'
  const sign = isUp ? '+' : ''
  const barWidth = `${Math.max(16, Math.min(100, card.strengthPct || 50))}%`
  return (
    <Section style={marketCardBox}>
      <Row>
        <Column style={{ width: '60%', verticalAlign: 'top' }}>
          <Text style={marketSymbol}>{card.symbol}</Text>
          <Text style={marketName}>{card.name}</Text>
        </Column>
        <Column style={{ width: '40%', textAlign: 'right', verticalAlign: 'top' }}>
          <Text style={marketPrice}>{card.price}</Text>
          <Text style={{ ...marketDelta, color: deltaColor }}>
            {sign}
            {card.change24h.toFixed(2)}%
          </Text>
        </Column>
      </Row>
      <Section style={barTrack}>
        <Section
          style={{
            height: '3px',
            width: barWidth,
            backgroundColor: deltaColor,
            borderRadius: '2px',
          }}
        />
      </Section>
    </Section>
  )
}

export const NewsletterDispatchEmail = ({
  kicker = 'VIET AI MARKETS & INTELLIGENCE',
  categoryLabel = 'Daily Financial Briefing',
  editionNumber,
  headline = 'Global Equities, Digital Assets & Macro Liquidity Briefing',
  subtitle = 'Daily Financial Markets, Crypto, Technology & Economic Coverage',
  summary = '',
  dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }),
  readTime = '5 min read',
  highlightLabel = 'Market Desk Snapshot',
  highlightValue = '',
  heroImage,
  heroCaption,
  marketOverview,
  featuredStory,
  investingGuide,
  cryptoNews = [],
  stockNews = [],
  investingInsights,
  economyNews = [],
  sections = [],
  approvalMode = false,
  readOnlineUrl = 'https://vietai.dev/newsletter',
  websiteUrl = 'https://vietai.dev',
  archiveUrl = 'https://vietai.dev/newsletter',
  privacyUrl = 'https://vietai.dev/privacy',
  unsubscribeUrl = 'https://vietai.dev/newsletter?unsubscribe=manage',
  trackingPixelUrl,
  ctaLabel = 'Read Full Edition Online',
  ctaUrl = 'https://vietai.dev/newsletter',
}: NewsletterDispatchProps) => {
  const hasStructuredBriefing =
    Boolean(marketOverview?.cards?.length) ||
    Boolean(featuredStory) ||
    cryptoNews.length > 0 ||
    stockNews.length > 0 ||
    economyNews.length > 0

  const marketPairs: [NewsletterMarketCard, NewsletterMarketCard | undefined][] = []
  if (marketOverview?.cards) {
    for (let i = 0; i < marketOverview.cards.length; i += 2) {
      marketPairs.push([marketOverview.cards[i]!, marketOverview.cards[i + 1]])
    }
  }

  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>{`${headline} — ${summary || subtitle}`.slice(0, 145)}</Preview>
      <Body style={canvas}>
        <Container style={sheet}>
          {/* A. PUBLICATION HEADER */}
          <Section style={masthead}>
            <Row>
              <Column style={{ width: '58%', verticalAlign: 'middle' }}>
                <Link href={websiteUrl} style={wordmarkLink}>
                  VIET AI
                </Link>
                <Text style={deskSub}>
                  {kicker}
                  {editionNumber ? ` · ${editionNumber}` : ''}
                </Text>
              </Column>
              <Column style={{ width: '42%', textAlign: 'right', verticalAlign: 'middle' }}>
                <Text style={editionMeta}>
                  {dateLabel} · {readTime}
                </Text>
                <Link href={readOnlineUrl} style={readOnlineLink}>
                  Read Online →
                </Link>
              </Column>
            </Row>
          </Section>

          {/* Optional Admin Review Banner */}
          {approvalMode ? (
            <Section style={approvalBanner}>
              <Text style={approvalText}>
                <strong>ADMIN PREVIEW &amp; APPROVAL COPY:</strong> Review formatting, headlines, and attribution below before approving delivery to subscribers.
              </Text>
            </Section>
          ) : null}

          {/* Editorial Intro Header */}
          <Section style={headerBlock}>
            <Text style={categoryKicker}>{categoryLabel}</Text>
            <Heading as="h1" style={h1}>
              {headline}
            </Heading>
            {subtitle ? <Text style={deckSubtitle}>{subtitle}</Text> : null}
            {summary && !featuredStory ? <Text style={leadText}>{summary}</Text> : null}

            {highlightValue ? (
              <Section style={kpiBox}>
                <Row>
                  <Column style={{ width: '46%', verticalAlign: 'middle' }}>
                    <Text style={kpiLabel}>{highlightLabel}</Text>
                  </Column>
                  <Column style={{ width: '54%', textAlign: 'right', verticalAlign: 'middle' }}>
                    <Text style={kpiValue}>{highlightValue}</Text>
                  </Column>
                </Row>
              </Section>
            ) : null}
          </Section>

          {/* B. DAILY MARKET OVERVIEW */}
          {marketOverview && marketOverview.cards.length > 0 ? (
            <Section style={blockWrap}>
              <Hr style={hairRule} />
              <Row style={{ marginBottom: '10px' }}>
                <Column style={{ width: '55%', verticalAlign: 'middle' }}>
                  <Text style={{ ...deskEyebrow, color: '#0f172a', margin: 0 }}>
                    DAILY MARKET OVERVIEW
                  </Text>
                </Column>
                <Column style={{ width: '45%', textAlign: 'right', verticalAlign: 'middle' }}>
                  {marketOverview.globalCryptoCap ? (
                    <Text style={globalCapText}>
                      Crypto Cap {marketOverview.globalCryptoCap}
                      {marketOverview.btcDominance ? ` · BTC Dom ${marketOverview.btcDominance}` : ''}
                    </Text>
                  ) : null}
                </Column>
              </Row>

              {marketPairs.map(([left, right], rIdx) => (
                <Row key={rIdx} style={{ marginBottom: '8px' }}>
                  <Column style={{ width: '49%', paddingRight: '5px', verticalAlign: 'top' }}>
                    {renderMarketCard(left)}
                  </Column>
                  <Column style={{ width: '49%', paddingLeft: '5px', verticalAlign: 'top' }}>
                    {right ? renderMarketCard(right) : null}
                  </Column>
                </Row>
              ))}

              {marketOverview.sentimentNote ? (
                <Text style={sentimentBox}>{marketOverview.sentimentNote}</Text>
              ) : null}
            </Section>
          ) : null}

          {/* G. FEATURED STORY */}
          {featuredStory ? (
            <Section style={blockWrap}>
              <Hr style={hairRule} />
              <Text style={{ ...deskEyebrow, color: '#1d4ed8' }}>FEATURED STORY</Text>
              {featuredStory.image ? (
                <Link href={featuredStory.url}>
                  <Img
                    src={featuredStory.image}
                    alt={featuredStory.headline}
                    width="536"
                    height="210"
                    style={heroImgStyle}
                  />
                </Link>
              ) : null}
              <Text style={featuredSource}>
                {featuredStory.source} · Lead Editorial Dispatch
              </Text>
              <Heading as="h2" style={featuredHeading}>
                {featuredStory.headline}
              </Heading>
              <Text style={bodyText}>{featuredStory.summary}</Text>
              <Section style={{ paddingTop: '4px', paddingBottom: '6px' }}>
                <Button href={featuredStory.url} style={primaryBtn}>
                  {featuredStory.ctaLabel || 'Read Full Story'}
                </Button>
              </Section>
            </Section>
          ) : heroImage ? (
            <Section style={figureWrap}>
              <Img
                src={heroImage}
                alt={headline}
                width="536"
                height="204"
                style={heroImgStyle}
              />
              {heroCaption ? <Text style={figureCaption}>{heroCaption}</Text> : null}
            </Section>
          ) : null}

          {/* DEDICATED SINGLE-SERVICE INVESTING & ACTIVATION GUIDE */}
          {investingGuide ? (
            <Section style={blockWrap}>
              <Hr style={hairRule} />
              <Text style={{ ...deskEyebrow, color: '#047857' }}>
                {investingGuide.serviceLabel.toUpperCase()} · STEP-BY-STEP INVESTING GUIDE
              </Text>

              {investingGuide.picks.length > 0 ? (
                <Section style={{ marginBottom: '14px' }}>
                  <Text style={insightLabel}>
                    RECOMMENDED FROM OUR LIVE {investingGuide.serviceLabel.toUpperCase()} LIST
                  </Text>
                  {investingGuide.picks.map((pick, pIdx) => (
                    <Section key={pIdx} style={guidePickCard}>
                      <Row>
                        <Column style={{ width: '64%', verticalAlign: 'top', paddingRight: '10px' }}>
                          <Text style={guidePickName}>{pick.name}</Text>
                          <Text style={guidePickSub}>{pick.subtitle}</Text>
                          {pick.description ? (
                            <Text style={guidePickDesc}>{pick.description}</Text>
                          ) : null}
                        </Column>
                        <Column style={{ width: '36%', verticalAlign: 'top', textAlign: 'right' }}>
                          <Text style={guidePickMetricA}>{pick.metricA}</Text>
                          <Text style={guidePickMetricB}>{pick.metricB}</Text>
                        </Column>
                      </Row>
                    </Section>
                  ))}
                </Section>
              ) : null}

              <Section style={guideStepsBox}>
                <Text style={insightLabel}>HOW TO DEPOSIT &amp; START ON VIET AI</Text>
                {investingGuide.steps.map((step, sIdx) => (
                  <Text key={sIdx} style={guideStepRow}>
                    <strong style={{ color: '#0f172a' }}>Step {sIdx + 1}:</strong> {step}
                  </Text>
                ))}
                <Section style={{ paddingTop: '10px' }}>
                  <Row>
                    <Column style={{ paddingRight: '8px', verticalAlign: 'middle' }}>
                      <Button
                        href={investingGuide.depositUrl || `${websiteUrl}/deposit`}
                        style={emeraldBtn}
                      >
                        1. Deposit Funds →
                      </Button>
                    </Column>
                    <Column style={{ verticalAlign: 'middle' }}>
                      <Button
                        href={investingGuide.serviceUrl || `${websiteUrl}${investingGuide.servicePath}`}
                        style={primaryBtn}
                      >
                        2. {investingGuide.actionLabel} →
                      </Button>
                    </Column>
                  </Row>
                </Section>
              </Section>
            </Section>
          ) : null}

          {/* C. TOP CRYPTO NEWS */}
          {renderStoryRows(cryptoNews, 'TOP CRYPTO & DIGITAL ASSET NEWS', '#047857')}

          {/* D. STOCK MARKET & INVESTMENT NEWS */}
          {renderStoryRows(stockNews, 'STOCK MARKET & PUBLIC COMPANIES', '#1d4ed8')}

          {/* E. INVESTING & MARKET INSIGHTS */}
          {investingInsights ? (
            <Section style={blockWrap}>
              <Hr style={hairRule} />
              <Text style={{ ...deskEyebrow, color: '#0f172a' }}>
                INVESTING &amp; MARKET INSIGHTS
              </Text>
              <Section style={insightPanel}>
                <Text style={insightLabel}>FACTUAL MARKET CONTEXT</Text>
                <Text style={insightBody}>{investingInsights.factualContext}</Text>

                {investingInsights.bullishThemes.length > 0 ? (
                  <Section style={{ marginTop: '12px' }}>
                    <Text style={{ ...insightLabel, color: '#047857' }}>
                      CONSTRUCTIVE THEMES &amp; OPPORTUNITIES
                    </Text>
                    {investingInsights.bullishThemes.map((point, idx) => (
                      <Text key={idx} style={insightBullet}>
                        • {point}
                      </Text>
                    ))}
                  </Section>
                ) : null}

                {investingInsights.riskWatch.length > 0 ? (
                  <Section style={{ marginTop: '12px' }}>
                    <Text style={{ ...insightLabel, color: '#b91c1c' }}>
                      RISKS INVESTORS SHOULD WATCH
                    </Text>
                    {investingInsights.riskWatch.map((risk, idx) => (
                      <Text key={idx} style={insightBullet}>
                        • {risk}
                      </Text>
                    ))}
                  </Section>
                ) : null}
              </Section>
            </Section>
          ) : null}

          {/* F. GLOBAL BUSINESS & ECONOMIC NEWS */}
          {renderStoryRows(economyNews, 'GLOBAL BUSINESS & ECONOMIC POLICY', '#0f172a')}

          {/* Fallback / Custom Editorial Sections when structured desks are absent */}
          {!hasStructuredBriefing &&
            sections.map((sec, idx) => {
              const paragraphs = sec.body
                .split(/\n{2,}/)
                .map((p) => p.trim())
                .filter(Boolean)
              return (
                <Section key={idx} style={blockWrap}>
                  <Hr style={hairRule} />
                  <Heading as="h2" style={h2}>
                    {sec.heading}
                  </Heading>
                  {paragraphs.map((para, pIdx) => (
                    <Text key={pIdx} style={bodyText}>
                      {para}
                    </Text>
                  ))}
                  {sec.image ? (
                    <Section style={{ margin: '14px 0 4px' }}>
                      <Img
                        src={sec.image}
                        alt={sec.heading}
                        width="536"
                        height="172"
                        style={inlineImgStyle}
                      />
                      {sec.caption ? <Text style={figureCaption}>{sec.caption}</Text> : null}
                    </Section>
                  ) : null}
                </Section>
              )
            })}

          {/* Primary Footer CTA */}
          <Section style={ctaSection}>
            <Hr style={hairRule} />
            <Section style={{ paddingTop: '20px' }}>
              <Button href={ctaUrl} style={ctaButton}>
                {ctaLabel}
              </Button>
            </Section>
          </Section>

          {/* H. NEWSLETTER FOOTER */}
          <Section style={footerSection}>
            <Text style={footerLinksRow}>
              <Link href={websiteUrl} style={footerLink}>
                Website
              </Link>
              {' · '}
              <Link href={archiveUrl} style={footerLink}>
                Newsletter Archive
              </Link>
              {' · '}
              <Link href={`${websiteUrl}/crypto-news`} style={footerLink}>
                Crypto
              </Link>
              {' · '}
              <Link href={`${websiteUrl}/stock-market`} style={footerLink}>
                Markets
              </Link>
              {' · '}
              <Link href={`${websiteUrl}/contact`} style={footerLink}>
                Contact
              </Link>
            </Text>
            <Text style={footerLinksRow}>
              <Link href={privacyUrl} style={footerLink}>
                Privacy Policy
              </Link>
              {' · '}
              <Link href={unsubscribeUrl} style={footerLink}>
                Unsubscribe
              </Link>
              {' · '}
              <Link href="mailto:support@vietai.dev" style={footerLink}>
                support@vietai.dev
              </Link>
            </Text>
            <Text style={disclaimerText}>
              Disclaimer: VIET AI provides financial news, market data, and editorial commentary strictly for informational and educational purposes. Nothing in this publication constitutes investment, legal, tax, or financial advice, nor an offer or solicitation to buy or sell securities or digital assets.
            </Text>
            <Text style={copyrightText}>
              © {new Date().getFullYear()} VIET AI Financial Media &amp; Research.
            </Text>
            {trackingPixelUrl ? (
              <Img
                src={trackingPixelUrl}
                alt=""
                width="1"
                height="1"
                style={{ display: 'block', width: '1px', height: '1px', border: 0 }}
              />
            ) : null}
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
      ? `[Admin Review] ${d.headline || 'VIET AI Financial Markets Brief'}`
      : d.headline || 'VIET AI Financial Markets Brief',
  displayName: 'Executive Financial Newsletter',
  previewData: {
    kicker: 'VIET AI MARKETS & INTELLIGENCE',
    categoryLabel: 'Daily Financial Briefing',
    editionNumber: 'No. 142',
    headline: 'Equities Steady Near Record Highs as Bitcoin Institutional Flows Strengthen',
    subtitle: 'VIET AI Morning Market Brief · Global Equities, Crypto & Macro Policy',
    summary:
      'Treasury yields ease following fresh inflation readings while enterprise technology and spot digital asset venues record broad institutional volume.',
    highlightLabel: 'BTC / S&P 500 Snapshot',
    highlightValue: '$94,250 · 6,032.18',
    marketOverview: {
      globalCryptoCap: '$3.28T',
      btcDominance: '56.4%',
      sentimentNote:
        'S&P 500 and Nasdaq hold constructive gains while Bitcoin consolidates institutional inflows.',
      cards: [
        { symbol: 'GSPC', name: 'S&P 500', price: '6,032.18', change24h: 0.48, strengthPct: 68 },
        { symbol: 'IXIC', name: 'Nasdaq', price: '19,412.60', change24h: 0.82, strengthPct: 74 },
        { symbol: 'BTC', name: 'Bitcoin', price: '$94,250.00', change24h: 1.94, strengthPct: 80 },
        { symbol: 'ETH', name: 'Ethereum', price: '$3,340.50', change24h: 1.15, strengthPct: 66 },
      ],
    },
    ctaLabel: 'Read Full Edition Online',
    ctaUrl: 'https://vietai.dev/newsletter',
  },
} satisfies TemplateEntry

const canvas = {
  backgroundColor: '#f4f4f1',
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
  color: '#111827',
  padding: '28px 12px',
}

const sheet = {
  maxWidth: '600px',
  backgroundColor: '#ffffff',
  borderTop: '4px solid #0f172a',
  borderRight: '1px solid #e5e7eb',
  borderBottom: '1px solid #e5e7eb',
  borderLeft: '1px solid #e5e7eb',
  borderRadius: '4px',
  overflow: 'hidden',
}

const masthead = {
  padding: '20px 30px 16px',
  borderBottom: '1px solid #e5e7eb',
  backgroundColor: '#ffffff',
}

const wordmarkLink = {
  display: 'inline-block',
  margin: '0 0 2px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '21px',
  lineHeight: '24px',
  fontWeight: 700,
  letterSpacing: '0.07em',
  color: '#0f172a',
  textDecoration: 'none',
}

const deskSub = {
  margin: 0,
  fontSize: '10px',
  lineHeight: '14px',
  fontWeight: 600,
  letterSpacing: '0.13em',
  textTransform: 'uppercase' as const,
  color: '#6b7280',
}

const editionMeta = {
  margin: '0 0 3px',
  fontSize: '11px',
  lineHeight: '15px',
  color: '#6b7280',
}

const readOnlineLink = {
  fontSize: '11px',
  fontWeight: 600,
  color: '#1d4ed8',
  textDecoration: 'none',
}

const approvalBanner = {
  backgroundColor: '#fefce8',
  borderBottom: '1px solid #fde047',
  padding: '12px 30px',
}

const approvalText = {
  margin: 0,
  fontSize: '12px',
  lineHeight: '18px',
  color: '#854d0e',
}

const headerBlock = {
  padding: '24px 30px 12px',
}

const categoryKicker = {
  margin: '0 0 8px',
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '0.12em',
  textTransform: 'uppercase' as const,
  color: '#047857',
}

const h1 = {
  margin: '0 0 8px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '25px',
  lineHeight: '32px',
  fontWeight: 700,
  color: '#0f172a',
  letterSpacing: '-0.015em',
}

const deckSubtitle = {
  margin: '0 0 12px',
  fontSize: '13px',
  lineHeight: '19px',
  color: '#6b7280',
}

const leadText = {
  margin: '0 0 16px',
  fontSize: '15px',
  lineHeight: '24px',
  color: '#1f2937',
}

const kpiBox = {
  backgroundColor: '#f8fafc',
  border: '1px solid #e2e8f0',
  borderRadius: '4px',
  padding: '10px 14px',
}

const kpiLabel = {
  margin: 0,
  fontSize: '10px',
  fontWeight: 700,
  letterSpacing: '0.09em',
  textTransform: 'uppercase' as const,
  color: '#475569',
}

const kpiValue = {
  margin: 0,
  fontSize: '14px',
  fontWeight: 700,
  color: '#0f172a',
  fontVariantNumeric: 'tabular-nums',
}

const blockWrap = {
  padding: '6px 30px 16px',
}

const hairRule = {
  borderColor: '#e5e7eb',
  margin: '0 0 16px',
}

const deskEyebrow = {
  margin: '0 0 10px',
  fontSize: '11px',
  fontWeight: 700,
  letterSpacing: '0.13em',
  textTransform: 'uppercase' as const,
}

const globalCapText = {
  margin: 0,
  fontSize: '11px',
  color: '#4b5563',
  fontVariantNumeric: 'tabular-nums',
}

const marketCardBox = {
  backgroundColor: '#f9fafb',
  border: '1px solid #e5e7eb',
  borderRadius: '4px',
  padding: '10px 12px',
}

const marketSymbol = {
  margin: '0 0 1px',
  fontSize: '12px',
  fontWeight: 700,
  color: '#0f172a',
}

const marketName = {
  margin: 0,
  fontSize: '10.5px',
  color: '#6b7280',
}

const marketPrice = {
  margin: '0 0 1px',
  fontSize: '12.5px',
  fontWeight: 700,
  color: '#0f172a',
  fontVariantNumeric: 'tabular-nums',
}

const marketDelta = {
  margin: 0,
  fontSize: '11px',
  fontWeight: 700,
  fontVariantNumeric: 'tabular-nums',
}

const barTrack = {
  marginTop: '7px',
  height: '3px',
  width: '100%',
  backgroundColor: '#e5e7eb',
  borderRadius: '2px',
}

const sentimentBox = {
  margin: '10px 0 0',
  padding: '10px 12px',
  backgroundColor: '#f8fafc',
  border: '1px solid #e2e8f0',
  borderRadius: '4px',
  fontSize: '12.5px',
  lineHeight: '19px',
  color: '#334155',
}

const figureWrap = {
  padding: '6px 30px 16px',
}

const heroImgStyle = {
  display: 'block',
  width: '100%',
  maxWidth: '536px',
  height: '210px',
  maxHeight: '210px',
  objectFit: 'cover' as const,
  borderRadius: '4px',
  border: '1px solid #e5e7eb',
}

const inlineImgStyle = {
  display: 'block',
  width: '100%',
  maxWidth: '536px',
  height: '172px',
  maxHeight: '172px',
  objectFit: 'cover' as const,
  borderRadius: '4px',
  border: '1px solid #e5e7eb',
}

const thumbImgStyle = {
  display: 'block',
  width: '124px',
  height: '82px',
  objectFit: 'cover' as const,
  borderRadius: '4px',
  border: '1px solid #e5e7eb',
}

const figureCaption = {
  margin: '7px 0 0',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontStyle: 'italic' as const,
  fontSize: '11px',
  lineHeight: '16px',
  color: '#6b7280',
}

const featuredSource = {
  margin: '12px 0 4px',
  fontSize: '10.5px',
  fontWeight: 700,
  letterSpacing: '0.09em',
  textTransform: 'uppercase' as const,
  color: '#6b7280',
}

const featuredHeading = {
  margin: '0 0 8px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '20px',
  lineHeight: '27px',
  fontWeight: 700,
  color: '#0f172a',
}

const storyMeta = {
  margin: '0 0 3px',
  fontSize: '10px',
  fontWeight: 700,
  letterSpacing: '0.08em',
  textTransform: 'uppercase' as const,
  color: '#6b7280',
}

const storyHeadlineLink = {
  display: 'block',
  margin: '0 0 5px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '15.5px',
  lineHeight: '21px',
  fontWeight: 700,
  color: '#0f172a',
  textDecoration: 'none',
}

const storySummary = {
  margin: '0 0 6px',
  fontSize: '13px',
  lineHeight: '19px',
  color: '#374151',
}

const readMoreLink = {
  fontSize: '12px',
  fontWeight: 600,
  color: '#1d4ed8',
  textDecoration: 'none',
}

const insightPanel = {
  backgroundColor: '#fafaf8',
  border: '1px solid #e5e7eb',
  borderRadius: '4px',
  padding: '14px 16px',
}

const insightLabel = {
  margin: '0 0 4px',
  fontSize: '10px',
  fontWeight: 700,
  letterSpacing: '0.1em',
  textTransform: 'uppercase' as const,
  color: '#475569',
}

const insightBody = {
  margin: 0,
  fontSize: '13.5px',
  lineHeight: '21px',
  color: '#1f2937',
}

const insightBullet = {
  margin: '0 0 4px',
  fontSize: '13px',
  lineHeight: '20px',
  color: '#374151',
}

const h2 = {
  margin: '0 0 10px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '17px',
  lineHeight: '24px',
  fontWeight: 700,
  color: '#0f172a',
}

const bodyText = {
  margin: '0 0 12px',
  fontSize: '14px',
  lineHeight: '22px',
  color: '#1f2937',
}

const primaryBtn = {
  backgroundColor: '#1d4ed8',
  color: '#ffffff',
  borderRadius: '4px',
  padding: '10px 18px',
  fontSize: '12px',
  fontWeight: 600,
  textDecoration: 'none',
  display: 'inline-block',
}

const emeraldBtn = {
  backgroundColor: '#047857',
  color: '#ffffff',
  borderRadius: '4px',
  padding: '10px 18px',
  fontSize: '12px',
  fontWeight: 600,
  textDecoration: 'none',
  display: 'inline-block',
}

const guidePickCard = {
  backgroundColor: '#f8fafc',
  border: '1px solid #cbd5e1',
  borderLeft: '3px solid #047857',
  borderRadius: '4px',
  padding: '11px 14px',
  marginBottom: '8px',
}

const guidePickName = {
  margin: '0 0 2px',
  fontFamily: "Georgia, 'Times New Roman', serif",
  fontSize: '15px',
  fontWeight: 700,
  color: '#0f172a',
}

const guidePickSub = {
  margin: '0 0 4px',
  fontSize: '11px',
  fontWeight: 600,
  color: '#475569',
}

const guidePickDesc = {
  margin: 0,
  fontSize: '12px',
  lineHeight: '17px',
  color: '#334155',
}

const guidePickMetricA = {
  margin: '0 0 2px',
  fontSize: '13px',
  fontWeight: 700,
  color: '#047857',
  fontVariantNumeric: 'tabular-nums',
}

const guidePickMetricB = {
  margin: 0,
  fontSize: '11.5px',
  fontWeight: 600,
  color: '#0f172a',
  fontVariantNumeric: 'tabular-nums',
}

const guideStepsBox = {
  backgroundColor: '#fafaf8',
  border: '1px solid #e5e7eb',
  borderRadius: '4px',
  padding: '14px 16px',
}

const guideStepRow = {
  margin: '0 0 6px',
  fontSize: '13px',
  lineHeight: '20px',
  color: '#1f2937',
}

const ctaSection = {
  padding: '4px 30px 24px',
  textAlign: 'center' as const,
}

const ctaButton = {
  backgroundColor: '#0f172a',
  color: '#ffffff',
  borderRadius: '4px',
  padding: '12px 26px',
  fontSize: '13px',
  fontWeight: 600,
  letterSpacing: '0.02em',
  textDecoration: 'none',
  display: 'inline-block',
}

const footerSection = {
  padding: '20px 30px',
  backgroundColor: '#fafaf9',
  borderTop: '1px solid #e5e7eb',
}

const footerLinksRow = {
  margin: '0 0 8px',
  fontSize: '11.5px',
  lineHeight: '18px',
  color: '#6b7280',
  textAlign: 'center' as const,
}

const footerLink = {
  color: '#0f172a',
  fontWeight: 600,
  textDecoration: 'underline',
}

const disclaimerText = {
  margin: '10px 0 8px',
  fontSize: '10.5px',
  lineHeight: '16px',
  color: '#6b7280',
  textAlign: 'center' as const,
}

const copyrightText = {
  margin: 0,
  fontSize: '10.5px',
  lineHeight: '15px',
  color: '#9ca3af',
  textAlign: 'center' as const,
}
