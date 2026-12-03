import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Users,
  TrendingUp,
  ShieldCheck,
  Download,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  BarChart3,
  Layers,
  Store,
  Briefcase,
  Building2,
  UserCheck,
  BellRing,
  X,
  Phone,
  Mail,
  MapPin,
  Send,
  HelpCircle,
  Shield,
  Globe
} from 'lucide-react';
import LanguageToggle from './LanguageToggle';
import ThemeToggle from './ThemeToggle';
import { AuthScreenMode } from './AuthPages';
import { BRAND, MeezanFlowLogo } from '../brand';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';

interface InteractiveLandingProps {
  language: 'en' | 'ur';
  setLanguage: (lang: 'en' | 'ur') => void;
  onOpenAuth: (mode: AuthScreenMode) => void;
  handleGoogleSignIn: () => void;
  isAuthLoading: boolean;
  showInstallBtn: boolean;
  handleInstallClick: () => void;
  t: any;
}

export default function InteractiveLanding({
  language,
  setLanguage,
  onOpenAuth,
  showInstallBtn,
  handleInstallClick,
  t
}: InteractiveLandingProps) {
  const prefersReduced = useReducedMotion();
  const [canHoverPointer, setCanHoverPointer] = useState(false);

  // Sticky navbar scroll state
  const [isScrolled, setIsScrolled] = useState(false);

  // Hero 3D stack pointer tilt state
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const [heroTilt, setHeroTilt] = useState({ rx: 0, ry: 0 });

  // Benefits Interactive Audience Tab State
  const [activeAudience, setActiveAudience] = useState<
    'shopkeepers' | 'smallbiz' | 'freelancers' | 'entrepreneurs'
  >('shopkeepers');

  // FAQ Accordion State
  const [faqOpenIndex, setFaqOpenIndex] = useState<number | null>(0);

  // Legal / Info Modal State (Privacy Policy / Terms of Service)
  const [legalModal, setLegalModal] = useState<'privacy' | 'terms' | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(hover: hover)');
      setCanHoverPointer(mq.matches);
      const listener = (ev: MediaQueryListEvent) => setCanHoverPointer(ev.matches);
      mq.addEventListener('change', listener);
      return () => mq.removeEventListener('change', listener);
    }
  }, []);

  const handleHeroMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHoverPointer || prefersReduced || !heroStageRef.current) return;
    const r = heroStageRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setHeroTilt({ rx: -y * 16, ry: x * 16 });
  };

  const resetHeroTilt = () => setHeroTilt({ rx: 0, ry: 0 });

  const smoothEase = [0.2, 0.8, 0.2, 1] as const;

  // Contact / Help form state
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [isSubmittingMessage, setIsSubmittingMessage] = useState(false);
  const [messageSuccess, setMessageSuccess] = useState(false);
  const [messageEmailSent, setMessageEmailSent] = useState(false);
  const [messageError, setMessageError] = useState('');
  const [fallbackMailtoUrl, setFallbackMailtoUrl] = useState('');

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setIsSubmittingMessage(true);
    setMessageError('');
    setMessageSuccess(false);

    const trimmedName = contactName.trim();
    const trimmedContact = contactEmail.trim();
    const trimmedSubject =
      contactSubject.trim() || `${BRAND.name} Support Inquiry from ${trimmedName}`;
    const trimmedMessage = contactMessage.trim();

    const encodedSubject = encodeURIComponent(trimmedSubject);
    const encodedBody = encodeURIComponent(
      `Name: ${trimmedName}\nContact: ${trimmedContact}\n\nMessage:\n${trimmedMessage}`
    );
    const mailtoHref = `mailto:mnomi4884@gmail.com?subject=${encodedSubject}&body=${encodedBody}`;

    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          contact: trimmedContact,
          subject: trimmedSubject,
          message: trimmedMessage
        })
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setMessageError(
          data?.error ||
            (language === 'en'
              ? 'Could not send inquiry right now. Please try the email link below.'
              : 'پیغام بھیجنے میں مسئلہ آیا۔ براہ کرم نیچے دیے گئے ای میل لنک سے رابطہ کریں۔')
        );
        setFallbackMailtoUrl(mailtoHref);
        return;
      }

      setMessageEmailSent(Boolean(data?.emailSent));
      setFallbackMailtoUrl(data?.emailSent ? '' : mailtoHref);
      setMessageSuccess(true);
      setContactName('');
      setContactEmail('');
      setContactSubject('');
      setContactMessage('');
    } catch {
      setMessageError(
        language === 'en'
          ? 'Network error while sending inquiry. Use the direct email button to send to mnomi4884@gmail.com.'
          : 'نیٹ ورک خرابی۔ براہ کرم براہ راست ای میل بٹن سے mnomi4884@gmail.com پر بھیجیں۔'
      );
      setFallbackMailtoUrl(mailtoHref);
    } finally {
      setIsSubmittingMessage(false);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Core Platform Capabilities (3x2 Grid)
  const features = [
    {
      icon: BookOpen,
      title: language === 'en' ? 'Digital Khata & Ledger Management' : 'ڈیجیٹل کھاتا اور لیجر مینجمنٹ',
      description:
        language === 'en'
          ? 'Maintain structured, error-free digital ledgers for every account with automatic running balance calculations and full audit logs.'
          : 'ہر گاہک اور کاروباری کھاتے کا منظم اور غلطی سے پاک ڈیجیٹل ریکارڈ رکھیں جہاں بقایا رقم خودکار طریقے سے اپ ڈیٹ ہوتی ہے۔',
      detail: language === 'en' ? 'Auto-calculated running balances' : 'خودکار چلنے والا بیلنس'
    },
    {
      icon: Users,
      title: language === 'en' ? 'Customer & Supplier Accounts' : 'کسٹمر اور سپلائر اکاؤنٹس',
      description:
        language === 'en'
          ? 'Dedicated directories for customers and wholesale suppliers. Track who owes you and what you owe vendors from one unified workspace.'
          : 'گاہکوں اور ہول سیل سپلائرز کے لیے الگ الگ منظم کھاتے۔ ایک ہی جگہ سے واجب الادا اور واجب الوصول رقوم کا مکمل حساب رکھیں۔',
      detail: language === 'en' ? 'Unified receivables & payables' : 'وصولی اور ادائیگی کا مکمل ریکارڈ'
    },
    {
      icon: TrendingUp,
      title: language === 'en' ? 'Credit & Debit Tracking' : 'کریڈٹ اور ڈیبٹ ٹریکنگ',
      description:
        language === 'en'
          ? 'Record credit sales (Udhaar), cash collections, and partial settlements in seconds. Filter transactions by date, type, or status.'
          : 'ادھار فروخت، نقد وصولی اور جزوی ادائیگیوں کا سیکنڈز میں اندراج کریں۔ تاریخ یا قسم کے لحاظ سے لین دین تلاش کریں۔',
      detail: language === 'en' ? 'Real-time double-entry logs' : 'فوری ڈبل انٹری حساب'
    },
    {
      icon: BellRing,
      title: language === 'en' ? 'Payment History & Due Reminders' : 'ادائیگی کی ہسٹری اور یاد دہانی',
      description:
        language === 'en'
          ? 'Set promised payment dates and dispatch polite, formatted payment reminders via SMS or WhatsApp with a single click.'
          : 'ایک کلک کے ذریعے ایس ایم ایس یا واٹس ایپ پر بقایا رقم کی باوقار یاد دہانی اور مکمل اسٹیٹمنٹ بھیجیں۔',
      detail: language === 'en' ? '1-click SMS & WhatsApp dispatch' : 'ایس ایم ایس اور واٹس ایپ یاد دہانی'
    },
    {
      icon: BarChart3,
      title: language === 'en' ? 'Invoicing, Inventory & Statements' : 'بلنگ، اسٹاک اور پی ڈی ایف اسٹیٹمنٹ',
      description:
        language === 'en'
          ? 'Monitor daily counter cash-in/cash-out, track low-stock inventory items, and export printable PDF customer statements anytime.'
          : 'روزانہ کی نقد آمد و خرچ، اسٹاک کی مالیت اور پی ڈی ایف کھاتا اسٹیٹمنٹس کسی بھی وقت حاصل کریں۔',
      detail: language === 'en' ? 'Exportable PDF statements' : 'پرنٹ ایبل پی ڈی ایف رپورٹس'
    },
    {
      icon: ShieldCheck,
      title: language === 'en' ? 'Secure Role Access & Cloud Backups' : 'محفوظ رسائی اور خودکار بیک اپ',
      description:
        language === 'en'
          ? 'Protected with Firebase Authentication, role-based access for Owners, Managers, and Staff, plus automatic pre-deletion backup checkpoints.'
          : 'فائر بیس سیکیورٹی، مالک اور عملے کے الگ اختیارات، اور ڈیٹا ڈیلیٹ ہونے سے پہلے خودکار بیک اپ کی مکمل سہولت۔',
      detail: language === 'en' ? 'Role-based access & cloud backups' : 'رول بیسڈ رسائی اور کلاؤڈ بیک اپ'
    }
  ];

  // Workflow Steps
  const workflowSteps = [
    {
      number: '01',
      icon: Layers,
      badge: language === 'en' ? 'Workspace Initialization' : 'کاروباری پروفائل کی تیاری',
      title: language === 'en' ? 'Initialize Your Business Workspace' : 'اپنا کاروباری اکاؤنٹ بنائیں',
      description:
        language === 'en'
          ? 'Sign up with email or Google, set your shop name, default currency (PKR), and role permissions for Owners, Managers, and Cashiers.'
          : 'اپنے ای میل یا گوگل اکاؤنٹ سے سائن اپ کریں، کاروبار کا نام درج کریں اور اپنے عملے کے اختیارات طے کریں۔',
      specs: [
        {
          label: language === 'en' ? 'Business Profile' : 'کاروبار کا نام',
          value: language === 'en' ? 'Verified Store Identity' : 'تصدیق شدہ کاروباری پروفائل'
        },
        {
          label: language === 'en' ? 'Primary Currency' : 'بنیادی کرنسی',
          value: 'PKR (Pakistani Rupee)'
        },
        {
          label: language === 'en' ? 'Access Control' : 'رسائی کا کنٹرول',
          value: language === 'en' ? 'Owner, Manager & Cashier' : 'مالک، مینیجر اور کیشیئر'
        }
      ],
      detail: language === 'en' ? 'Ready in under 60 seconds' : 'صرف 60 سیکنڈ میں تیار'
    },
    {
      number: '02',
      icon: Users,
      badge: language === 'en' ? 'Instant Ledger Entry' : 'فوری کھاتا اندراج',
      title: language === 'en' ? 'Add Customers & Log Transactions' : 'گاہک شامل کریں اور لین دین درج کریں',
      description:
        language === 'en'
          ? 'Create customer or supplier profiles with phone numbers and record credit sales, cash payments, or voice notes with instant balance updates.'
          : 'فون نمبر کے ساتھ گاہک یا سپلائر کا کھاتا کھولیں اور ادھار فروخت، نقد وصولی یا بل کا فوری اندراج کریں۔',
      specs: [
        {
          label: language === 'en' ? 'Party Directory' : 'گاہک کھاتا',
          value: language === 'en' ? 'Customer & Supplier Folders' : 'گاہک اور سپلائر فولڈرز'
        },
        {
          label: language === 'en' ? 'Entry Modes' : 'لین دین کی قسم',
          value: language === 'en' ? 'Credit, Debit & Voice Notes' : 'ادھار، وصولی اور وائس نوٹ'
        },
        {
          label: language === 'en' ? 'Ledger Math' : 'نیا بیلنس',
          value: language === 'en' ? 'Automatic Running Balance' : 'خودکار چلنے والا بیلنس'
        }
      ],
      detail: language === 'en' ? 'Zero manual calculation errors' : 'حساب کی غلطیوں سے پاک'
    },
    {
      number: '03',
      icon: CheckCircle2,
      badge: language === 'en' ? 'Receivables & Statements' : 'بقایا جات اور اسٹیٹمنٹ',
      title: language === 'en' ? 'Track Balances & Collect Faster' : 'بقایا جات ٹریک کریں اور ادائیگیاں سنبھالیں',
      description:
        language === 'en'
          ? 'Monitor live receivables on your dashboard, send 1-click WhatsApp or SMS due reminders, and download clean PDF account statements.'
          : 'ڈیش بورڈ پر کل واجب الادا رقم دیکھیں، واٹس ایپ یا ایس ایم ایس کے ذریعے یاد دہانی بھیجیں اور پی ڈی ایف اسٹیٹمنٹ ڈاؤن لوڈ کریں۔',
      specs: [
        {
          label: language === 'en' ? 'Collection Alerts' : 'بقایا دار گاہک',
          value: language === 'en' ? 'Overdue & Promised Date Tracking' : 'واجب الادا کھاتوں کی نشاندہی'
        },
        {
          label: language === 'en' ? 'Reminder Channel' : 'یاد دہانی کا ذریعہ',
          value: language === 'en' ? '1-Click WhatsApp & SMS Links' : 'فوری واٹس ایپ اور ایس ایم ایس'
        },
        {
          label: language === 'en' ? 'Statement Export' : 'اسٹیٹمنٹ رپورٹ',
          value: language === 'en' ? 'Printable PDF & JSON Backups' : 'پی ڈی ایف رپورٹ اور بیک اپ'
        }
      ],
      detail: language === 'en' ? 'Faster payment recovery' : 'بقایا جات کی تیز تر وصولی'
    }
  ];

  // Benefits by Business Type
  const audienceBenefits = {
    shopkeepers: {
      label: language === 'en' ? 'Retailers & Shopkeepers' : 'دکاندار اور کریانہ اسٹورز',
      icon: Store,
      headline:
        language === 'en'
          ? 'Built for high-volume daily counter operations and customer udhaar'
          : 'روزانہ کی دکان داری، نقد کاؤنٹر اور گاہکوں کے ادھار کے لیے بہترین',
      description:
        language === 'en'
          ? `Kiryana stores, medical pharmacies, hardware shops, and electronics dealers use ${BRAND.name} to eliminate forgotten credit entries and speed up daily counter closing.`
          : `کریانہ اسٹورز، میڈیکل فارمیسی، ہارڈویئر اور الیکٹرانکس کے تاجر بھولے ہوئے ادھار سے بچنے اور روزانہ کا حساب منٹوں میں مکمل کرنے کے لیے ${BRAND.name} استعمال کرتے ہیں۔`,
      points: [
        language === 'en'
          ? 'Find any customer balance in under 2 seconds by name or phone number'
          : 'نام یا فون نمبر کے ذریعے صرف 2 سیکنڈ میں کسی بھی گاہک کا بقایا چیک کریں',
        language === 'en'
          ? 'Separate daily cash drawer (Cash-In / Cash-Out) from long-term credit ledgers'
          : 'روزانہ کے گلے (کیش ان / کیش آؤٹ) کو طویل مدتی ادھار کھاتوں سے الگ رکھیں',
        language === 'en'
          ? 'Print clean thermal or A4 invoices and track low-stock inventory items'
          : 'کمپیوٹرائزڈ بل پرنٹ کریں اور کم ہونے والے اسٹاک پر فوری الرٹ حاصل کریں'
      ]
    },
    smallbiz: {
      label: language === 'en' ? 'Small Businesses & Traders' : 'چھوٹے کاروبار اور ہول سیلرز',
      icon: Building2,
      headline:
        language === 'en'
          ? 'Complete control over wholesale receivables and supplier payables'
          : 'ہول سیل وصولیوں اور سپلائر کی ادائیگیوں پر مکمل کنٹرول',
      description:
        language === 'en'
          ? 'Distributors, commission agents, and regional traders manage hundreds of party accounts alongside vendor payable schedules without hiring a full-time bookkeeper.'
          : 'ڈسٹری بیوٹرز اور ہول سیل تاجر بغیر کسی پیچیدہ اکاؤنٹنگ سافٹ ویئر کے سینکڑوں پارٹی کھاتوں اور سپلائر بلوں کو باآسانی سنبھالتے ہیں۔',
      points: [
        language === 'en'
          ? 'Assign Manager or Employee roles so staff can log entries without deleting records'
          : 'مینیجر یا عملے کے الگ اکاؤنٹس بنائیں تاکہ ریکارڈ محفوظ رہے',
        language === 'en'
          ? 'Send batch SMS reminders to all overdue parties before weekly collection rounds'
          : 'ہفتہ وار وصولی سے پہلے تمام بقایا دار پارٹیوں کو ایک ساتھ ایس ایم ایس بھیجیں',
        language === 'en'
          ? 'Automatic pre-deletion backups ensure zero data loss from accidental edits'
          : 'خودکار بیک اپ سسٹم کی بدولت کسی بھی غلطی کی صورت میں ڈیٹا ضائع نہیں ہوتا'
      ]
    },
    freelancers: {
      label: language === 'en' ? 'Freelancers & Service Providers' : 'فری لانسرز اور سروس پرووائیڈرز',
      icon: Briefcase,
      headline:
        language === 'en'
          ? 'Track client retainers, project milestones, and pending invoices effortlessly'
          : 'کلائنٹس کے پراجیکٹس، اقساط اور واجب الادا بلوں کا آسان حساب',
      description:
        language === 'en'
          ? 'Consultants, repair technicians, agencies, and contractors keep clear records of advance deposits, milestone billings, and operating expenses.'
          : 'کنسلٹنٹس، ٹھیکیدار اور سروس فراہم کرنے والے افراد ایڈوانس رقوم، بقایا اقساط اور اخراجات کا مکمل ریکارڈ رکھ سکتے ہیں۔',
      points: [
        language === 'en'
          ? 'Generate itemized client invoices with tax and discount calculations'
          : 'ٹیکس اور رعایت کے حساب کے ساتھ پیشہ ورانہ کلائنٹ انوائس تیار کریں',
        language === 'en'
          ? 'Share polite payment statements directly over WhatsApp or SMS'
          : 'واٹس ایپ یا ایس ایم ایس پر براہ راست بل اور بقایا اسٹیٹمنٹ شیئر کریں',
        language === 'en'
          ? 'Monitor net monthly income after deducting recurring operational expenses'
          : 'اخراجات نکال کر ماہانہ خالص آمدنی کا واضح گراف دیکھیں'
      ]
    },
    entrepreneurs: {
      label: language === 'en' ? 'Growing Entrepreneurs' : 'نئے کاروباری افراد',
      icon: UserCheck,
      headline:
        language === 'en'
          ? 'Audit-ready financial visibility across mobile and desktop devices'
          : 'موبائل اور کمپیوٹر دونوں پر کاروباری مالیات کی مکمل نگرانی',
      description:
        language === 'en'
          ? 'Modern founders scaling retail or distribution ventures get real-time financial clarity from anywhere, backed by cloud synchronization and Bilingual English/Urdu support.'
          : 'نئے کاروباری مالکان کہیں سے بھی اپنے موبائل یا لیپ ٹاپ پر کاروبار کی مالی صورتحال، منافع اور کیش فلو کو انگریزی یا اردو میں دیکھ سکتے ہیں۔',
      points: [
        language === 'en'
          ? 'Real-time revenue vs. expense visibility for informed purchasing decisions'
          : 'بہتر کاروباری فیصلوں کے لیے آمدنی اور اخراجات کا واضح موازنہ',
        language === 'en'
          ? 'One-click JSON & PDF exports for external tax filing or offline archiving'
          : 'ٹیکس یا آف لائن ریکارڈ کے لیے ایک کلک میں ڈیٹا ایکسپورٹ کریں',
        language === 'en'
          ? 'Installable Progressive Web App (PWA) for fast access on any phone or laptop'
          : 'موبائل یا کمپیوٹر کی ہوم اسکرین پر ایپ کی طرح انسٹال کرنے کی سہولت'
      ]
    }
  };

  // FAQ Items
  const faqItems = [
    {
      q:
        language === 'en'
          ? `How do I create an account and get started with ${BRAND.name}?`
          : `${BRAND.name} پر اکاؤنٹ کیسے بنایا جائے اور شروعات کیسے کریں؟`,
      a:
        language === 'en'
          ? 'Click "Get Started" in the navigation bar to create your business account using your email address and password, or sign in with Google in one click. Once signed in, you can immediately add customers, suppliers, and transactions.'
          : 'نیویگیشن بار میں "Get Started" پر کلک کریں اور اپنے ای میل یا گوگل اکاؤنٹ کے ذریعے سائن اپ کریں۔ اکاؤنٹ بنتے ہی آپ فوری طور پر گاہک، سپلائر اور لین دین شامل کر سکتے ہیں۔'
    },
    {
      q:
        language === 'en'
          ? 'How is my business and financial data kept secure?'
          : 'میرے کاروبار اور کھاتوں کا ڈیٹا کس طرح محفوظ رہتا ہے؟',
      a:
        language === 'en'
          ? `${BRAND.name} uses Firebase Authentication and strict access rules so only authorized users can access your workspace. Additionally, the built-in Safety & Backup Hub automatically creates a restore snapshot before any deletion and allows manual JSON backup downloads anytime.`
          : `${BRAND.name} فائر بیس سیکیورٹی اور سخت رسائی کے اصول استعمال کرتا ہے۔ اس کے علاوہ کسی بھی ریکارڈ کو حذف کرنے سے پہلے خودکار بیک اپ بنتا ہے اور آپ کسی بھی وقت مکمل بیک اپ فائل اپنے پاس ڈاؤن لوڈ بھی کر سکتے ہیں۔`
    },
    {
      q:
        language === 'en'
          ? 'How do I record customer credit (Udhaar) and payments?'
          : 'گاہک کا ادھار اور وصول شدہ رقم کیسے درج کی جاتی ہے؟',
      a:
        language === 'en'
          ? `Open the Customers tab, select or add a customer folder, and log either a Credit (Udhaar given) or Payment (Debit received) entry. ${BRAND.name} automatically calculates the updated running balance and reflects it across your dashboard receivables.`
          : 'کسٹمرز ٹیب میں جا کر گاہک کا فولڈر منتخب کریں اور ادھار (Credit) یا وصولی (Payment) کی رقم درج کریں۔ سسٹم خودکار طریقے سے نیا بقایا بیلنس اپ ڈیٹ کر دے گا۔'
    },
    {
      q:
        language === 'en'
          ? 'Can I send payment reminders and statements to customers?'
          : 'کیا میں بقایا دار گاہکوں کو ادائیگی کی یاد دہانی اور اسٹیٹمنٹ بھیج سکتا ہوں؟',
      a:
        language === 'en'
          ? 'Yes. Inside each customer folder, you can send formatted WhatsApp or SMS statements and reminders using that customer’s verified transaction records.'
          : 'جی ہاں! آپ کسی بھی گاہک کے فولڈر سے انفرادی طور پر واٹس ایپ یا ایس ایم ایس کے ذریعے مکمل اسٹیٹمنٹ اور یاد دہانی بھیج سکتے ہیں۔'
    },
    {
      q:
        language === 'en'
          ? 'Can my shop manager or cashier use the app with restricted permissions?'
          : 'کیا دکان کا مینیجر یا کیشیئر محدود اختیارات کے ساتھ ایپ استعمال کر سکتا ہے؟',
      a:
        language === 'en'
          ? `Yes. ${BRAND.name} supports three distinct roles: Owner (full analytics, backups, and deletion rights), Manager (inventory, billing, and ledger management), and Employee (daily transaction and cash book entry without destructive permissions).`
          : `جی بالکل۔ ${BRAND.name} میں تین درجے موجود ہیں: مالک (مکمل کنٹرول اور بیک اپ)، مینیجر (اسٹاک اور بلنگ)، اور ملازم (صرف روزانہ کا اندراج، ریکارڈ ڈیلیٹ کرنے کی اجازت کے بغیر)۔`
    }
  ];

  const currentAudience = audienceBenefits[activeAudience];
  const AudienceIcon = currentAudience.icon;

  return (
    <div className="flex-1 flex flex-col bg-[var(--bg)] text-[var(--ink)] font-sans selection:bg-[var(--gold)] selection:text-[var(--gi)]">
      {/* 1. STICKY NAVBAR */}
      <motion.header
        initial={prefersReduced ? false : { y: -28, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: smoothEase }}
        className={`sticky top-[env(safe-area-inset-top,0px)] z-50 transition-all duration-200 px-4 sm:px-6 ${
          isScrolled
            ? 'bg-[var(--bg)]/92 backdrop-blur-md border-b border-[var(--line)] shadow-sm'
            : 'bg-[var(--bg)]/88 backdrop-blur-md border-b border-[var(--line)]'
        }`}
      >
        <div className="max-w-[1120px] mx-auto h-[66px] flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 shrink-0 focus:outline-none"
          >
            <MeezanFlowLogo size="md" />
            <span className="text-[16px] sm:text-[19px] font-extrabold font-[var(--head)] tracking-tight text-[var(--ink)] whitespace-nowrap">
              {BRAND.name}
            </span>
          </a>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-[14px] font-medium text-[var(--mute)]">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'Features' : 'خصوصیات'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'How It Works' : 'طریقہ کار'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('benefits')}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'Benefits' : 'فوائد'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('faq')}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'FAQ' : 'سوالات'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('support')}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'Support' : 'مدد و رابطہ'}
            </button>
          </nav>

          {/* Actions Zone */}
          <div className="flex items-center gap-2 shrink-0">
            {showInstallBtn && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--line)] bg-transparent text-[var(--ink)] text-xs font-semibold hover:border-[var(--gold)] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[var(--gold)]" />
                <span>{t.installApp}</span>
              </button>
            )}
            <LanguageToggle language={language} setLanguage={setLanguage} />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hidden sm:inline-flex px-4 py-2 rounded-[10px] border border-[var(--line)] hover:border-[var(--gold)] bg-transparent text-[var(--ink)] text-[14px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'Login' : 'لاگ ان'}
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-[10px] bg-[var(--gold)] text-[var(--gi)] text-xs sm:text-[14px] font-semibold hover:-translate-y-0.5 hover:shadow-md transition-all cursor-pointer whitespace-nowrap"
            >
              {language === 'en' ? 'Get Started' : 'مفت شروع کریں'}
            </button>
          </div>
        </div>
      </motion.header>

      <main className="overflow-x-clip">
        {/* 2. HERO SECTION */}
        <section id="top" className="py-10 sm:py-14 lg:py-[72px] px-4 sm:px-6">
          <div className="max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-10 lg:gap-12 items-center">
            {/* Left Column: Headline, Lead, CTAs & Quiet Metadata */}
            <div className="text-start">
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, ease: smoothEase }}
                className="text-[13px] font-semibold text-[var(--gold)] mb-3.5 flex flex-wrap items-center gap-2"
              >
                <span>MeezanFlow Financial Suite</span>
                <span aria-hidden="true">·</span>
                <span>{language === 'en' ? 'Intelligent Business Ledger' : 'پاکستانی کاروبار کے لیے'}</span>
              </motion.div>

              <motion.h1
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.08, ease: smoothEase }}
                className="font-[var(--head)] font-extrabold text-[var(--ink)] tracking-[-0.02em] leading-[1.08] text-[clamp(36px,5.8vw,68px)]"
              >
                {language === 'en' ? (
                  <>
                    <span className="block">Every Account.</span>
                    <span className="block text-[var(--gold)]">Perfectly Balanced.</span>
                  </>
                ) : (
                  <>
                    <span className="block">ہر کھاتا۔</span>
                    <span className="block text-[var(--gold)]">مکمل توازن کے ساتھ۔</span>
                  </>
                )}
              </motion.h1>

              <motion.p
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.16, ease: smoothEase }}
                className="text-[17px] sm:text-[18px] text-[var(--mute)] max-w-[48ch] my-5 leading-relaxed"
              >
                {language === 'en'
                  ? 'Manage customer ledgers, automate credit and debit tracking, and send instant WhatsApp statements from one intelligent workspace.'
                  : 'ایک ہی جدید پلیٹ فارم سے گاہکوں کے کھاتے، ادھار و وصولی اور واٹس ایپ اسٹیٹمنٹس کو مکمل درستگی کے ساتھ منظم کریں۔'}
              </motion.p>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 28 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.24, ease: smoothEase }}
                className="flex flex-wrap items-center gap-3 mt-6"
              >
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] bg-[var(--gold)] text-[var(--gi)] font-semibold text-[15px] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_var(--gold)] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>{language === 'en' ? 'Get Started' : 'مفت اکاؤنٹ بنائیں'}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] border border-[var(--line)] hover:border-[var(--gold)] bg-transparent text-[var(--ink)] font-semibold text-[15px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{language === 'en' ? 'Login to Account' : 'لاگ ان کریں'}</span>
                </button>
              </motion.div>

              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.32, ease: smoothEase }}
                className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-[13.5px] text-[var(--mute)]"
              >
                <span className="ps-3 border-s-2 border-[var(--gold)]">
                  {language === 'en' ? 'Cloud-synced ledgers' : 'کلاؤڈ بیک اپ'}
                </span>
                <span className="ps-3 border-s-2 border-[var(--gold)]">
                  {language === 'en' ? 'WhatsApp PDF statements' : 'واٹس ایپ پی ڈی ایف رپورٹ'}
                </span>
                <span className="ps-3 border-s-2 border-[var(--gold)]">
                  {language === 'en' ? 'Firebase Authentication' : 'فائر بیس سیکیورٹی'}
                </span>
              </motion.div>
            </div>

            {/* Right Column: 3D Tilting Ledger Stack + Spinning Gold Emblem */}
            <motion.div
              ref={heroStageRef}
              onPointerMove={handleHeroMove}
              onPointerLeave={resetHeroTilt}
              initial={prefersReduced ? false : { opacity: 0, y: 36 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.2, ease: smoothEase }}
              className="grid place-items-center py-4 lg:py-0"
              style={{ perspective: '1200px' }}
            >
              <div
                className="relative w-full transition-transform duration-200 ease-out"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: prefersReduced
                    ? 'none'
                    : `rotateY(${heroTilt.ry}deg) rotateX(${heroTilt.rx}deg)`
                }}
              >
                {/* Depth Plate 1 */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-0 rounded-[22px] border border-[var(--line)] bg-[var(--bg2)] opacity-45 pointer-events-none"
                  style={{ transform: 'translateZ(-70px) translate(22px, 22px)' }}
                />
                {/* Depth Plate 2 */}
                <div
                  aria-hidden="true"
                  className="hidden sm:block absolute inset-0 rounded-[22px] border border-[var(--line)] bg-[var(--bg2)] opacity-80 pointer-events-none"
                  style={{ transform: 'translateZ(-35px) translate(11px, 11px)' }}
                />

                {/* Spinning Gold Meezan Seal */}
                <div
                  aria-hidden="true"
                  className={`hidden sm:grid place-items-center absolute -end-4 -top-6 w-[72px] h-[72px] rounded-full text-[var(--gi)] font-extrabold text-[26px] select-none shadow-[0_18px_30px_-10px_rgba(0,0,0,0.5)] z-10 ${
                    prefersReduced ? '' : 'mf-coin-spin'
                  }`}
                  style={{
                    background: 'radial-gradient(circle at 30% 30%, #f5de8a, var(--gold) 55%, #8a6a00)',
                    fontFamily: '"Noto Nastaliq Urdu", var(--head)'
                  }}
                >
                  م
                </div>

                {/* Main Promotional Image Frame */}
                <div className="relative rounded-[22px] overflow-hidden border border-[var(--line)] bg-[var(--card)] shadow-[0_40px_80px_-30px_rgba(0,0,0,0.6)]">
                  <img
                    src="/assets/aistudio/Shopkeeper_Promoting_Meezan_Flow_Card_b6c05299.png"
                    alt="Meezan Flow — Smart Digital Khata & Business Ledger"
                    className="w-full h-auto object-cover block"
                    loading="eager"
                  />
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 3. CORE PLATFORM CAPABILITIES (3x2 Grid with Alternating 3D Reveal) */}
        <section id="features" className="py-20 border-t border-[var(--line)] overflow-x-clip px-4 sm:px-6">
          <div className="max-w-[1120px] mx-auto">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: smoothEase }}
              className="max-w-[700px] mb-11 text-start"
            >
              <h2 className="text-[clamp(28px,4vw,46px)] font-extrabold text-[var(--ink)] leading-[1.15]">
                {language === 'en'
                  ? 'Everything you need to run a balanced financial workflow'
                  : 'مکمل اور شفاف کاروباری حساب کتاب چلانے کے لیے تمام ضروری فیچرز'}
              </h2>
              <p className="text-[var(--mute)] mt-3.5 text-base">
                {language === 'en'
                  ? 'Purpose-built financial tools that keep your customer receivables, supplier payables, and daily cash drawer accurate.'
                  : 'ایسے مالیاتی ٹولز جو آپ کے گاہکوں کے بقایا جات، سپلائرز کی ادائیگیوں اور روزانہ کی نقد رقم کو ہمیشہ درست رکھتے ہیں۔'}
              </p>
              <div className="text-[13px] font-semibold text-[var(--gold)] mt-3.5">
                {language === 'en' ? 'Core Platform Capabilities' : 'پلیٹ فارم کی بنیادی خصوصیات'}
              </div>
            </motion.div>

            <div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-start"
              style={{ perspective: '1100px' }}
            >
              {features.map((feat, idx) => {
                const Icon = feat.icon;
                const fromDown = idx % 2 === 1;
                return (
                  <motion.div
                    key={idx}
                    initial={
                      prefersReduced
                        ? false
                        : { opacity: 0, y: fromDown ? -42 : 42, rotateX: fromDown ? -12 : 12 }
                    }
                    whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                    viewport={{ once: true, amount: 0.12 }}
                    transition={{ duration: 0.75, delay: (idx % 3) * 0.08, ease: smoothEase }}
                    whileHover={canHoverPointer && !prefersReduced ? { y: -4 } : undefined}
                    className="group bg-[var(--card)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[18px] p-6 flex flex-col justify-between transition-colors shadow-sm"
                    style={{ transformStyle: 'preserve-3d' }}
                  >
                    <div>
                      <div className="h-10 w-10 rounded-[10px] bg-[var(--bg2)] border border-[var(--line)] text-[var(--gold)] flex items-center justify-center mb-4">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-[20px] font-bold text-[var(--ink)] mb-2.5 leading-snug">
                        {feat.title}
                      </h3>
                      <p className="text-[14.5px] text-[var(--mute)] mb-3.5 leading-relaxed">
                        {feat.description}
                      </p>
                    </div>
                    <b className="text-[13px] font-semibold text-[var(--gold)] pt-3 border-t border-dashed border-[var(--line)] block">
                      {feat.detail}
                    </b>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. MID-PAGE CALL-TO-ACTION BANNER */}
        <section className="pb-20 px-4 sm:px-6">
          <div className="max-w-[1120px] mx-auto">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: -36, rotateX: -10 }}
              whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.75, ease: smoothEase }}
              className="rounded-[24px] p-7 sm:p-11 flex flex-wrap gap-7 justify-between items-center border border-[#1d6a54] text-[#f4efe2]"
              style={{ background: 'linear-gradient(135deg, #022c22, #064e3b)' }}
            >
              <div className="max-w-[54ch] text-start">
                <div className="text-[13px] font-semibold text-[#e8c95a] mb-2">
                  {language === 'en' ? 'Start Your Digital Ledger Today' : 'آج ہی اپنا ڈیجیٹل کھاتا شروع کریں'}
                </div>
                <h2 className="text-[clamp(24px,3.2vw,36px)] font-extrabold text-[#f4efe2] my-2">
                  {language === 'en'
                    ? 'Ready to balance your business accounts?'
                    : 'کیا آپ اپنے کاروباری حساب کتاب کو متوازن بنانے کے لیے تیار ہیں؟'}
                </h2>
                <p className="text-[#c6e4d6] text-[15px] leading-relaxed">
                  {language === 'en'
                    ? 'Join shopkeepers, wholesalers, and business owners managing every rupee with zero paperwork.'
                    : 'ہزاروں دکانداروں اور تاجروں کی طرح اپنے کاروبار کے ہر روپے کا حساب مکمل اعتماد سے رکھیں۔'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] bg-[#d9b449] text-[#2b2200] font-semibold text-[15px] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_#d9b449] transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>{language === 'en' ? 'Get Started' : 'مفت اکاؤنٹ بنائیں'}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] border border-[#3b8a72] hover:border-[#e8c95a] text-[#f4efe2] font-semibold text-[15px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{language === 'en' ? 'Login' : 'لاگ ان کریں'}</span>
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 5. WORKSPACE INITIALIZATION & HOW IT WORKS (Stacked 90px 1fr 1fr Rows) */}
        <section id="how-it-works" className="py-20 border-t border-[var(--line)] overflow-x-clip px-4 sm:px-6">
          <div className="max-w-[1120px] mx-auto">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: smoothEase }}
              className="max-w-[700px] mb-11 text-start"
            >
              <h2 className="text-[clamp(28px,4vw,46px)] font-extrabold text-[var(--ink)] leading-[1.15]">
                {language === 'en'
                  ? 'Three simple steps from paper registers to structured digital accounts'
                  : 'کاغذی رجسٹر سے جدید ڈیجیٹل کھاتے تک صرف تین آسان مراحل'}
              </h2>
              <p className="text-[var(--mute)] mt-3.5 text-base">
                {language === 'en'
                  ? 'Set up your Workspace Initialization, add customer folders, and start tracking balances in minutes.'
                  : 'منٹوں میں اپنا کاروباری پروفائل تیار کریں، گاہک فولڈرز بنائیں اور بقایا جات ٹریک کریں۔'}
              </p>
              <div className="text-[13px] font-semibold text-[var(--gold)] mt-3.5">
                {language === 'en' ? 'Workspace Initialization & Setup' : 'کاروباری پروفائل اور طریقہ کار'}
              </div>
            </motion.div>

            <div className="space-y-4 text-start" style={{ perspective: '1100px' }}>
              {workflowSteps.map((step, index) => {
                const fromRight = index % 2 === 1;
                return (
                  <motion.div
                    key={step.number}
                    initial={
                      prefersReduced
                        ? false
                        : { opacity: 0, x: fromRight ? 54 : -54, rotateY: fromRight ? -16 : 16 }
                    }
                    whileInView={{ opacity: 1, x: 0, rotateY: 0 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.8, delay: index * 0.08, ease: smoothEase }}
                    className="grid grid-cols-1 lg:grid-cols-[90px_1fr_1fr] gap-5 lg:gap-7 p-6 sm:p-8 bg-[var(--card)] border border-[var(--line)] rounded-[20px] items-start"
                  >
                    <div className="font-[var(--head)] font-extrabold text-[48px] sm:text-[56px] text-[var(--gold)] leading-none tabular-nums">
                      {step.number}
                    </div>

                    <div>
                      <span className="text-[13px] font-semibold text-[var(--gold)] block mb-1">
                        {step.badge}
                      </span>
                      <h3 className="text-[24px] sm:text-[26px] font-bold text-[var(--ink)] my-1.5 leading-snug">
                        {step.title}
                      </h3>
                      <p className="text-[var(--mute)] text-[15px] mb-3.5 leading-relaxed">
                        {step.description}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenAuth('signup')}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--gold)] hover:underline cursor-pointer"
                      >
                        <span>{language === 'en' ? 'Get Started' : 'شروع کریں'}</span>
                        <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                      </button>
                    </div>

                    <div>
                      {step.specs.map((spec, sIdx) => (
                        <div
                          key={sIdx}
                          className={`flex justify-between gap-3.5 py-2.5 text-[14px] ${
                            sIdx === 0 ? 'border-t-0 pt-0' : 'border-t border-dashed border-[var(--line)]'
                          }`}
                        >
                          <span className="text-[var(--mute)]">{spec.label}</span>
                          <b className="text-end font-semibold text-[var(--ink)]">{spec.value}</b>
                        </div>
                      ))}
                      <div className="border-t border-dashed border-[var(--line)] pt-2.5 mt-1 text-[13px] font-semibold text-[var(--gold)]">
                        {step.detail}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. BENEFITS & PAPER-VS-MEEZANFLOW COMPARISON */}
        <section id="benefits" className="py-20 border-t border-[var(--line)] overflow-x-clip px-4 sm:px-6">
          <div className="max-w-[1120px] mx-auto">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: smoothEase }}
              className="max-w-[700px] mb-10 text-start"
            >
              <h2 className="text-[clamp(28px,4vw,46px)] font-extrabold text-[var(--ink)] leading-[1.15]">
                {language === 'en'
                  ? 'Built for shopkeepers, wholesalers, small businesses, and independent owners'
                  : 'دکانداروں، چھوٹے کاروباروں، ہول سیلرز اور تاجروں کے لیے یکساں مفید'}
              </h2>
              <p className="text-[var(--mute)] mt-3.5 text-base">
                {language === 'en'
                  ? 'Reduce manual bookkeeping overhead, eliminate calculation mistakes, and keep every account statement ready at a moment’s notice.'
                  : 'دفتری کاغذی کارروائی کم کریں، حساب کی غلطیوں کا خاتمہ کریں اور ہر گاہک کا کھاتا ہمیشہ تیار رکھیں۔'}
              </p>
              <div className="text-[13px] font-semibold text-[var(--gold)] mt-3.5">
                {language === 'en' ? 'Designed for Modern Businesses' : 'پاکستانی کاروباروں کی ضرورت کے مطابق'}
              </div>
            </motion.div>

            {/* Pill Selector Tabs */}
            <div className="flex flex-wrap gap-2 mb-6" role="tablist">
              {(
                [
                  { id: 'shopkeepers', label: language === 'en' ? 'Shopkeepers & Retail' : 'دکاندار اور ریٹیل' },
                  { id: 'smallbiz', label: language === 'en' ? 'Small Businesses & Wholesalers' : 'چھوٹے کاروبار اور ہول سیلرز' },
                  { id: 'freelancers', label: language === 'en' ? 'Freelancers & Services' : 'فری لانسرز' },
                  { id: 'entrepreneurs', label: language === 'en' ? 'Independent Owners' : 'کاروباری مالکان' }
                ] as const
              ).map((tab) => {
                const isActive = activeAudience === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveAudience(tab.id)}
                    className={`px-4 py-2 rounded-full text-[14px] font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-[var(--gold)] text-[var(--gi)] border-[var(--gold)] font-semibold'
                        : 'bg-transparent text-[var(--ink)] border-[var(--line)] hover:border-[var(--gold)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_0.9fr] gap-5 text-start" style={{ perspective: '1100px' }}>
              {/* Left Benefit Card */}
              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[20px] p-6 sm:p-8 flex flex-col justify-between">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeAudience}
                    initial={prefersReduced ? false : { opacity: 0, y: 20, rotateX: 8 }}
                    animate={{ opacity: 1, y: 0, rotateX: 0 }}
                    exit={prefersReduced ? undefined : { opacity: 0, y: -12 }}
                    transition={{ duration: 0.4, ease: smoothEase }}
                  >
                    <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--gold)] mb-3">
                      <AudienceIcon className="h-4 w-4" />
                      <span>{currentAudience.label}</span>
                    </div>

                    <h3 className="text-[22px] sm:text-[24px] font-bold text-[var(--ink)] mb-3 leading-snug">
                      {currentAudience.headline}
                    </h3>

                    <p className="text-[var(--mute)] text-[14.5px] leading-relaxed">
                      {currentAudience.description}
                    </p>

                    <ul className="mt-5 p-0 list-none">
                      {currentAudience.points.map((pt, i) => (
                        <li
                          key={i}
                          className="relative ps-5 py-3 border-t border-dashed border-[var(--line)] text-[14.5px] text-[var(--ink)]"
                        >
                          <span
                            aria-hidden="true"
                            className="absolute start-0 top-5 w-2 h-2 rounded-[2px] bg-[var(--gold)]"
                          />
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>

                <div className="pt-5 mt-5 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-[13px] text-[var(--mute)]">
                    {language === 'en' ? 'Ready for desktop & mobile browsers' : 'موبائل اور کمپیوٹر دونوں پر دستیاب'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[var(--gold)] hover:underline cursor-pointer"
                  >
                    <span>{language === 'en' ? `Start with ${BRAND.name}` : 'اپنا اکاؤنٹ بنائیں'}</span>
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </button>
                </div>
              </div>

              {/* Right Column: Paper Register vs MeezanFlow Comparison */}
              <div className="bg-[var(--card)] border border-[var(--line)] rounded-[20px] p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <h3 className="text-[22px] sm:text-[24px] font-bold text-[var(--ink)] mb-4 leading-snug">
                    {language === 'en'
                      ? 'Why businesses switch from paper registers'
                      : `کاغذی رجسٹر کے مقابلے میں ${BRAND.name} کے فوائد`}
                  </h3>

                  <div>
                    {[
                      {
                        aspect: language === 'en' ? 'Balance Calculation' : 'بیلنس کا حساب',
                        manual: language === 'en' ? 'Manual calculator totaling' : 'کیلکولیٹر سے دستی جمع تفریق',
                        digital: language === 'en' ? 'Instant automated ledger math' : 'خودکار اور غلطی سے پاک حساب'
                      },
                      {
                        aspect: language === 'en' ? 'Customer Statements' : 'بقایا کی یاد دہانی',
                        manual: language === 'en' ? 'Individual phone calls' : 'ایک ایک گاہک کو فون کال',
                        digital: language === 'en' ? '1-click WhatsApp & SMS statements' : 'ایک کلک میں واٹس ایپ اور ایس ایم ایس'
                      },
                      {
                        aspect: language === 'en' ? 'Record Safety' : 'ریکارڈ کا تحفظ',
                        manual: language === 'en' ? 'Risk of lost or damaged pages' : 'رجسٹر گم یا خراب ہونے کا خطرہ',
                        digital: language === 'en' ? 'Cloud sync & JSON rollback backups' : 'کلاؤڈ اور خودکار بیک اپ تحفظ'
                      },
                      {
                        aspect: language === 'en' ? 'Account Search' : 'کھاتا تلاش کرنا',
                        manual: language === 'en' ? 'Flipping through index pages' : 'صفحات پلٹ کر نام ڈھونڈنا',
                        digital: language === 'en' ? 'Instant search by name or phone' : 'نام یا نمبر سے فوری تلاش'
                      }
                    ].map((cmp, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 py-3 border-t border-dashed border-[var(--line)] text-[13.5px]"
                      >
                        <div className="sm:col-span-2 font-semibold text-[14px] text-[var(--ink)]">
                          {cmp.aspect}
                        </div>
                        <div className="text-[var(--mute)] line-through">
                          <small className="block text-[11.5px] no-underline text-[var(--mute)] mb-0.5">
                            {language === 'en' ? 'Paper Register' : 'کاغذی رجسٹر'}
                          </small>
                          {cmp.manual}
                        </div>
                        <div className="text-[var(--good)] font-semibold">
                          <small className="block text-[11.5px] font-normal text-[var(--mute)] mb-0.5">
                            {BRAND.name}
                          </small>
                          {cmp.digital}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. FAQ ACCORDION */}
        <section id="faq" className="py-20 border-t border-[var(--line)] px-4 sm:px-6">
          <div className="max-w-[1120px] mx-auto">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: smoothEase }}
              className="max-w-[700px] mb-10 text-start"
            >
              <div className="text-[13px] font-semibold text-[var(--gold)] mb-2">
                {language === 'en' ? 'Frequently Asked Questions' : 'عام پوچھے جانے والے سوالات'}
              </div>
              <h2 className="text-[clamp(28px,4vw,44px)] font-extrabold text-[var(--ink)] leading-[1.15]">
                {language === 'en'
                  ? `Answers to common questions about ${BRAND.name}`
                  : `${BRAND.name} کے بارے میں اہم سوالات کے جوابات`}
              </h2>
            </motion.div>

            <div className="border-t border-[var(--line)] text-start">
              {faqItems.map((item, idx) => {
                const isOpen = faqOpenIndex === idx;
                return (
                  <div key={idx} className="border-b border-[var(--line)]">
                    <button
                      type="button"
                      onClick={() => setFaqOpenIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-4 py-5 text-start font-semibold text-[16.5px] sm:text-[17px] text-[var(--ink)] hover:text-[var(--gold)] transition-colors cursor-pointer"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 text-[var(--gold)] shrink-0 transition-transform duration-300 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div
                      className="grid transition-[grid-template-rows] duration-400 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                      style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                    >
                      <div className="overflow-hidden">
                        <p className="pb-5 text-[15px] text-[var(--mute)] max-w-[70ch] leading-relaxed">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. SUPPORT, HELPLINES & REAL INQUIRY FORM */}
        <section id="support" className="py-20 border-t border-[var(--line)] overflow-x-clip px-4 sm:px-6">
          <div className="max-w-[1120px] mx-auto text-start">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 36 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: smoothEase }}
              className="max-w-[700px] mb-10"
            >
              <h2 className="text-[clamp(28px,4vw,44px)] font-extrabold text-[var(--ink)] leading-[1.15]">
                {language === 'en'
                  ? 'We are here to support your business every step of the way'
                  : 'ہم آپ کے کاروباری سفر کے ہر قدم پر آپ کی رہنمائی کے لیے حاضر ہیں'}
              </h2>
              <p className="text-[var(--mute)] mt-3.5 text-base">
                {language === 'en'
                  ? 'Reach our dedicated merchant assistance team via direct hotlines, WhatsApp, verified office addresses, or send us a message below.'
                  : 'کسی بھی رہنمائی کے لیے ہمارے ہیلپ لائن نمبرز، واٹس ایپ، تصدیق شدہ دفتری پتہ پر رابطہ کریں یا نیچے پیغام ارسال کریں۔'}
              </p>
              <div className="text-[13px] font-semibold text-[var(--gold)] mt-3.5">
                {language === 'en' ? 'Support & Help Desk' : 'ہیلپ ڈیسک و رابطہ'}
              </div>
            </motion.div>

            {/* HELPLINES */}
            <h3 className="text-[13px] tracking-[0.08em] text-[var(--mute)] font-semibold mb-3.5 uppercase">
              HELPLINES
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mb-8">
              {[
                {
                  title: language === 'en' ? 'Primary Merchant Helpline' : 'پرائمری مرچنٹ ہیلپ لائن',
                  number: '0322-1758735',
                  telHref: 'tel:+923221758735',
                  timing: language === 'en' ? 'Mon – Sat: 9:00 AM – 9:00 PM' : 'پیر تا ہفتہ: صبح 9 تا رات 9 بجے',
                  badge: language === 'en' ? 'Primary Line' : 'مین لائن',
                  icon: Phone
                },
                {
                  title: language === 'en' ? 'Direct Mobile Helpline' : 'ڈائریکٹ موبائل ہیلپ لائن',
                  number: '0303-0028281',
                  telHref: 'tel:+923030028281',
                  timing: language === 'en' ? 'Priority Mobile Support' : 'فوری موبائل رابطہ سروس',
                  badge: language === 'en' ? 'Direct Line' : 'موبائل لائن',
                  icon: Phone
                },
                {
                  title: language === 'en' ? 'Urdu & Onboarding Support' : 'اردو و آن بورڈنگ ہیلپ لائن',
                  number: '0322-1758735',
                  telHref: 'tel:+923221758735',
                  timing: language === 'en' ? 'Mon – Sat: 9:00 AM – 9:00 PM' : 'پیر تا ہفتہ: صبح 9 تا رات 9 بجے',
                  badge: language === 'en' ? 'Urdu & English' : 'اردو و انگریزی',
                  icon: Globe
                }
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <a
                    key={idx}
                    href={item.telHref}
                    className="bg-[var(--card)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[16px] p-5 flex flex-col justify-between transition-colors group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <small className="text-[12.5px] font-semibold text-[var(--gold)]">
                          {item.badge}
                        </small>
                        <Icon className="h-4 w-4 text-[var(--gold)]" />
                      </div>
                      <h4 className="text-[17px] font-bold text-[var(--ink)] mb-1">{item.title}</h4>
                      <p className="text-[16px] font-mono font-bold text-[var(--ink)] tabular-nums">
                        {item.number}
                      </p>
                    </div>
                    <p className="text-[13px] text-[var(--mute)] mt-3 pt-2.5 border-t border-dashed border-[var(--line)]">
                      {item.timing}
                    </p>
                  </a>
                );
              })}
            </div>

            {/* OTHER CHANNELS */}
            <h3 className="text-[13px] tracking-[0.08em] text-[var(--mute)] font-semibold mt-8 mb-3.5 uppercase">
              OTHER CHANNELS
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 mb-8">
              {[
                {
                  title: language === 'en' ? 'Official WhatsApp Support' : 'آفیشل واٹس ایپ سپورٹ',
                  detail: '0322-1758735',
                  actionText: language === 'en' ? 'Chat on WhatsApp' : 'واٹس ایپ پر میسج کریں',
                  url: 'https://wa.me/923221758735',
                  isExternal: true,
                  isFaq: false,
                  icon: Users,
                  hint: language === 'en' ? 'Instant voice & text support' : 'فوری ٹیکسٹ و وائس سپورٹ'
                },
                {
                  title: language === 'en' ? 'Email Support & Inquiries' : 'ای میل سپورٹ و رابطہ',
                  detail: 'mnomi4884@gmail.com',
                  actionText: language === 'en' ? 'Send Email' : 'ای میل بھیجیں',
                  url: 'mailto:mnomi4884@gmail.com',
                  isExternal: false,
                  isFaq: false,
                  icon: Mail,
                  hint: language === 'en' ? 'Direct email assistance' : 'براہ راست ای میل سپورٹ'
                },
                {
                  title: language === 'en' ? 'Merchant Guide & FAQ' : 'مرچنٹ گائیڈ و عام سوالات',
                  detail: language === 'en' ? 'Frequently Asked Questions' : 'عام سوالات اور رہنمائی',
                  actionText: language === 'en' ? 'Explore Guides' : 'رہنمائی دیکھیں',
                  url: '#faq',
                  isExternal: false,
                  isFaq: true,
                  icon: HelpCircle,
                  hint: language === 'en' ? 'Platform answers & workflows' : 'طریقہ کار اور جوابات'
                }
              ].map((channel, idx) => {
                const Icon = channel.icon;
                return (
                  <a
                    key={idx}
                    href={channel.url}
                    target={channel.isExternal ? '_blank' : undefined}
                    rel={channel.isExternal ? 'noopener noreferrer' : undefined}
                    onClick={(e) => {
                      if (channel.isFaq) {
                        e.preventDefault();
                        scrollToSection('faq');
                      }
                    }}
                    className="bg-[var(--card)] border border-[var(--line)] hover:border-[var(--gold)] rounded-[16px] p-5 flex flex-col justify-between transition-colors group"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <small className="text-[12.5px] font-semibold text-[var(--gold)]">
                          {channel.hint}
                        </small>
                        <Icon className="h-4 w-4 text-[var(--gold)]" />
                      </div>
                      <h4 className="text-[17px] font-bold text-[var(--ink)] mb-1">{channel.title}</h4>
                      <p className="text-[14.5px] font-medium text-[var(--mute)] break-all">
                        {channel.detail}
                      </p>
                    </div>
                    <span className="mt-3 pt-2.5 border-t border-dashed border-[var(--line)] inline-flex items-center gap-1 text-[14px] font-semibold text-[var(--gold)]">
                      <span>{channel.actionText}</span>
                      <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                    </span>
                  </a>
                );
              })}
            </div>

            {/* REGULATORY ESCALATION */}
            <div className="bg-[var(--card)] border border-[var(--line)] rounded-[16px] p-5 sm:p-6 mt-8">
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-8">
                  <small className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--gold)] mb-1.5">
                    <Shield className="h-3.5 w-3.5" />
                    <span>REGULATORY ESCALATION</span>
                  </small>
                  <h4 className="text-[19px] font-bold text-[var(--ink)] mb-1.5">
                    {language === 'en'
                      ? 'Direct Priority Escalation & Issue Resolution'
                      : 'فوری شکایت و تکنیکی معاونت'}
                  </h4>
                  <p className="text-[14px] text-[var(--mute)] leading-relaxed">
                    {language === 'en'
                      ? 'If you experience an urgent account, sync, or billing issue, reach out directly by email or phone for priority resolution.'
                      : 'اگر آپ کو اکاؤنٹ، سنک یا بلنگ سے متعلق کوئی فوری مسئلہ پیش آئے تو براہ راست ای میل یا فون نمبر پر رابطہ کریں۔'}
                  </p>
                </div>
                <div className="md:col-span-4 bg-[var(--bg2)] rounded-[12px] p-4 border border-[var(--line)] space-y-2 text-[13px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mute)]">Support Email:</span>
                    <a
                      href="mailto:mnomi4884@gmail.com"
                      className="font-semibold text-[var(--gold)] hover:underline truncate"
                    >
                      mnomi4884@gmail.com
                    </a>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mute)]">Direct Line:</span>
                    <a
                      href="tel:+923221758735"
                      className="font-mono font-semibold text-[var(--ink)] hover:text-[var(--gold)] tabular-nums"
                    >
                      0322-1758735
                    </a>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--mute)]">Alternate Line:</span>
                    <a
                      href="tel:+923030028281"
                      className="font-mono font-semibold text-[var(--ink)] hover:text-[var(--gold)] tabular-nums"
                    >
                      0303-0028281
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* LOCATION & OPERATIONS (REMOTE) */}
            <h3 className="text-[13px] tracking-[0.08em] text-[var(--mute)] font-semibold mt-9 mb-3.5 uppercase">
              LOCATION &amp; OPERATIONS
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {[
                {
                  city: language === 'en' ? 'Remote Operations Desk' : 'ریموٹ آپریشنز ڈیسک',
                  address:
                    language === 'en'
                      ? '100% Remote — Supporting retail shops, wholesalers & businesses nationwide online.'
                      : 'مکمل طور پر ریموٹ (آن لائن) — پاکستان بھر کے دکانداروں اور کاروباروں کے لیے۔',
                  contact: '0322-1758735',
                  timing: 'Mon – Sat: 9:00 AM – 9:00 PM',
                  badge: language === 'en' ? 'Remote' : 'ریموٹ'
                },
                {
                  city: language === 'en' ? 'Remote Digital Support' : 'ریموٹ ڈیجیٹل سپورٹ',
                  address:
                    language === 'en'
                      ? 'Remote onboarding, live troubleshooting & backup assistance via Phone, WhatsApp & Email (mnomi4884@gmail.com).'
                      : 'فون، واٹس ایپ اور ای میل (mnomi4884@gmail.com) کے ذریعے فوری آن لائن معاونت۔',
                  contact: '0303-0028281',
                  timing: 'Online & Phone Assistance',
                  badge: language === 'en' ? 'Online Hub' : 'آن لائن سپورٹ'
                }
              ].map((office, idx) => (
                <div
                  key={idx}
                  className="bg-[var(--card)] border border-[var(--line)] rounded-[16px] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <small className="text-[12.5px] font-semibold text-[var(--gold)]">
                        {office.badge}
                      </small>
                      <MapPin className="h-4 w-4 text-[var(--gold)]" />
                    </div>
                    <h4 className="text-[17px] font-bold text-[var(--ink)]">{office.city}</h4>
                    <p className="text-[14px] text-[var(--mute)] mt-1.5 leading-relaxed">
                      {office.address}
                    </p>
                  </div>
                  <div className="mt-3.5 pt-2.5 border-t border-dashed border-[var(--line)] flex flex-wrap items-center justify-between gap-2 text-[13px]">
                    <span className="font-mono font-semibold text-[var(--gold)] tabular-nums">
                      {office.contact}
                    </span>
                    <span className="text-[var(--mute)]">{office.timing}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* SEND US A MESSAGE */}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-9 mb-3.5">
              <h3 className="text-[13px] tracking-[0.08em] text-[var(--mute)] font-semibold uppercase">
                SEND US A MESSAGE
              </h3>
              <a
                href="mailto:mnomi4884@gmail.com"
                className="text-xs font-semibold text-[var(--gold)] hover:underline"
              >
                {language === 'en'
                  ? 'All inquiries are delivered to mnomi4884@gmail.com'
                  : 'تمام سوالات براہ راست mnomi4884@gmail.com پر موصول ہوتے ہیں'}
              </a>
            </div>

            <div className="bg-[var(--card)] border border-[var(--line)] rounded-[20px] p-6 sm:p-8">
              <form onSubmit={handleSendMessage} className="grid gap-4 max-w-[660px]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[13px] text-[var(--mute)] mb-1.5">
                      {language === 'en' ? 'Your Name' : 'آپ کا نام'} *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      placeholder={language === 'en' ? 'e.g. Tariq Mehmood' : 'مثال: طارق محمود'}
                      className="w-full px-3.5 py-2.5 text-[15px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[13px] text-[var(--mute)] mb-1.5">
                      {language === 'en' ? 'Email or Mobile Number' : 'ای میل یا موبائل نمبر'} *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder={language === 'en' ? 'e.g. 0300-1234567 or you@gmail.com' : 'مثال: 03001234567'}
                      className="w-full px-3.5 py-2.5 text-[15px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[13px] text-[var(--mute)] mb-1.5">
                    {language === 'en' ? 'Subject / Inquiry Category' : 'موضوع / سوال کی قسم'}
                  </label>
                  <input
                    type="text"
                    value={contactSubject}
                    onChange={(e) => setContactSubject(e.target.value)}
                    placeholder={language === 'en' ? 'e.g. Customer Ledger Sync or Billing' : 'مثال: کھاتا سنک یا بلنگ'}
                    className="w-full px-3.5 py-2.5 text-[15px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)]"
                  />
                </div>

                <div>
                  <label className="block text-[13px] text-[var(--mute)] mb-1.5">
                    {language === 'en' ? 'Your Message' : 'آپ کا پیغام'} *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Describe how we can assist your business...'
                        : 'ہمیں تفصیل سے بتائیں ہم آپ کے کاروبار کی کیسے مدد کر سکتے ہیں...'
                    }
                    className="w-full px-3.5 py-2.5 text-[15px] rounded-[10px] border border-[var(--line)] bg-[var(--bg2)] text-[var(--ink)] placeholder-[var(--mute)]/70 focus:border-[var(--gold)] resize-none"
                  />
                </div>

                <div className="pt-1 flex flex-wrap items-center gap-4">
                  <button
                    type="submit"
                    disabled={isSubmittingMessage}
                    className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[10px] bg-[var(--gold)] text-[var(--gi)] text-[14.5px] font-semibold hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-8px_var(--gold)] transition-all cursor-pointer disabled:opacity-50"
                  >
                    <span>
                      {isSubmittingMessage
                        ? language === 'en'
                          ? 'Sending Message...'
                          : 'پیغام بھیجا جا رہا ہے...'
                        : language === 'en'
                        ? 'Send Message'
                        : 'پیغام بھیجیں'}
                    </span>
                    <Send className="h-4 w-4" />
                  </button>

                  {messageSuccess && (
                    <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-semibold text-[var(--good)]">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>
                        {messageEmailSent
                          ? language === 'en'
                            ? 'Inquiry sent directly to mnomi4884@gmail.com!'
                            : 'آپ کا پیغام براہ راست mnomi4884@gmail.com پر بھیج دیا گیا ہے!'
                          : language === 'en'
                          ? 'Inquiry recorded for mnomi4884@gmail.com!'
                          : 'آپ کا پیغام mnomi4884@gmail.com کے لیے محفوظ کر لیا گیا ہے!'}
                      </span>
                      {fallbackMailtoUrl && (
                        <a href={fallbackMailtoUrl} className="underline font-bold text-[var(--gold)]">
                          {language === 'en' ? 'Open Email App' : 'ای میل ایپ کھولیں'}
                        </a>
                      )}
                    </div>
                  )}

                  {messageError && (
                    <div className="flex flex-wrap items-center gap-2.5 text-[13px] font-semibold text-[#b91c1c] dark:text-[#f08a6b]">
                      <span>{messageError}</span>
                      {fallbackMailtoUrl && (
                        <a href={fallbackMailtoUrl} className="underline font-bold">
                          {language === 'en' ? 'Send via Email App' : 'ای میل ایپ سے بھیجیں'}
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* 9. SITE DIRECTORY & LEGAL LINKS */}
      <section
        aria-label="Site directory"
        className="bg-[var(--bg2)] border-t border-[var(--line)] py-11 px-4 sm:px-6 text-start"
      >
        <div className="max-w-[1120px] mx-auto grid grid-cols-1 md:grid-cols-[1.4fr_1fr_1fr] gap-8">
          <div>
            <div className="flex items-center gap-2.5 font-extrabold text-[19px] font-[var(--head)] text-[var(--ink)]">
              <MeezanFlowLogo size="sm" />
              <span>{BRAND.name}</span>
            </div>
            <p className="text-sm font-semibold text-[var(--gold)] my-2">
              {BRAND.getTagline(language)}
            </p>
            <p className="text-[14px] text-[var(--mute)] max-w-[40ch] leading-relaxed">
              {language === 'en'
                ? 'Modern business accounting, customer credit folders, cash book management, and invoicing for small businesses, shopkeepers, and wholesalers.'
                : 'پاکستان بھر کے کاروباروں، دکانداروں اور ہول سیلرز کے لیے جدید اکاؤنٹنگ، ادھار ٹریکنگ، کیش بک اور انوائس مینجمنٹ سسٹم۔'}
            </p>
          </div>

          <div>
            <h4 className="text-[15px] font-bold text-[var(--ink)] mb-2.5">
              {language === 'en' ? 'Product' : 'پروڈکٹ'}
            </h4>
            <ul className="list-none p-0 m-0 space-y-1.5 text-[14.5px]">
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('features')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'Features' : 'خصوصیات'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('how-it-works')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'How It Works' : 'طریقہ کار'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('benefits')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'Benefits' : 'فوائد'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('faq')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'FAQ' : 'عام سوالات'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => scrollToSection('support')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'Support & Helplines' : 'مدد و ہیلپ لائن'}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-[15px] font-bold text-[var(--ink)] mb-2.5">
              {language === 'en' ? 'Account & Legal' : 'اکاؤنٹ اور قانونی معلومات'}
            </h4>
            <ul className="list-none p-0 m-0 space-y-1.5 text-[14.5px]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'Merchant Login' : 'مرچنٹ لاگ ان'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'Create Free Account' : 'مفت اکاؤنٹ بنائیں'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('privacy')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'Privacy Policy' : 'پرائیویسی پالیسی'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setLegalModal('terms')}
                  className="text-[var(--mute)] hover:text-[var(--ink)] py-1 transition-colors cursor-pointer"
                >
                  {language === 'en' ? 'Terms of Service' : 'شرائط و ضوابط'}
                </button>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Privacy Policy / Terms of Service Modal */}
      {legalModal && (
        <div className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-xs grid place-items-center p-4 overflow-auto">
          <div className="bg-[var(--card)] border border-[var(--line)] rounded-[20px] max-w-[520px] w-full p-7 shadow-2xl text-start space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <h3 className="text-[22px] font-bold text-[var(--ink)]">
                {legalModal === 'privacy'
                  ? language === 'en'
                    ? `Privacy Policy · ${BRAND.name}`
                    : `پرائیویسی پالیسی · ${BRAND.name}`
                  : language === 'en'
                  ? `Terms of Service · ${BRAND.name}`
                  : `شرائط و ضوابط · ${BRAND.name}`}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="text-[var(--mute)] hover:text-[var(--ink)] p-1 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="text-sm text-[var(--mute)] space-y-3 leading-relaxed max-h-80 overflow-y-auto pe-1">
              {legalModal === 'privacy' ? (
                <>
                  <p>
                    <strong className="text-[var(--ink)]">1. Data Ownership:</strong> Your customer ledgers, supplier records, cash book entries, and invoices belong strictly to your business account.
                  </p>
                  <p>
                    <strong className="text-[var(--ink)]">2. Authentication & Storage:</strong> {BRAND.name} authenticates sessions via Firebase Authentication and stores records in isolated workspace collections with automatic pre-deletion backups.
                  </p>
                  <p>
                    <strong className="text-[var(--ink)]">3. No Third-Party Sharing:</strong> Customer phone numbers and transaction histories are never sold or shared with third-party advertisers.
                  </p>
                </>
              ) : (
                <>
                  <p>
                    <strong className="text-[var(--ink)]">1. Account Responsibility:</strong> Business owners are responsible for managing role permissions (Owner, Manager, Employee) within their organization.
                  </p>
                  <p>
                    <strong className="text-[var(--ink)]">2. Financial Record Accuracy:</strong> {BRAND.name} provides automated double-entry ledger calculations and exportable statements; users should periodically download backup snapshots for offline archiving.
                  </p>
                  <p>
                    <strong className="text-[var(--ink)]">3. Messaging Compliance:</strong> SMS and WhatsApp reminders are dispatched directly through the user’s device with explicit merchant consent.
                  </p>
                </>
              )}
            </div>
            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="px-5 py-2.5 rounded-[10px] bg-[var(--gold)] text-[var(--gi)] text-sm font-semibold cursor-pointer"
              >
                {language === 'en' ? 'Close' : 'بند کریں'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
