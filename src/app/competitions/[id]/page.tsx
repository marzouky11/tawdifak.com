import React from 'react';
import { buildFullDescriptionHtml, parseBaseSalary, validThroughFrom } from '@/lib/job-posting-schema';
import { notFound } from 'next/navigation';
import { getCachedCompetitionById } from '@/lib/data';
import type { Metadata } from 'next';
import { MobilePageHeader } from '@/components/layout/mobile-page-header';
import { Landmark } from 'lucide-react';
import { DesktopPageHeader } from '@/components/layout/desktop-page-header';
import { CompetitionDesktopDetails } from './competition-desktop-details';
import { CompetitionMobileDetails } from './competition-mobile-details';
import { SITE_URL } from '@/lib/site-config';

// Keep the page-level cache in sync with the 1-hour data cache used by
// getCachedCompetitionById (see src/lib/data.ts). Without this, a transient
// not-found result rendered once would be cached indefinitely by the
// Full Route Cache instead of self-healing within an hour.
export const revalidate = 3600;

// Without generateStaticParams this route was rendered on the server for EVERY
// visit (build output showed it as "ƒ Dynamic"). Returning an empty list makes it
// ISR: each ad is rendered on its first visit, then served from Vercel's CDN cache
// and refreshed at most once per hour (or right away via revalidateTag).
export async function generateStaticParams() {
  return [];
}


interface CompetitionDetailPageProps {
  params: Promise<{ id: string }>;
}

interface JobPostingJsonLd {
  '@context': string;
  '@type': string;
  title: string;
  description: string;
  datePosted: string;
  validThrough?: string;
  hiringOrganization: { '@type': 'Organization'; name: string };
  jobLocation: {
    '@type': 'Place';
    address: { '@type': 'PostalAddress'; addressLocality?: string; addressCountry?: string };
  };
  employmentType?: string | string[];
  baseSalary?: ReturnType<typeof parseBaseSalary>;
}

// Builds the JobPosting structured-data object for a given competition.
// Shared with the page component, which renders it as a real
// <script type="application/ld+json"> tag (Next.js's `other` metadata field
// only emits <meta> tags, so JSON-LD must never be passed through `other` —
// it would silently fail to be recognized by Google as structured data).
function buildCompetitionJsonLd(competition: NonNullable<Awaited<ReturnType<typeof getCachedCompetitionById>>>, baseUrl: string, metaTitle: string, metaDescription: string): JobPostingJsonLd {
  void baseUrl;
  const createdAtDate = competition.createdAt?.toDate ? competition.createdAt.toDate() : new Date();

  const jsonLd: JobPostingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: metaTitle,
    description: buildFullDescriptionHtml([
      { text: competition.description },
      { title: 'المناصب المتاحة', text: competition.availablePositions },
      { title: 'الشروط', text: competition.requirements },
      { title: 'الوثائق المطلوبة', text: competition.documentsNeeded },
      { title: 'مراحل المباراة', text: competition.competitionStages },
      { title: 'طريقة التقديم', text: competition.howToApply },
    ], metaDescription),
    datePosted: createdAtDate.toISOString(),
    hiringOrganization: { '@type': 'Organization', name: competition.organizer || 'توظيفك' },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        addressLocality: competition.location || 'المغرب',
        addressCountry: 'MA',
      },
    },
    employmentType: 'FULL_TIME',
  };

  // Real registration deadline only.
  const validThrough = validThroughFrom(competition.deadline);
  if (validThrough) jsonLd.validThrough = validThrough;

  return jsonLd;
}

export async function generateMetadata({ params }: CompetitionDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const competition = await getCachedCompetitionById(id);
  const baseUrl = SITE_URL;
  const siteThumbnail = `${SITE_URL}/og-image.jpg`;
  
  if (!competition) {
    return {
      title: 'المباراة غير موجودة',
      description: 'لم نتمكن من العثور على المباراة التي تبحث عنها.',
      openGraph: { images: [{ url: siteThumbnail }] },
      twitter: { images: [siteThumbnail] }
    };
  }

  const metaTitle = competition.title || 'مباراة عمومية';
  const metaDescription = (competition.description || `مباراة منظمة من طرف ${competition.organizer}.`).substring(0, 160);
  const canonicalUrl = `${baseUrl}/competitions/${competition.id}`;

  return {
    title: metaTitle,
    description: metaDescription,
    robots: 'index, follow',
    alternates: {
        canonical: canonicalUrl,
    },
    openGraph: {
        title: metaTitle,
        description: metaDescription,
        url: canonicalUrl,
        siteName: 'توظيفك',
        type: 'article',
        images: [ { url: siteThumbnail, width: 1200, height: 630, alt: metaTitle } ],
    },
    twitter: {
        card: 'summary_large_image',
        title: metaTitle,
        description: metaDescription,
        images: [siteThumbnail],
    },
  };
}

export default async function CompetitionDetailPage({ params }: CompetitionDetailPageProps) {
    const { id } = await params;
    const competition = await getCachedCompetitionById(id);

    if (!competition) {
        notFound();
    }

    const metaTitle = competition.title || 'مباراة عمومية';
    const metaDescription = (competition.description || `مباراة منظمة من طرف ${competition.organizer}.`).substring(0, 160);
    const jobPostingJsonLd = buildCompetitionJsonLd(competition, SITE_URL, metaTitle, metaDescription);

    return (
        <>
            {/* Structured data for rich results. Rendered here as a real <script>
                tag — NOT via the metadata `other` field, which only produces
                <meta> tags and would be invisible to Google. */}
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingJsonLd).replace(/</g, '\\u003c') }}
            />
            <MobilePageHeader title="تفاصيل المباراة" isMainHeading={false}>
                <Landmark className="h-5 w-5 text-primary" />
            </MobilePageHeader>
            <DesktopPageHeader
                icon={Landmark}
                title="تفاصيل المباراة العمومية"
                description="هنا تجد جميع المعلومات المتعلقة بهذه المباراة."
            />
            <div className="container flex justify-center">
              
            </div>

            {/* Mobile View */}
            <div className="block md:hidden">
                <CompetitionMobileDetails competition={competition} />
            </div>

            {/* Desktop View */}
            <div className="hidden md:block">
                <CompetitionDesktopDetails competition={competition} />
            </div>
        </>
    );
}
