'use client';

import React, { useState } from 'react';
import { mergeRequirements } from '@/lib/utils';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from "@/hooks/use-toast";
import { updateImmigrationPost } from '@/lib/data';
import { useRouter } from 'next/navigation';
import { 
    Loader2, Plane, FileText, Globe, MapPin, Users, Calendar, Award, Wallet, Link as LinkIcon, 
    GraduationCap, ClipboardList, Info, Briefcase, Mail, MessageSquare, Instagram,
    Phone, HelpCircle, Target, CheckSquare, LayoutGrid, X, Building2,
} from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ExtraLinksField } from '@/components/extra-links-field';
import type { ImmigrationPost, ImmigrationProgramType } from '@/lib/types';
import { slugify, getProgramTypeDetails, programTypes } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { CategoryIcon } from '@/components/icons';
import { revalidateAll } from '@/lib/revalidate';

const programTypeValues = programTypes.map(p => p.value) as [ImmigrationProgramType, ...ImmigrationProgramType[]];

const visaTypeOptions: { value: string; label: string }[] = [
  { value: 'work', label: 'تأشيرة عمل' },
  { value: 'study', label: 'تأشيرة دراسة' },
  { value: 'training', label: 'تأشيرة تدريب' },
  { value: 'volunteer', label: 'تأشيرة تطوع' },
  { value: 'job_seeker', label: 'تأشيرة باحث عن عمل' },
  { value: 'working_holiday', label: 'تأشيرة عطلة وعمل (Working Holiday)' },
  { value: 'permanent_residency', label: 'تأشيرة هجرة دائمة' },
  { value: 'family_reunification', label: 'تأشيرة لم الشمل' },
  { value: 'seasonal', label: 'تأشيرة موسمية' },
  { value: 'other', label: 'أخرى' },
];

const formSchema = z.object({
  title: z.string().min(5, 'العنوان يجب أن يكون 5 أحرف على الأقل.'),
  targetCountry: z.string().min(2, 'الدولة المستهدفة مطلوبة.'),
  companyName: z.string().optional(),
  city: z.string().optional(),
  programType: z.enum(programTypeValues).optional(),
  customProgramType: z.string().optional(),
  visaType: z.string().optional(),
  
  salary: z.string().optional(),
  targetAudience: z.string().min(2, "الفئة المستهدفة مطلوبة."),
  positionsAvailable: z.string().optional(),
  deadline: z.string().optional(),
  description: z.string().optional(),
  availablePositions: z.string().optional(),
  requirements: z.string().optional(),
  qualifications: z.string().optional(),
  experience: z.string().optional(),
  tasks: z.string().optional(),
  featuresAndOpportunities: z.string().optional(),
  applyUrl: z.string().url('رابط التقديم يجب أن يكون رابطًا صحيحًا.').optional().or(z.literal('')),
  extraLinks: z.array(z.object({
    id: z.string(),
    title: z.string().min(1, 'عنوان الرابط مطلوب.'),
    url: z.string().url('الرجاء إدخال رابط صحيح.'),
  })).optional(),
  howToApply: z.string().optional(),
  
  phone: z.string().optional(),
  whatsapp: z.string().optional(),
  email: z.string().email({ message: "الرجاء إدخال بريد إلكتروني صحيح." }).optional().or(z.literal('')),
  instagram: z.string().optional(),
}).refine(data => !!data.phone || !!data.whatsapp || !!data.email || !!data.instagram || !!data.applyUrl, {
  message: 'يجب توفير وسيلة تواصل واحدة على الأقل أو رابط للتقديم.',
  path: ['phone'],
}).refine(data => data.programType || data.customProgramType, {
    message: "يجب اختيار مجال البرنامج أو إدخال مجال مخصص.",
    path: ["programType"],
});


interface EditImmigrationFormProps {
  post: ImmigrationPost;
}

const sectionColor = '#0ea5e9';

const FormLabelIcon = ({icon: Icon, label}: {icon: React.ElementType, label: string}) => (
    <FormLabel className="flex items-center gap-2 text-base md:text-lg">
      <Icon className='h-4 w-4' style={{color: sectionColor}} />
      {label}
    </FormLabel>
  );


export function EditImmigrationForm({ post }: EditImmigrationFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCustomProgramType = !programTypes.some(p => p.value === post?.programType);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: post?.title || '',
      targetCountry: post?.targetCountry || '',
      companyName: post?.companyName || '',
      city: post?.city || '',
      programType: isCustomProgramType ? undefined : (post?.programType as ImmigrationProgramType),
      customProgramType: isCustomProgramType ? post?.programType : '',
      visaType: post?.visaType || undefined,
      targetAudience: post?.targetAudience || '',
      positionsAvailable: post?.positionsAvailable || '',
      deadline: post?.deadline || '',
      description: post?.description || '',
      availablePositions: post?.availablePositions || '',
      requirements: mergeRequirements(post?.requirements, post?.qualifications),
      qualifications: '',
      experience: post?.experience || '',
      tasks: post?.tasks || '',
      salary: post?.salary || '',
      featuresAndOpportunities: post?.featuresAndOpportunities || '',
      applyUrl: post?.applyUrl || '',
      extraLinks: post?.extraLinks || [],
      howToApply: post?.howToApply || '',
      phone: post?.phone || '',
      whatsapp: post?.whatsapp || '',
      email: post?.email || '',
      instagram: post?.instagram || '',
    },
  });

  const programType = form.watch('programType');
  const customProgramType = form.watch('customProgramType');


  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true);
    try {
      const { customProgramType, ...restOfValues } = values;

      const dataToSave: Partial<ImmigrationPost> = { 
        ...restOfValues, 
        slug: slugify(values.title),
      };

      if (customProgramType) {
          dataToSave.programType = customProgramType;
      } else {
          dataToSave.programType = values.programType;
      }

      await updateImmigrationPost(post.id, dataToSave);
      await revalidateAll([`imm-${post.id}`]);
      toast({ title: "تم تحديث الإعلان بنجاح!" });
      router.push(`/immigration/${post.id}`);

    } catch (error) {
      console.error("Failed to process immigration post:", error);
      toast({ variant: "destructive", title: "خطأ في العملية", description: `حدث خطأ غير متوقع.` });
    } finally {
      setIsSubmitting(false);
    }
  }

  const step1Content = (
    <div className="space-y-6">
        <FormField control={form.control} name="title" render={({ field }) => (<FormItem><FormLabelIcon icon={FileText} label="عنوان الفرصة" /><FormControl><Input placeholder="مثال: مطلوب عمال موسميون في كندا" {...field} /></FormControl><FormMessage /></FormItem>)} />
        
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <FormLabelIcon icon={LayoutGrid} label="مجال البرنامج" />
                {(programType || customProgramType) && (
                    <Button type="button" variant="ghost" size="sm" className="h-auto p-1 text-xs text-destructive" onClick={() => { form.setValue('programType', undefined); form.setValue('customProgramType', ''); }}>
                        <X className="ml-1 h-3 w-3" />
                        مسح
                    </Button>
                )}
            </div>
            <p className="text-sm text-muted-foreground -mt-2">اختر من القائمة أو أدخل مجالاً مخصصًا. لا يمكن اختيار الاثنين معاً.</p>
            <FormField control={form.control} name="programType" render={({ field }) => (
                <FormItem>
                    <Select onValueChange={(value) => { field.onChange(value); if (value) form.setValue('customProgramType', ''); }} value={field.value} disabled={!!customProgramType}>
                        <FormControl><SelectTrigger><SelectValue placeholder="اختر مجال البرنامج" /></SelectTrigger></FormControl>
                        <SelectContent>{programTypes.map(p => (<SelectItem key={p.value} value={p.value}><div className="flex items-center gap-2"><CategoryIcon name={p.icon} className="w-5 h-5" style={{ color: p.color }} /> {p.label}</div></SelectItem>))}</SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
            )} />
            <div className="relative flex items-center"><div className="flex-grow border-t border-border"></div><span className="flex-shrink mx-4 text-xs text-muted-foreground">أو</span><div className="flex-grow border-t border-border"></div></div>
            <FormField control={form.control} name="customProgramType" render={({ field }) => (
                <FormItem>
                    <FormControl><Input placeholder="أدخل مجال برنامج مخصص" {...field} onChange={(e) => { field.onChange(e); if (e.target.value) form.setValue('programType', undefined); }} disabled={!!programType} /></FormControl>
                    <FormMessage />
                </FormItem>
            )} />
        </div>

        <FormField control={form.control} name="positionsAvailable" render={({ field }) => (<FormItem><FormLabelIcon icon={Users} label="عدد المناصب (اختياري)" /><FormControl><Input placeholder="مثال: 10 مناصب" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />

        <FormField control={form.control} name="visaType" render={({ field }) => (
            <FormItem>
                <FormLabelIcon icon={Plane} label="نوع التأشيرة (اختياري)" />
                <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl><SelectTrigger><SelectValue placeholder="اختر نوع التأشيرة" /></SelectTrigger></FormControl>
                    <SelectContent>{visaTypeOptions.map(opt => (<SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>))}</SelectContent>
                </Select>
                <FormMessage />
            </FormItem>
        )} />
        
        <FormField control={form.control} name="targetAudience" render={({ field }) => (<FormItem><FormLabelIcon icon={Users} label="الفئة المستهدفة" /><FormControl><Input placeholder="طلاب، عمال، مهنيين..." {...field} /></FormControl><FormMessage /></FormItem>)} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <FormField control={form.control} name="targetCountry" render={({ field }) => (<FormItem><FormLabelIcon icon={Globe} label="الدولة المستهدفة" /><FormControl><Input placeholder="مثال: كندا" {...field} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="companyName" render={({ field }) => (<FormItem><FormLabelIcon icon={Building2} label="الجهة أو الشركة (اختياري)" /><FormControl><Input placeholder="مثال: Stefan Hair أو وزارة العمل الإسبانية" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
            <FormField control={form.control} name="city" render={({ field }) => (<FormItem><FormLabelIcon icon={MapPin} label="المدينة (اختياري)" /><FormControl><Input placeholder="مثال: مونتريال" {...field} /></FormControl><FormMessage /></FormItem>)} />
        </div>
        <FormField control={form.control} name="salary" render={({ field }) => (<FormItem><FormLabelIcon icon={Wallet} label="الأجر (اختياري)" /><FormControl><Input placeholder="مثال: 3000 دولار شهريا" {...field} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="deadline" render={({ field }) => (<FormItem><FormLabelIcon icon={Calendar} label="آخر أجل للتقديم (اختياري)" /><FormControl><Input placeholder="YYYY-MM-DD" {...field} /></FormControl><FormMessage /></FormItem>)} />
    </div>
  );

  const step2Content = (
     <div className="space-y-6">
        <FormField control={form.control} name="description" render={({ field }) => (<FormItem><FormLabelIcon icon={Info} label="وصف تفصيلي للبرنامج" /><FormControl><Textarea placeholder="تفاصيل حول فرصة الهجرة، مهام العمل، مدة البرنامج..." rows={3} {...field} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="availablePositions" render={({ field }) => (<FormItem><FormLabelIcon icon={Briefcase} label="المناصب المتاحة (اختياري)" /><FormControl><Textarea placeholder="قائمة بالوظائف أو المناصب المتاحة..." rows={3} {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="requirements" render={({ field }) => (<FormItem><FormLabelIcon icon={ClipboardList} label="الشروط والمؤهلات" /><FormControl><Textarea placeholder="العمر، الشهادة المطلوبة، اللغة، الحالة الصحية..." rows={3} {...field} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="experience" render={({ field }) => (<FormItem><FormLabelIcon icon={Award} label="الخبرة المطلوبة" /><FormControl><Textarea placeholder="سنوات الخبرة أو نوعها..." rows={3} {...field} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="tasks" render={({ field }) => (<FormItem><FormLabelIcon icon={CheckSquare} label="المهام المطلوبة (اختياري)" /><FormControl><Textarea placeholder="اكتب قائمة بالمهام والمسؤوليات للوظيفة..." rows={3} {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="featuresAndOpportunities" render={({ field }) => (<FormItem><FormLabelIcon icon={Target} label="المميزات والفرص" /><FormControl><Textarea placeholder="معلومات عن السكن، التأمين، فرص التدريب أو التوظيف بعد البرنامج..." rows={3} {...field} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="howToApply" render={({ field }) => (<FormItem><FormLabelIcon icon={HelpCircle} label="كيفية التقديم (اختياري)" /><FormControl><Textarea placeholder="اشرح هنا خطوات التقديم. مثلاً: أرسل سيرتك الذاتية إلى البريد الإلكتروني المذكور أعلاه." rows={3} {...field} /></FormControl><FormMessage /></FormItem>)} />
    </div>
  );

  const step3Content = (
     <div className="space-y-6">
        <FormField control={form.control} name="applyUrl" render={({ field }) => (<FormItem><FormLabelIcon icon={LinkIcon} label="رابط التقديم الرسمي" /><FormControl><Input type="url" placeholder="https://example.com/apply" {...field} /></FormControl><FormMessage /></FormItem>)} />
        <ExtraLinksField control={form.control} themeColor={sectionColor} />
        <Separator />
        <h3 className="font-semibold flex items-center gap-2 text-base md:text-lg"><Info className="h-5 w-5" style={{color: sectionColor}} />معلومات التواصل (اختياري)</h3>
        <FormField control={form.control} name="phone" render={({ field }) => (<FormItem><FormLabelIcon icon={Phone} label="رقم الهاتف" /><FormControl><Input placeholder="+xxxxxxxxxx" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="whatsapp" render={({ field }) => (<FormItem><FormLabelIcon icon={MessageSquare} label="رقم واتساب" /><FormControl><Input placeholder="+xxxxxxxxxx" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="email" render={({ field }) => (<FormItem><FormLabelIcon icon={Mail} label="البريد الإلكتروني" /><FormControl><Input type="email" placeholder="example@mail.com" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
        <FormField control={form.control} name="instagram" render={({ field }) => (<FormItem><FormLabelIcon icon={Instagram} label="حساب إنستغرام" /><FormControl><Input placeholder="username" {...field} value={field.value ?? ''} /></FormControl><FormMessage /></FormItem>)} />
        <FormMessage>{form.formState.errors.phone?.message}</FormMessage>
    </div>
  );

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
        <h2 className="text-xl font-bold border-b pb-2">المعلومات الأساسية</h2>
        {step1Content}
        <Separator />
        <h2 className="text-xl font-bold border-b pb-2">الوصف والمتطلبات</h2>
        {step2Content}
        <Separator />
        <h2 className="text-xl font-bold border-b pb-2">التواصل والتقديم</h2>
        {step3Content}

        <Button type="submit" disabled={isSubmitting} className="w-full mt-8 active:scale-95 transition-transform" size="lg" style={{backgroundColor: sectionColor}}>
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          حفظ التغييرات
        </Button>
      </form>
    </Form>
  );
}
