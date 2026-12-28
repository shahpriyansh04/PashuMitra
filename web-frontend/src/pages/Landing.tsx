import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Shield,
  Activity,
  Stethoscope,
  BarChart3,
  Bell,
  Users,
  Video,
  BookOpen,
  MapPin,
  Cpu,
  ChevronRight,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Play,
  Zap,
  Heart,
  TrendingUp,
  Award,
  Building2,
  Smartphone,
  Globe,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { FlipWords } from '../components/ui/flip-words';
import { BackgroundBeams } from '../components/ui/background-beams';
import { TextGenerateEffect } from '../components/ui/text-generate-effect';
import { InfiniteMovingCards } from '../components/ui/infinite-moving-cards';
import { BentoGrid, BentoGridItem } from '../components/ui/bento-grid';
import { GradientText } from '../components/ui/sparkles-text';
import { MacbookScroll } from '../components/ui/macbook-scroll';
import { StickyScroll } from '../components/ui/sticky-scroll-reveal';
import { WavyBackground } from '../components/ui/wavy-background';
import { PinContainer } from '../components/ui/3d-pin';
import { Spotlight } from '../components/ui/spotlight';

const Landing = () => {
  const flipWords = ['Healthier', 'Smarter', 'Safer', 'Profitable'];

  const features = [
    {
      icon: Activity,
      title: 'Real-time Monitoring',
      description: 'Track livestock health metrics 24/7 with IoT sensors.',
      color: 'from-emerald-500 to-teal-500',
    },
    {
      icon: Stethoscope,
      title: 'AI Disease Detection',
      description: 'Early warning system powered by machine learning.',
      color: 'from-teal-500 to-cyan-500',
    },
    {
      icon: Video,
      title: 'CCTV Analytics',
      description: 'Computer vision analysis of livestock behavior patterns.',
      color: 'from-cyan-500 to-blue-500',
    },
  ];

  const testimonials = [
    {
      quote:
        'PashuMitra has transformed how I manage my dairy farm. The early disease detection saved my entire herd from a potential outbreak.',
      name: 'Rajesh Kumar',
      title: 'Dairy Farmer, Punjab',
    },
    {
      quote:
        'The video consultation with vets is a game-changer. No more traveling 50km to the nearest clinic. Expert advice is just a click away.',
      name: 'Lakshmi Devi',
      title: 'Poultry Farmer, Andhra Pradesh',
    },
    {
      quote:
        'Government schemes were always confusing. PashuMitra helped me apply for subsidies I never knew existed. Got ₹2 lakh in support!',
      name: 'Mohan Singh',
      title: 'Pig Farmer, Assam',
    },
    {
      quote:
        'The biosecurity compliance checklist keeps my farm audit-ready. Haven\'t failed an inspection since I started using PashuMitra.',
      name: 'Anita Sharma',
      title: 'Commercial Poultry, Maharashtra',
    },
    {
      quote:
        'Real-time temperature and humidity monitoring has reduced my livestock mortality by 40%. The ROI is incredible.',
      name: 'Vikram Patel',
      title: 'Sheep Farmer, Gujarat',
    },
  ];

  const stats = [
    { value: '10,000+', label: 'Active Farms', icon: Building2 },
    { value: '50 Lakh+', label: 'Livestock Monitored', icon: Heart },
    { value: '99.9%', label: 'Uptime', icon: Zap },
    { value: '24/7', label: 'Monitoring', icon: Clock },
    { value: '12+', label: 'Languages', icon: Globe },
    { value: '500+', label: 'Vet Network', icon: Stethoscope },
  ];

  const stickyScrollContent = [
    {
      title: 'Register Your Farm',
      description:
        'Sign up with your Aadhar/phone and add your farm details including livestock type and count. Get instant access to our dashboard and management tools.',
      content: (
        <div className="h-full w-full bg-gradient-to-br from-emerald-900 to-slate-900 flex items-center justify-center text-white p-8 border border-emerald-500/30">
          <Users className="w-20 h-20 text-emerald-400" />
          <div className="absolute bottom-4 left-4 right-4 bg-black/40 backdrop-blur-sm rounded-lg p-3 text-sm text-emerald-200 border border-emerald-500/20">
            Quick 2-minute registration process
          </div>
        </div>
      ),
    },
    {
      title: 'Connect Sensors',
      description:
        'Install IoT sensors and CCTV cameras. Our team provides free installation support and guides you through the setup process for optimal coverage.',
      content: (
        <div className="h-full w-full bg-gradient-to-br from-cyan-900 to-slate-900 flex items-center justify-center text-white p-8 border border-cyan-500/30">
          <Activity className="w-20 h-20 text-cyan-400" />
          <div className="absolute bottom-4 left-4 right-4 bg-black/40 backdrop-blur-sm rounded-lg p-3 text-sm text-cyan-200 border border-cyan-500/20">
            IoT Integration & Calibration
          </div>
        </div>
      ),
    },
    {
      title: 'Monitor & Get Alerts',
      description:
        'Track health metrics in real-time and receive instant alerts for any anomalies. Our AI analyzes patterns to predict potential issues before they become serious.',
      content: (
        <div className="h-full w-full bg-gradient-to-br from-orange-900 to-slate-900 flex items-center justify-center text-white p-8 border border-orange-500/30">
          <Bell className="w-20 h-20 text-orange-400" />
          <div className="absolute bottom-4 left-4 right-4 bg-black/40 backdrop-blur-sm rounded-lg p-3 text-sm text-orange-200 border border-orange-500/20">
            Real-time Alert System
          </div>
        </div>
      ),
    },
    {
      title: 'Consult & Act',
      description:
        'Connect with vets, access expert system diagnosis, and take informed actions. Get professional advice without leaving your farm.',
      content: (
        <div className="h-full w-full bg-gradient-to-br from-purple-900 to-slate-900 flex items-center justify-center text-white p-8 border border-purple-500/30">
          <Stethoscope className="w-20 h-20 text-purple-400" />
          <div className="absolute bottom-4 left-4 right-4 bg-black/40 backdrop-blur-sm rounded-lg p-3 text-sm text-purple-200 border border-purple-500/20">
            Tele-veterinary Services
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-black overflow-x-hidden selection:bg-emerald-500/30">
      {/* Navigation - Dark Mode */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-black/50 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-white">PashuMitra</span>
            </div>
            <div className="hidden md:flex items-center gap-8">
              <a href="#features" className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors">
                Features
              </a>
              <a href="#how-it-works" className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors">
                How it Works
              </a>
              <a href="#testimonials" className="text-sm font-medium text-slate-300 hover:text-emerald-400 transition-colors">
                Testimonials
              </a>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-5 py-2.5 text-sm font-medium text-black bg-emerald-400 rounded-xl hover:bg-emerald-300 transition-all shadow-[0_0_20px_rgba(52,211,153,0.3)]"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section - Spotlight + Dark Mode */}
      <section className="relative min-h-[140vh] flex flex-col items-center justify-start pt-32 overflow-hidden bg-black antialiased">
        <Spotlight
          className="-top-40 left-0 md:left-60 md:-top-20"
          fill="white"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            {/* Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-emerald-400">AI-Powered Livestock Management</span>
            </motion.div>

            {/* Main Heading */}
            <div className="space-y-4">
              <h1 className="text-5xl sm:text-6xl lg:text-8xl font-bold text-white leading-tight">
                Smarter Farming, <br />
                <span className="relative inline-flex items-center gap-4 mt-2">
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400">
                    <FlipWords words={flipWords} />
                  </span>
                </span>
              </h1>
              <div className="max-w-3xl mx-auto mt-4">
                <TextGenerateEffect
                  words="Revolutionize your farm with AI-powered biosecurity monitoring, disease prevention, and expert veterinary support. Built for the modern Indian farmer."
                  className="text-lg sm:text-xl text-slate-400 font-normal"
                />
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
                <Link
                  to="/register"
                  className="group px-8 py-4 text-base font-semibold text-black bg-emerald-400 rounded-xl shadow-[0_0_20px_rgba(52,211,153,0.3)] hover:shadow-[0_0_30px_rgba(52,211,153,0.5)] hover:-translate-y-1 transition-all flex items-center gap-2"
                >
                  Start Free Trial
                  <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </Link>
                <button onClick={() => document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })} className="group px-8 py-4 text-base font-semibold text-white bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all flex items-center gap-2 backdrop-blur-sm">
                  <Play className="w-5 h-5 text-emerald-400" />
                  Watch Demo
                </button>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Macbook Scroll Effect */}
        <div className="w-full -mt-20">
          <MacbookScroll
            title={
              <span className="text-4xl md:text-6xl font-bold text-white bg-clip-text text-transparent bg-gradient-to-b from-neutral-200 to-neutral-600">
                Your Entire Farm <br /> In One Dashboard
              </span>
            }
            src="/dashboard-preview.png"
            showGradient={true}
          />
        </div>
      </section>

      {/* Stats Section - Dark */}
      <section className="py-20 bg-zinc-950 relative z-20 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
            {stats.map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                viewport={{ once: true }}
                className="text-center group"
              >
                <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center group-hover:scale-110 transition-transform duration-300">
                  <stat.icon className="w-6 h-6 text-emerald-400" />
                </div>
                <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                <div className="text-sm text-slate-500 uppercase tracking-wider font-medium">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 3D Pin Features Section */}
      <section id="features" className="py-24 bg-black">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-24"
          >
            <h2 className="text-4xl sm:text-6xl font-bold text-white mb-6">
              Features from the <span className="text-emerald-400">Future</span>
            </h2>
            <p className="text-lg text-slate-400 max-w-2xl mx-auto">
              Hover over the cards to explore our cutting-edge technology.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-16 md:gap-8">
            {features.map((feature, idx) => (
              <div key={idx} className="h-[25rem] flex items-center justify-center w-full">
                <PinContainer
                  title="Learn more"
                  href="/register"
                  className="w-full"
                >
                  <div className="flex basis-full flex-col p-4 tracking-tight text-slate-100/50 sm:basis-1/2 w-[20rem] h-[20rem]">
                    <h3 className="max-w-xs !pb-2 !m-0 font-bold  text-base text-slate-100">
                      {feature.title}
                    </h3>
                    <div className="text-base !m-0 !p-0 font-normal">
                      <span className="text-slate-500 ">
                        {feature.description}
                      </span>
                    </div>
                    <div className={cn(
                      "flex flex-1 w-full rounded-lg mt-4 bg-gradient-to-br min-h-[6rem] items-center justify-center",
                      feature.color
                    )}>
                      <feature.icon className="w-20 h-20 text-white mix-blend-overlay opacity-50" />
                    </div>
                  </div>
                </PinContainer>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sticky Scroll Section - Dark */}
      <section id="how-it-works" className="py-24 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <h2 className="text-4xl sm:text-6xl font-bold text-white mb-6">
              Seamless <span className="text-cyan-400">Workflow</span>
            </h2>
          </motion.div>
          <StickyScroll content={stickyScrollContent} />
        </div>
      </section>

      {/* Testimonials - Dark */}
      <section id="testimonials" className="py-24 bg-black relative">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_at_center,black_70%,transparent_100%)] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl sm:text-6xl font-bold text-white mb-6">
              Trusted by <span className="text-purple-400">Thousands</span>
            </h2>
          </motion.div>

          <InfiniteMovingCards
            items={testimonials}
            direction="right"
            speed="slow"
            className="bg-transparent"
          />
        </div>
      </section>

      {/* Wavy Background CTA Section - Dark */}
      <div className="relative overflow-hidden h-screen bg-black">
        <WavyBackground
          className="max-w-4xl mx-auto pb-40"
          containerClassName="h-full bg-black"
          colors={['#059669', '#10b981', '#34d399', '#06b6d4', '#3b82f6']}
          waveWidth={60}
          blur={8}
          speed="slow"
          waveOpacity={0.4}
          backgroundFill="black"
        >
          <div className="text-center px-4 relative z-20">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 backdrop-blur-sm border border-white/10 mb-8"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span className="text-sm font-medium text-emerald-100">Government Approved Platform</span>
            </motion.div>

            <h2 className="text-5xl md:text-8xl font-bold text-white mb-8 text-center tracking-tight">
              Ready to <br />
              <span className="text-emerald-400">Scale Up?</span>
            </h2>
            <p className="text-lg md:text-xl text-slate-300 mb-12 max-w-2xl mx-auto text-center leading-relaxed">
              Join the revolution in livestock management. Secure, intelligent, and profitable farming starts here.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
              <Link
                to="/register"
                className="group px-10 py-5 text-lg font-bold text-black bg-emerald-400 rounded-xl shadow-[0_0_40px_rgba(52,211,153,0.4)] hover:shadow-[0_0_60px_rgba(52,211,153,0.6)] hover:-translate-y-1 transition-all flex items-center gap-2"
              >
                Get Started Free
                <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>
        </WavyBackground>
      </div>

      {/* Footer - Dark */}
      <footer className="py-16 bg-black border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div className="md:col-span-1">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                  <Shield className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-white">PashuMitra</span>
              </div>
              <p className="text-slate-500 text-sm leading-relaxed">
                Empowering farmers with next-gen AI technology.
              </p>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Product</h4>
              <ul className="space-y-3">
                <li><a href="#features" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">How it Works</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Company</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">About Us</a></li>
                <li><a href="#" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">Contact</a></li>
              </ul>
            </div>

            <div>
              <h4 className="text-white font-semibold mb-4">Legal</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">Privacy</a></li>
                <li><a href="#" className="text-slate-500 hover:text-emerald-400 text-sm transition-colors">Terms</a></li>
              </ul>
            </div>
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-slate-600 text-sm">
              © 2024 PashuMitra. All rights reserved.
            </p>
            <div className="flex items-center gap-2 text-slate-600 text-sm">
              Made with <Heart className="w-4 h-4 text-emerald-500 fill-emerald-500" /> in India
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
