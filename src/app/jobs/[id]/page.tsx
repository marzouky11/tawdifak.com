
import React from 'react';
import { mergeRequirements } from '@/lib/utils';
import { buildFullDescriptionHtml, countryCode, employmentTypes, moroccanRegion, parseBaseSalary } from '@/lib/job-posting-schema';
import { notFound } from 'next/navigation';
import { getCachedJobById } from '@/lib/data';
import type { Metadata } from 'next';
import { MobilePageHeader } from '@/components/layout/mobile-page-header';
import { Briefcase } from 'lucide-react';
import { DesktopPageHeader } from '@/components/layout/desktop-page-header';
import { JobDesktopDetails } from './job-desktop-details';
import { JobMobileDetails } from './job-mobile-details';
import type { Job, WorkType } from '@/lib/types';
import { SITE_URL } from '@/lib/site-config';

// Keep the page-level cache in sync with the 1-hour data cache used by
// getCachedJobById (see src/lib/data.ts). Without this, a transient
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


interface JobDetailPageProps {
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
    address: { '@type': 'PostalAddress'; addressLocality?: string; addressRegion?: string; addressCountry?: string };
  };
  employmentType?: string | string[];
  baseSalary?: ReturnType<typeof parseBaseSalary>;
}

// Builds the JobPosting structured-data object for a given job. Shared by
// the page component, which renders it as a real <script type="application/ld+json">
// tag (Next.js's `other` metadata field only emits <meta> tags, so JSON-LD
// must never be passed through `other` — it would silently fail to be
// recognized by Google as structured data).
function buildJobPostingJsonLd(job: Job, baseUrl: string, metaDescription: string): JobPostingJsonLd {
  void baseUrl;
  const createdAtDate = (job.createdAt && typeof job.createdAt.toDate === 'function')
    ? job.createdAt.toDate()
    : new Date();

  const jsonLd: JobPostingJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: job.title || 'إعلان وظيفة',
    // Google requires the full description, not a short excerpt.
    description: buildFullDescriptionHtml([
      { text: job.description },
      { title: 'المناصب المتاحة', text: job.availablePositions },
      { title: 'الشروط والمؤهلات', text: mergeRequirements(job.conditions, job.qualifications) },
      { title: 'الخبرة المطلوبة', text: job.experience },
      { title: 'المهام', text: job.tasks },
      { title: 'المميزات', text: job.featuresAndOpportunities },
      { title: 'طريقة التقديم', text: job.howToApply },
    ], metaDescription),
    datePosted: createdAtDate.toISOString(),
    hiringOrganization: { '@type': 'Organization', name: job.companyName || 'توظيفك' },
    jobLocation: {
      '@type': 'Place',
      address: {
        '@type': 'PostalAddress',
        ...(job.city && { addressLocality: job.city }),
        ...(moroccanRegion(job.city, job.country) && { addressRegion: moroccanRegion(job.city, job.country) }),
        ...(countryCode(job.country) && { addressCountry: countryCode(job.country) }),
      },
    },
  };

  const types = employmentTypes(job.workType, job.contractType);
  if (types) jsonLd.employmentType = types.length === 1 ? types[0] : types;
  const salary = parseBaseSalary(job.salary);
  if (salary) jsonLd.baseSalary = salary;
  // No validThrough: job offers have no deadline, and an invented expiry date misleads Google.

  return jsonLd;
}

function getJobMetaDescription(job: Job): string {
  const jobTitle = job.title || 'إعلان وظيفة';
  const jobCity = job.city || 'مدينة غير محددة';
  const jobCountry = job.country || 'دولة غير محددة';
  return (job.description || `${jobTitle} في ${jobCity}, ${jobCountry}.`).substring(0, 160);
}

export async function generateMetadata({ params }: JobDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const job = await getCachedJobById(id);
  const baseUrl = SITE_URL;
  const siteThumbnail = `${SITE_URL}/og-image.jpg`;
  
  if (!job) {
    return {
      title: 'الإعلان غير موجود',
      description: 'لم نتمكن من العثور على الإعلان الذي تبحث عنه.',
      openGraph: { images: [{ url: siteThumbnail }] },
      twitter: { images: [siteThumbnail] }
    };
  }
  
  const jobTitle = job.title || 'إعلان وظيفة';
  const metaDescription = getJobMetaDescription(job);
  const canonicalUrl = `${baseUrl}/jobs/${job.id}`;

  return {
    title: jobTitle,
    description: metaDescription,
    robots: 'index, follow',
    alternates: {
        canonical: canonicalUrl,
    },
    openGraph: {
        title: jobTitle,
        description: metaDescription,
        url: canonicalUrl,
        siteName: 'توظيفك',
        type: 'article',
        images: [{ url: siteThumbnail, width: 1200, height: 630, alt: jobTitle }],
    },
    twitter: {
        card: 'summary_large_image',
        title: jobTitle,
        description: metaDescription,
        images: [siteThumbnail],
    },
  };
}

export default async function JobDetailPage({ params }: JobDetailPageProps) {
    const { id } = await params;
    const job = await getCachedJobById(id);

    if (!job || job.postType !== 'seeking_worker') {
        notFound();
    }

    // Closed offers must not be sent to Google for Jobs.
    const jobPostingJsonLd = job.status === 'closed' ? null : buildJobPostingJsonLd(job, SITE_URL, getJobMetaDescription(job));

    return (
        <>
            {/* Structured data for Google Jobs / rich results. Rendered here as a
                real <script> tag — NOT via the metadata `other` field, which only
                produces <meta> tags and would be invisible to Google. */}
            {jobPostingJsonLd && (
              <script
                  type="application/ld+json"
                  dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPostingJsonLd).replace(/</g, '\\u003c') }}
              />
            )}
            {/* Common Headers for both mobile and desktop */}
            <MobilePageHeader title="تفاصيل عرض العمل" isMainHeading={false}>
                <Briefcase className="h-5 w-5 text-primary" />
            </MobilePageHeader>
            <DesktopPageHeader
                icon={Briefcase}
                title="تفاصيل عرض العمل"
                description="هنا تجد جميع المعلومات المتعلقة بفرصة العمل هذه."
            />
            <div className="container flex justify-center">
             
            </div>

            {/* Mobile View */}
            <div className="block md:hidden">
                <JobMobileDetails job={job} />
            </div>

            {/* Desktop View */}
            <div className="hidden md:block">
                <JobDesktopDetails job={job} />
            </div>
        </>
    );
}
  
