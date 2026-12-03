
import React from 'react';
import { mergeRequirements } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  CalendarDays, Target, Link as LinkIcon, ClipboardList, Info, MapPin,
  GraduationCap, Briefcase, Users, Award, Wallet, HelpCircle, Mail, MessageSquare,
  Instagram, Phone, Bookmark, CheckSquare, LayoutGrid, LayoutList, Plane
, Building2 } from 'lucide-react';
import type { ImmigrationPost } from '@/lib/types';
import { ReportAdDialog } from '@/app/jobs/[id]/report-ad-dialog';
import { SaveAdButton } from '@/app/jobs/[id]/save-ad-button';
import { CategoryIcon } from '@/components/icons';
import { getProgramTypeDetails, cn } from '@/lib/utils';
import { ShareButton } from '@/app/jobs/[id]/share-button';
import { Separator } from '@/components/ui/separator';
import { TimeAgo } from '@/components/ui/time-ago';

const visaTypeTranslations: { [key: string]: string } = {
  work: 'تأشيرة عمل',
  study: 'تأشيرة دراسة',
  training: 'تأشيرة تدريب',
  volunteer: 'تأشيرة تطوع',
  job_seeker: 'تأشيرة باحث عن عمل',
  working_holiday: 'تأشيرة عطلة وعمل (Working Holiday)',
  permanent_residency: 'تأشيرة هجرة دائمة',
  family_reunification: 'تأشيرة لم الشمل',
  seasonal: 'تأشيرة موسمية',
  other: 'أخرى',
};

const InfoItem = ({ icon: Icon, label, value, color }: { icon: React.ElementType; label: string; value: string | number | undefined; color?: string }) => {
    if (!value) return null;
    return (
        <div className="flex flex-col gap-1 p-3 bg-muted/50 rounded-lg text-center h-full">
            <Icon className="h-6 w-6 mx-auto mb-1" style={{ color }} />
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-semibold text-sm">{String(value)}</dd>
        </div>
    );
};

const DetailSectionCard = ({ icon: Icon, title, color, children, className, id }: { icon: React.ElementType, title: string, color?: string, children: React.ReactNode, className?: string, id?: string }) => {
    if (!children) return null;
    return (
        <Card id={id} className={cn('scroll-mt-24', className)}>
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-xl" style={{color}}>
                    <Icon className="h-5 w-5" />
                    {title}
                </CardTitle>
            </CardHeader>
            <CardContent>
                {children}
            </CardContent>
        </Card>
    );
};

const FormattedText = ({ text }: { text?: string }) => {
  if (!text || text.trim() === '') return <p className="italic text-muted-foreground">غير محدد</p>;

  const contentBlocks = text.split('\n').filter(line => line.trim() !== '');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (key: string) => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={key} className="list-disc list-outside ms-6 my-4 space-y-2">
          {listItems.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  contentBlocks.forEach((line, i) => {
    const trimmed = line.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      listItems.push(trimmed.replace(/^[-*]\s*/, ''));
    } else {
      flushList(`ul-${i}`);
      elements.push(<p key={`p-${i}`} className="mb-4 last:mb-0">{trimmed}</p>);
    }
  });

  flushList('ul-end'); 

  return (
    <div className="prose prose-lg dark:prose-invert max-w-none text-foreground">
      {elements}
    </div>
  );
};

interface ImmigrationDesktopDetailsProps {
    post: ImmigrationPost;
}

export function ImmigrationDesktopDetails({ post }: ImmigrationDesktopDetailsProps) {
    const programDetails = getProgramTypeDetails(post.programType);
    const sectionColor = '#0ea5e9';
    const iconName = programDetails.icon;
    const iconColor = programDetails.color;
    
    const contactButtons = [
        post.phone && { type: 'phone', href: `tel:${post.phone}`, label: 'اتصال', icon: Phone, className: 'bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#DBEAFE]' },
        post.whatsapp && { type: 'whatsapp', href: `https://wa.me/${post.whatsapp.replace(/\+/g, '')}`, label: 'واتساب', icon: MessageSquare, className: 'bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#DBEAFE]' },
        post.email && { type: 'email', href: `mailto:${post.email}`, label: 'البريد الإلكتروني', icon: Mail, className: 'bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#DBEAFE]' },
        post.instagram && { type: 'instagram', href: `https://instagram.com/${post.instagram.replace(/@/g, '')}`, label: 'إنستغرام', icon: Instagram, className: 'bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] border border-[#DBEAFE]' },
    ].filter(Boolean);

    const descriptionSection = post.description ? { id: 'description', icon: Info, title: "وصف تفصيلي", content: <FormattedText text={post.description} /> } : null;

    const allOtherSections = [
        post.availablePositions && { id: 'availablePositions', icon: Briefcase, title: "المناصب المتاحة", content: <FormattedText text={post.availablePositions} /> },
        mergeRequirements(post.requirements, post.qualifications) && { id: 'requirements', icon: ClipboardList, title: "الشروط والمؤهلات", content: <FormattedText text={mergeRequirements(post.requirements, post.qualifications)} /> },
        post.experience && { id: 'experience', icon: Award, title: "الخبرة المطلوبة", content: <FormattedText text={post.experience} /> },
        post.tasks && { id: 'tasks', icon: CheckSquare, title: "المهام المطلوبة", content: <FormattedText text={post.tasks} /> },
        post.featuresAndOpportunities && { id: 'featuresAndOpportunities', icon: Target, title: "المميزات والفرص", content: <FormattedText text={post.featuresAndOpportunities} /> },
        ...(post.extraSections || []).map(section => ({ id: `extra-${section.id}`, icon: LayoutList, title: section.title, content: <FormattedText text={section.content} /> })),
        post.howToApply && { id: 'howToApply', icon: HelpCircle, title: "كيفية التقديم", content: <FormattedText text={post.howToApply} /> }
    ].filter(Boolean) as { id: string; icon: React.ElementType; title: string; content: React.ReactNode; }[];
    

    return (
        <div className="container mx-auto max-w-5xl px-4 pb-12 space-y-6">
            <Card className="overflow-hidden shadow-lg border-2" style={{ borderColor: sectionColor }}>
                 <CardHeader className="p-6" style={{ backgroundColor: `${sectionColor}1A`}}>
                    <div className="flex items-center gap-4 mb-2">
                       <div className="p-3 rounded-xl flex-shrink-0" style={{ backgroundColor: `${iconColor}2A` }}>
                            <CategoryIcon name={iconName} className="h-8 w-8" style={{ color: iconColor }} />
                       </div>
                        <h1 className="text-3xl font-bold text-foreground">
                            {post.title}
                        </h1>
                    </div>
                    <div className="flex items-center gap-x-4 text-muted-foreground text-sm pt-2">
                        <div className="flex items-center gap-1.5">
                            <CalendarDays className="h-4 w-4" />
                            <span>
                                نُشرت: <TimeAgo date={post.createdAtISO || new Date().toISOString()} initialText={post.postedAt} />
                            </span>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-6 space-y-8">
                     <div className="grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] justify-center gap-3">
                        {post.companyName && <InfoItem icon={Building2} label="الجهة" value={post.companyName} color={iconColor} />}
                        <InfoItem icon={LayoutGrid} label="نوع البرنامج" value={programDetails.label} color={iconColor} />
                        {post.positionsAvailable && <InfoItem icon={Users} label="عدد المناصب" value={post.positionsAvailable} color={iconColor} />}
                        {post.visaType && <InfoItem icon={Plane} label="نوع التأشيرة" value={visaTypeTranslations[post.visaType] || post.visaType} color={iconColor} />}
                        <InfoItem icon={Users} label="الفئة المستهدفة" value={post.targetAudience} color={iconColor} />
                        <InfoItem icon={MapPin} label="الموقع" value={`${post.targetCountry}${post.city ? ', ' + post.city : ''}`} color={iconColor} />
                         {post.salary && <InfoItem icon={Wallet} label="الأجر" value={post.salary} color={iconColor} />}
                        {post.deadline && <InfoItem icon={CalendarDays} label="آخر أجل" value={post.deadline} color={iconColor} />}
                    </div>

                    {descriptionSection && (
                        <>
                            <Separator className="my-6" />
                            <DetailSectionCard
                                icon={descriptionSection.icon}
                                title={descriptionSection.title}
                                color={sectionColor}
                                className="col-span-full"
                            >
                                {descriptionSection.content}
                            </DetailSectionCard>
                        </>
                    )}

                    {allOtherSections.length > 0 && (
                         <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                                {allOtherSections.map((section, index) => (
                                    <DetailSectionCard 
                                        key={section.id} 
                                        id={section.id === 'howToApply' ? 'how-to-apply' : undefined}
                                        icon={section.icon} 
                                        title={section.title} 
                                        color={sectionColor}
                                        className={cn(allOtherSections.length % 2 !== 0 && index === allOtherSections.length - 1 && 'md:col-span-2')}
                                    >
                                        {section.content}
                                    </DetailSectionCard>
                                ))}
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>

            
            <div className="grid md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                       <CardTitle className="flex items-center gap-2 text-xl font-bold">
                            <LinkIcon className="h-5 w-5" style={{ color: sectionColor }}/>
                            التقديم على الفرصة
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-3 pt-0">
                        {post.applyUrl && (
                            <Button asChild size="lg" className="bg-[#2563EB] hover:bg-[#2563EB]/90 text-white font-semibold text-base py-6 active:scale-95 transition-transform">
                                <a href={post.applyUrl} target="_blank" rel="noopener noreferrer">
                                    <LinkIcon className="ml-2 h-5 w-5" />
                                    الذهاب إلى رابط التسجيل
                                </a>
                            </Button>
                        )}
                        {(post.extraLinks || []).map(link => (
                            <Button key={link.id} asChild size="lg" className="bg-[#2563EB] hover:bg-[#2563EB]/90 text-white font-semibold text-base py-6 active:scale-95 transition-transform">
                                <a href={link.url} target="_blank" rel="noopener noreferrer">
                                    <LinkIcon className="ml-2 h-5 w-5" />
                                    {link.title}
                                </a>
                            </Button>
                        ))}
                        {contactButtons.map(button => {
                            if (!button) return null;
                            return (
                            <Button key={button.type} asChild size="lg" className={cn("text-primary-foreground font-semibold text-base py-6 active:scale-95 transition-transform", button.className)}>
                                <a href={button.href} target={button.type !== 'phone' ? '_blank' : undefined} rel="noopener noreferrer">
                                    <button.icon className="ml-2 h-5 w-5" />
                                    {button.label}
                                </a>
                            </Button>
                        )})}
                        {!(!!post.applyUrl || (post.extraLinks || []).length > 0 || contactButtons.length > 0) && post.howToApply && (
                            <Button asChild size="lg" className="bg-[#2563EB] hover:bg-[#2563EB]/90 text-white font-semibold text-base py-6 active:scale-95 transition-transform">
                                <a href="#how-to-apply">
                                    <HelpCircle className="ml-2 h-5 w-5" />
                                    كيفية التقديم
                                </a>
                            </Button>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                         <CardTitle className="flex items-center gap-2 text-xl font-bold">
                            <Bookmark className="h-5 w-5" style={{ color: sectionColor }}/>
                            احفظ الإعلان وشارك مع الآخرين
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3 pt-0">
                        <SaveAdButton adId={post.id} adType="immigration" />
                        <ShareButton title={post.title || ''} text={post.description || ''} />
                    </CardContent>
                </Card>
            </div>
            
            <div className="text-center">
                <ReportAdDialog adId={post.id} />
            </div>
        </div>
    );
}
