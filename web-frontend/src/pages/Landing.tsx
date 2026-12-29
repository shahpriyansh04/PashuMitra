import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Play, ShieldCheck } from 'lucide-react';
import { SampleCalendar } from '../components/landing/SampleCalendar';
import { TurningWord } from '../components/landing/TurningWord';
import { cn } from '../lib/utils';

const HERO_WORDS = ['Healthier', 'Smarter', 'Safer', 'Profitable'];

const STATS = [
  { value: '10,000+', label: 'Active Farms' },
  { value: '50 Lakh+', label: 'Livestock Monitored' },
  { value: '99.9%', label: 'Uptime' },
  { value: '24/7', label: 'Monitoring' },
  { value: '12+', label: 'Languages' },
  { value: '500+', label: 'Vet Network' },
];

const Gauge = ({ label, value, from, to, at }: { label: string; value: string; from: number; to: number; at: number }) => (
  <div>
    <p className="flex items-baseline justify-between">
      <span className="text-stone">{label}</span>
      <span className="font-display text-[22px] font-medium leading-tight">{value}</span>
    </p>
    <div className="relative mt-2 h-1.5 bg-rule">
      <span className="absolute inset-y-0 bg-ink/40" style={{ left: `${from}%`, width: `${to - from}%` }} />
      <span className="absolute -top-1 h-3.5 w-1 bg-brick shadow-[0_0_0_2px_#fff]" style={{ left: `${at}%` }} />
    </div>
  </div>
);

const Match = ({ name, percent }: { name: string; percent: number }) => (
  <div>
    <p className="flex justify-between gap-3"><span>{name}</span><span className="tabular-nums text-stone">{percent}%</span></p>
    <div className="mt-1.5 h-2.5 bg-rule/60"><div className={cn('h-full', percent > 40 ? 'bg-brick' : 'bg-stone/60')} style={{ width: `${percent}%` }} /></div>
  </div>
);

const FEATURES: Array<{ title: string; description: string; drawing: ReactNode }> = [
  {
    title: 'Real-time Monitoring',
    description: 'Track livestock health metrics 24/7 with IoT sensors.',
    drawing: (
      <div className="flex h-full flex-col justify-center gap-7">
        <Gauge label="Temperature" value="33.8°C" from={33} to={73} at={79} />
        <Gauge label="Humidity" value="78%" from={31} to={69} at={72} />
      </div>
    ),
  },
  {
    title: 'AI Disease Detection',
    description: 'Early warning system powered by machine learning.',
    drawing: (
      <div className="flex h-full flex-col justify-center gap-4">
        <Match name="Newcastle Disease" percent={46} />
        <Match name="Avian Influenza" percent={19} />
        <Match name="Coccidiosis" percent={11} />
      </div>
    ),
  },
  {
    title: 'CCTV Analytics',
    description: 'Computer vision analysis of livestock behavior patterns.',
    drawing: <img src="/feeding-area-still.jpg" alt="" loading="lazy" className="h-full w-full object-cover" />,
  },
];

const STEPS = [
  {
    title: 'Register Your Farm',
    description: 'Sign up with your Aadhar/phone and add your farm details including livestock type and count. Get instant access to our dashboard and management tools.',
    caption: 'Quick 2-minute registration process',
  },
  {
    title: 'Connect Sensors',
    description: 'Install IoT sensors and CCTV cameras. Our team provides free installation support and guides you through the setup process for optimal coverage.',
    caption: 'IoT Integration & Calibration',
  },
  {
    title: 'Monitor & Get Alerts',
    description: 'Track health metrics in real-time and receive instant alerts for any anomalies. Our AI analyzes patterns to predict potential issues before they become serious.',
    caption: 'Real-time Alert System',
  },
  {
    title: 'Consult & Act',
    description: 'Connect with vets, access expert system diagnosis, and take informed actions. Get professional advice without leaving your farm.',
    caption: 'Tele-veterinary Services',
  },
];

const TESTIMONIALS = [
  {
    quote: 'PashuMitra has transformed how I manage my dairy farm. The early disease detection saved my entire herd from a potential outbreak.',
    name: 'Rajesh Kumar',
    title: 'Dairy Farmer, Punjab',
  },
  {
    quote: 'The video consultation with vets is a game-changer. No more traveling 50km to the nearest clinic. Expert advice is just a click away.',
    name: 'Lakshmi Devi',
    title: 'Poultry Farmer, Andhra Pradesh',
  },
  {
    quote: 'Government schemes were always confusing. PashuMitra helped me apply for subsidies I never knew existed. Got ₹2 lakh in support!',
    name: 'Mohan Singh',
    title: 'Pig Farmer, Assam',
  },
  {
    quote: "The biosecurity compliance checklist keeps my farm audit-ready. Haven't failed an inspection since I started using PashuMitra.",
    name: 'Anita Sharma',
    title: 'Commercial Poultry, Maharashtra',
  },
  {
    quote: 'Real-time temperature and humidity monitoring has reduced my livestock mortality by 40%. The ROI is incredible.',
    name: 'Vikram Patel',
    title: 'Sheep Farmer, Gujarat',
  },
];

const FOOTER = [
  { heading: 'Product', links: [['Features', '#features'], ['How it Works', '#how-it-works']] },
  { heading: 'Company', links: [['About Us', '#'], ['Contact', '#']] },
  { heading: 'Legal', links: [['Privacy', '#'], ['Terms', '#']] },
];

const TITLE = 'font-display text-[30px] font-medium leading-[1.15] tracking-[-0.01em] sm:text-[38px]';
const NAV_LINK = 'flex min-h-[44px] items-center transition-colors hover:text-brick';

const Landing = () => (
  <div className="min-h-screen overflow-x-clip bg-white text-ink">
    <header className="sticky top-0 z-50 bg-white max-lg:border-b-[1.5px] max-lg:border-ink">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 gap-y-1 md:grid px-4 py-2.5 sm:px-6 md:grid-cols-[1fr_auto_1fr] lg:px-16 lg:py-4 lg:text-[17px]">
        <nav aria-label="Sections" className="hidden gap-7 md:flex lg:gap-[34px]">
          <a href="#features" className={NAV_LINK}>Features</a>
          <a href="#how-it-works" className={NAV_LINK}>How it Works</a>
          <a href="#testimonials" className={NAV_LINK}>Testimonials</a>
        </nav>
        <span className="notranslate font-display text-[25px] font-medium leading-none lg:text-[31px]">PashuMitra</span>
        <div className="flex min-w-0 items-center justify-end gap-4 max-md:ml-auto lg:gap-6">
          <Link to="/login" className={NAV_LINK}>Sign In</Link>
          <Link to="/register" className="btn-primary px-4 lg:px-5">Get Started</Link>
        </div>
      </div>
    </header>

    <main className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-12">
      <SampleCalendar>
        <h1 className="font-display text-[42px] font-medium leading-[1.04] tracking-[-0.018em] sm:text-[52px] xl:text-[60px]">
          Smarter Farming,
          <TurningWord words={HERO_WORDS} />
        </h1>
        <p className="mb-5 mt-3 max-w-[640px] text-[17px] leading-normal sm:text-[18.5px]">
          Revolutionize your farm with AI-powered biosecurity monitoring, disease prevention, and expert veterinary support. Built for the modern Indian farmer.
        </p>
        <div className="flex flex-wrap gap-3 text-[17px]">
          <Link to="/register" className="btn-primary min-h-[48px]">
            Start Free Trial <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
          </Link>
          <button onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })} className="btn-outline min-h-[48px]">
            <Play className="h-4 w-4" aria-hidden /> Watch Demo
          </button>
        </div>
        <p className="mt-4 text-[16px] leading-snug">
          <strong className="font-semibold">Winner, Smart India Hackathon 2025</strong>, Ministry of Fisheries, Animal Husbandry and Dairying
        </p>
      </SampleCalendar>

      <section className="pt-10 lg:px-4">
        <h2 className={TITLE}>Your Entire Farm In One Dashboard</h2>
        <p className="mt-1 text-lg text-stone">AI-Powered Livestock Management</p>
        <picture>
          <source media="(max-width: 767px)" srcSet="/dashboard-preview-phone.png" width={780} height={1500} />
          <img
            src="/dashboard-preview.png"
            width={1440}
            height={1000}
            alt="The PashuMitra dashboard: 14 days of farm logs above a disease warning and the signs behind it"
            className="mt-6 h-auto w-full border border-ink"
          />
        </picture>
      </section>

      <dl className="mt-14 grid grid-cols-2 border-t-[1.5px] border-ink md:grid-cols-3 lg:grid-cols-6">
        {STATS.map(({ value, label }) => (
          <div key={label} className="flex flex-col-reverse justify-end border-b border-rule px-3 py-5 odd:border-r md:border-r md:[&:nth-child(3n)]:border-r-0 lg:px-4 lg:[&:nth-child(3n)]:border-r lg:last:!border-r-0">
            <dt className="text-stone">{label}</dt>
            <dd className="font-display text-[32px] leading-tight lg:text-[37px]">{value}</dd>
          </div>
        ))}
      </dl>

      <section id="features" className="scroll-mt-16 pt-20 lg:scroll-mt-20">
        <div className="lg:px-4">
          <h2 className={TITLE}>Features from the Future</h2>
          <p className="mt-2 text-lg text-stone">Hover over the cards to explore our cutting-edge technology.</p>
        </div>
        <div className="mt-8 grid border-b border-t-[1.5px] border-b-rule border-t-ink md:grid-cols-3">
          {FEATURES.map(({ title, description, drawing }) => (
            <Link key={title} to="/register" className="group flex flex-col border-rule px-3 py-6 transition-colors hover:bg-brick-wash max-md:border-t max-md:first:border-t-0 md:border-l md:first:border-l-0 lg:px-4">
              <div aria-hidden className="mb-5 h-48">{drawing}</div>
              <h3 className="font-display text-2xl font-medium leading-tight">{title}</h3>
              <p className="mb-4 mt-1.5 leading-relaxed">{description}</p>
              <span className="mt-auto flex items-center gap-2 font-medium text-brick">
                Learn more <ArrowRight className="h-[18px] w-[18px] transition-transform duration-200 group-hover:translate-x-1" aria-hidden />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-16 pt-20 lg:scroll-mt-20">
        <h2 className={cn(TITLE, 'lg:px-4')}>Seamless Workflow</h2>
        <ol className="mt-8 grid border-b border-t-[1.5px] border-b-rule border-t-ink sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(({ title, description, caption }, index) => (
            <li key={title} className="grid grid-cols-[3rem_1fr] border-rule px-3 py-5 max-sm:border-t max-sm:first:border-t-0 sm:flex sm:flex-col sm:even:border-l sm:[&:nth-child(n+3)]:border-t lg:border-l lg:px-4 lg:first:border-l-0 lg:[&:nth-child(n+3)]:border-t-0">
              <span aria-hidden className="font-display text-[44px] leading-none sm:text-[64px] sm:leading-[70px]">{index + 1}</span>
              <div className="flex flex-1 flex-col">
                <h3 className="font-display text-2xl font-medium leading-tight sm:mt-4">{title}</h3>
                <p className="mb-4 mt-2 leading-relaxed">{description}</p>
                <p className="mt-auto text-[15px] text-stone">{caption}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="testimonials" className="scroll-mt-16 pt-20 lg:scroll-mt-20">
        <h2 className={cn(TITLE, 'lg:px-4')}>Trusted by Thousands</h2>
        <ul className="mt-8 grid border-b border-t-[1.5px] border-b-rule border-t-ink md:grid-cols-6">
          {TESTIMONIALS.map(({ quote, name, title }, index) => (
            <li
              key={name}
              className={cn(
                'border-rule px-3 py-7 max-md:border-t max-md:first:border-t-0 lg:px-4',
                index < 2 ? 'md:col-span-3' : 'md:col-span-2 md:border-t',
                index !== 0 && index !== 2 && 'md:border-l'
              )}
            >
              <figure className="flex h-full flex-col">
                <blockquote className={cn('max-w-[48ch] text-pretty leading-normal', index < 2 ? 'font-display text-[21px] lg:text-2xl lg:leading-[1.4]' : 'text-lg')}>{quote}</blockquote>
                <figcaption className="mt-auto pt-5">
                  <span className="block font-semibold">{name}</span>
                  <span className="text-stone">{title}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-20 grid items-end gap-x-12 gap-y-7 bg-brick-wash px-4 py-12 sm:px-8 lg:grid-cols-[auto_1fr] lg:px-10 lg:py-16">
        <h2 className="font-display text-[42px] font-medium leading-[1.04] tracking-[-0.018em] sm:text-[60px]">Ready to<br />Scale Up?</h2>
        <div className="lg:justify-self-end">
          <p className="max-w-[46ch] text-lg leading-normal">
            Join the revolution in livestock management. Secure, intelligent, and profitable farming starts here.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link to="/register" className="btn-primary min-h-[48px] text-[17px]">
              Get Started Free <ArrowRight className="h-[18px] w-[18px]" aria-hidden />
            </Link>
            <p className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-leaf" aria-hidden /> Government Approved Platform
            </p>
          </div>
        </div>
      </section>
    </main>

    <footer className="mx-auto mt-20 max-w-[1440px] px-4 pb-8 sm:px-6 lg:px-12">
      <div className="grid grid-cols-2 gap-x-6 gap-y-9 border-t-[1.5px] border-ink pb-10 pt-8 md:grid-cols-[2fr_1fr_1fr_1fr] lg:px-4">
        <div className="max-md:col-span-2">
          <p className="notranslate font-display text-[25px] font-medium leading-none">PashuMitra</p>
          <p className="mt-3 text-stone">Empowering farmers with next-gen AI technology.</p>
        </div>
        {FOOTER.map(({ heading, links }) => (
          <div key={heading}>
            <h3 className="font-semibold">{heading}</h3>
            <ul className="mt-1">
              {links.map(([label, href]) => (
                <li key={label}><a href={href} className="inline-flex min-h-[40px] items-center text-stone transition-colors hover:text-brick">{label}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-rule pt-5 text-stone lg:px-4">
        <p>© 2024 PashuMitra. All rights reserved.</p>
        <p className="flex items-center gap-1.5">
          Made with <Heart className="h-4 w-4 fill-brick text-brick" role="img" aria-label="love" /> in India
        </p>
      </div>
    </footer>
  </div>
);

export default Landing;
