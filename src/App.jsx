import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  ArrowUpRight, ArrowRight, ArrowLeft, ArrowUp, ArrowDown, Play, X, Menu,
  Sun, Moon, Check, Plus, Trash2, Copy, Eye, EyeOff, GripVertical, Settings,
  Layout, FileText, Briefcase, Video, MessageSquare, HelpCircle, Mail, Inbox,
  Sparkles, Layers, Search, ChevronDown, ChevronRight, ExternalLink, Download,
  Shield, Save, Upload, CheckCircle2, Star, Sliders, User, Send, Monitor,
  Image as ImageIcon, History, RotateCcw, Type, Globe, Phone, MapPin, Clock,
  Maximize2, MoveHorizontal, FolderPlus, AlertTriangle
} from 'lucide-react';
import { initializeApp } from 'firebase/app';
import {
  getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore, doc, setDoc, addDoc, deleteDoc, onSnapshot, collection
} from 'firebase/firestore';

// ============================================================================
// 1. FIREBASE INITIALIZATION (OUTSIDE COMPONENT - MANDATORY PATTERN)
// ============================================================================
let app = null;
let auth = null;
let db = null;
const appId = 'arafat-hussain-studio';
// Firebase is OPTIONAL: set VITE_FIREBASE_* env vars (see .env.example) to enable
// Firestore sync. Without them the CMS runs fully on localStorage fallback.
try {
  const env = import.meta.env || {};
  if (env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID) {
    app = initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    });
    auth = getAuth(app);
    db = getFirestore(app);
  }
} catch (err) {
  console.warn('Firebase initialization skipped, localStorage CMS fallback active:', err);
}

// ============================================================================
// 2. SLUGIFY & TAXONOMY (10 DISCIPLINES / 98+ GRAPHIC, 16 VIDEO, 12 MOTION, 8 3D)
// ============================================================================
const slugify = (str = '') =>
  String(str).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const DEFAULT_DISCIPLINE_GROUPS = [
  {
    id: 'grp-logo',
    name: 'Logo & Brand Identity',
    slug: 'logo-brand-identity',
    cover: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=1200&q=85',
    intro: 'Timeless geometric marks, corporate visual systems, brand guidelines, and cohesive rebranding.',
    categories: [
      'Logo Design', 'Minimal Logo', 'Modern Logo', 'Lettermark Logo', 'Wordmark Logo',
      'Monogram Logo', 'Mascot Logo', 'Brand Identity', 'Corporate Identity',
      'Brand Guidelines', 'Brand Stationery', 'Rebranding'
    ]
  },
  {
    id: 'grp-social',
    name: 'Social Media Design',
    slug: 'social-media-design',
    cover: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1200&q=85',
    intro: 'Scroll-stopping posts, carousels, stories, ad creatives, and cohesive social feed systems.',
    categories: [
      'Facebook Post Design', 'Instagram Post Design', 'Instagram Carousel', 'Instagram Story',
      'Facebook Cover', 'Facebook Ad Creative', 'LinkedIn Graphics', 'Pinterest Graphics',
      'Social Media Campaign', 'Social Media Templates', 'Social Media Branding'
    ]
  },
  {
    id: 'grp-youtube',
    name: 'YouTube & Content Design',
    slug: 'youtube-content-design',
    cover: 'https://images.unsplash.com/photo-1611162616475-46b635cb6868?auto=format&fit=crop&w=1200&q=85',
    intro: 'High-CTR YouTube thumbnails, channel art, podcast covers, and creator branding suites.',
    categories: [
      'YouTube Thumbnail', 'YouTube Channel Art', 'YouTube Banner', 'Podcast Cover',
      'Video Thumbnail', 'Streaming Graphics', 'Gaming Thumbnail', 'Channel Branding'
    ]
  },
  {
    id: 'grp-print',
    name: 'Print Design',
    slug: 'print-design',
    cover: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85',
    intro: 'Editorial print collateral, brochures, posters, magazines, menus, and press-ready stationery.',
    categories: [
      'Business Card', 'Flyer', 'Brochure', 'Poster', 'Magazine', 'Catalogue', 'Menu',
      'Invitation Card', 'Certificate', 'Letterhead', 'Envelope', 'Book Cover',
      'Newspaper Advertisement'
    ]
  },
  {
    id: 'grp-packaging',
    name: 'Packaging Design',
    slug: 'packaging-design',
    cover: 'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=1200&q=85',
    intro: 'Tactile product boxes, cosmetic & food packaging, bottle labels, and photorealistic 3D mockups.',
    categories: [
      'Product Packaging', 'Food Packaging', 'Cosmetic Packaging', 'Box Design',
      'Bottle Label', 'Product Label', 'Pouch Packaging', 'Packaging Mockups'
    ]
  },
  {
    id: 'grp-ads',
    name: 'Advertising Design',
    slug: 'advertising-design',
    cover: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1200&q=85',
    intro: 'Performance-engineered digital ads, promotional banners, and e-commerce campaign creatives.',
    categories: [
      'Facebook Ads', 'Google Display Ads', 'Promotional Banners', 'Website Banners',
      'Product Advertisements', 'Campaign Creatives', 'Sales Promotion', 'E-commerce Ads'
    ]
  },
  {
    id: 'grp-type',
    name: 'Typography & Illustration',
    slug: 'typography-illustration',
    cover: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=85',
    intro: 'Expressive Bengali & English typography, custom lettering, vector illustration, and iconography.',
    categories: [
      'Bengali Typography', 'English Typography', 'Custom Lettering', 'Vector Illustration',
      'Digital Illustration', 'Character Illustration', 'Icon Design', 'Infographic Design',
      'Pattern Design'
    ]
  },
  {
    id: 'grp-photo',
    name: 'Photo Editing & Manipulation',
    slug: 'photo-editing-manipulation',
    cover: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1200&q=85',
    intro: 'High-end portrait retouching, surreal compositing, product photo editing, and cinematic color grading.',
    categories: [
      'Photo Retouching', 'Portrait Retouching', 'Background Removal', 'Background Replacement',
      'Photo Manipulation', 'Image Compositing', 'Color Grading', 'Product Photo Editing',
      'Creative Photo Editing'
    ]
  },
  {
    id: 'grp-ui',
    name: 'UI & Digital Design',
    slug: 'ui-digital-design',
    cover: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=85',
    intro: 'Conversion-focused landing pages, web & mobile interfaces, dashboards, and email systems.',
    categories: [
      'Website UI', 'Landing Page Design', 'Mobile App UI', 'Dashboard UI',
      'Web Graphics', 'Email Templates', 'UI Components', 'Digital Product Graphics'
    ]
  },
  {
    id: 'grp-merch',
    name: 'Merchandise & Other Design',
    slug: 'merchandise-other-design',
    cover: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=85',
    intro: 'Apparel graphics, sports jerseys, album covers, gaming visuals, and experimental digital art.',
    categories: [
      'T-shirt Design', 'Jersey Design', 'Merchandise Design', 'Gaming Graphics',
      'Sports Graphics', 'Album Cover', 'Music Artwork', 'Digital Artwork',
      'Experimental Design'
    ]
  }
];

const VIDEO_CATEGORIES = [
  'YouTube Video Editing', 'YouTube Shorts', 'Instagram Reels', 'Facebook Reels',
  'TikTok Videos', 'Commercial Ads', 'Product Promotional Videos', 'Corporate Videos',
  'Explainer Videos', 'Educational Videos', 'Cinematic Editing', 'Podcast Editing',
  'Interview Editing', 'Documentary Editing', 'Gaming Videos', 'Brand Videos'
];

const MOTION_CATEGORIES = [
  'Logo Animation', 'Kinetic Typography', '2D Motion Graphics', '3D Motion Graphics',
  'Product Animation', 'Animated Advertisements', 'Social Media Animation', 'Intro & Outro',
  'Explainer Animation', 'Motion Posters', 'Visual Effects', 'Transition Design'
];

const THREED_CATEGORIES = [
  '3D Product Design', '3D Product Mockups', '3D Typography', '3D Logo Design',
  '3D Packaging', '3D Abstract Art', '3D Environments', '3D Visualization'
];

const CONTACT_SERVICE_OPTIONS = [
  'Logo Design', 'Branding', 'Social Media Design', 'Print Design', 'Packaging Design',
  'YouTube Thumbnail', 'Photo Editing', 'Video Editing', 'Motion Graphics',
  '3D Design', 'UI Design', 'Other'
];

// ============================================================================
// 3. CENTRALIZED WORD-BY-WORD UI TEXT & DEFAULT STUDIO CONFIG
// ============================================================================
const DEFAULT_UI_TEXT = {
  navCta: "Let's Talk",
  navCms: 'CMS',
  heroScrollLabel: 'Scroll to explore',
  heroDisciplinesLabel: '10 Disciplines · 98+ Categories',
  viewAllPortfolio: 'View All Portfolio',
  viewAllServices: 'Explore All Services',
  viewAllVideos: 'Watch All Videos',
  viewAllReviews: 'All Client Reviews',
  readCaseStudy: 'Read Case Study',
  learnMore: 'Learn More',
  emptyCategoryHeading: 'Curating New Works for This Discipline',
  emptyCategoryBody: 'No published projects are currently assigned to this specific category. Commission a bespoke piece or add projects from the Studio CMS.',
  emptyReviewsHeading: 'Authentic Client Reviews',
  emptyReviewsBody: 'We never publish fabricated testimonials. Verified client reviews from Fiverr, Upwork, and direct commissions will appear here once published by Arafat Hussain.',
  contactSubmitBtn: 'Submit Project Inquiry',
  contactSuccessTitle: 'Project Brief Received',
  contactSuccessBody: 'Thank you for reaching out. Your inquiry has been securely saved to the studio inbox.',
  newsletterHeading: 'Studio Dispatch',
  newsletterSub: 'Occasional visual essays, creative drops, and studio availability updates. Zero spam.',
  newsletterConsent: 'I agree to receive occasional studio updates and can unsubscribe anytime.',
  newsletterBtn: 'Subscribe',
  footerNavHeading: 'Navigation',
  footerServicesHeading: 'Services',
  footerConnectHeading: 'Connect',
  backToTop: 'Top'
};

const DEFAULT_GLOBAL_SETTINGS = {
  siteTitle: 'Arafat Hussain — Creative Director & Visual Designer',
  brandName: 'ARAFAT HUSSAIN',
  brandMark: 'AH.',
  logoImage: '',
  faviconUrl: '',
  tagline: 'Independent Creative Studio & Multidisciplinary Designer',
  accentColor: '#D4FF00',
  defaultTheme: 'dark',
  motionPreference: 'standard', // standard | subtle | reduced
  borderRadius: 'rounded-2xl', // rounded-none | rounded-xl | rounded-2xl | rounded-3xl
  containerWidth: 'max-w-7xl', // max-w-6xl | max-w-7xl | max-w-[1440px]
  email: 'hello@arafathussain.studio',
  phone: '',
  whatsapp: '',
  showPublicPhone: false,
  location: 'Dhaka, Bangladesh — Working Worldwide',
  workingHours: 'Sat – Thu, 10:00 AM – 8:00 PM (GMT+6)',
  responseTime: 'Within 24 Hours',
  availabilityText: 'Available for Select Global Projects',
  copyright: '© 2026 Arafat Hussain Studio. All rights reserved.',
  seoDescription: 'Portfolio of Arafat Hussain — Creative Director, Graphic Designer, Video Editor, Motion & 3D Designer.',
  ogImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=85',
  socials: {
    fiverr: 'https://fiverr.com',
    upwork: 'https://upwork.com',
    behance: 'https://behance.net',
    dribbble: 'https://dribbble.com',
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    linkedin: 'https://linkedin.com',
    youtube: 'https://youtube.com'
  }
};

const DEFAULT_ABOUT_DATA = {
  headline: 'Designing bold visual systems that command attention.',
  subheadline: 'I am Arafat Hussain — a Creative Director, Graphic Designer, Video Editor, Motion & 3D Designer crafting iconic brand worlds.',
  portrait: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=1000&q=85',
  biography: 'Over the past 7+ years, I have partnered with founders, creators, startups, and global brands to craft cohesive visual identities, high-converting social campaigns, tactile packaging, and kinetic motion stories. My studio approach blends Swiss typographic rigor with contemporary experimental art direction.',
  philosophy: 'Great design is never decoration—it is strategic clarity amplified by unforgettable visual craft.',
  mission: 'To elevate ambitious brands and creators with agency-grade art direction, speed, and unmistakable visual distinction.',
  resumeUrl: '#contact',
  values: [
    { title: 'Editorial Precision', desc: 'Obsessive attention to grid systems, negative space, and typographic hierarchy.' },
    { title: 'Kinetic Storytelling', desc: 'Bringing static identities to life through fluid motion and rhythmic video editing.' },
    { title: 'Commercial Impact', desc: 'Visuals engineered not just to look refined, but to convert audiences and build equity.' },
    { title: 'Transparent Craft', desc: 'Direct creative collaboration with clear milestones, fast communication, and zero fluff.' }
  ],
  skills: [
    { name: 'Brand Identity & Logo Systems', level: 98 },
    { name: 'Art Direction & Editorial Layout', level: 96 },
    { name: 'Motion Graphics & 2D/3D Animation', level: 93 },
    { name: 'Video Editing & Color Grading', level: 95 },
    { name: 'Packaging & Print Production', level: 92 },
    { name: 'Social Media & Performance Creative', level: 97 }
  ],
  tools: [
    { name: 'Adobe Photoshop', role: 'Photo Manipulation & Key Visuals', tag: 'Ps' },
    { name: 'Adobe Illustrator', role: 'Vector Identity & Typography', tag: 'Ai' },
    { name: 'Adobe After Effects', role: 'Motion Graphics & VFX', tag: 'Ae' },
    { name: 'Adobe Premiere Pro', role: 'Editorial Video & Sound', tag: 'Pr' },
    { name: 'Figma', role: 'UI Graphics & Design Systems', tag: 'Fg' },
    { name: 'Blender 3D', role: '3D Product & Abstract Renders', tag: '3D' }
  ],
  timeline: [
    { year: '2024 — Present', role: 'Founder & Creative Director', org: 'Arafat Hussain Studio', desc: 'Leading multidisciplinary branding, motion design, 3D visualization, and video production for international clients.' },
    { year: '2022 — 2024', role: 'Senior Brand & Motion Designer', org: 'Independent Global Practice', desc: 'Delivered 150+ brand systems, YouTube packaging suites, and commercial video campaigns.' },
    { year: '2020 — 2022', role: 'Visual Designer & Video Editor', org: 'Digital Creative Collective', desc: 'Specialized in high-retention video editing, kinetic typography, and social ad creative.' },
    { year: '2019 — 2020', role: 'Graphic Designer', org: 'Freelance Foundation', desc: 'Built foundational expertise in logo design, print collateral, and illustration.' }
  ],
  achievements: [
    { year: '2025', title: 'Featured Creative Direction', desc: 'Recognized across international design showcases for experimental brand identity systems.', image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80' },
    { year: '2024', title: '500+ Global Deliverables', desc: 'Crossed 500 completed graphic, branding, and video projects across 18+ countries.', image: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=800&q=80' },
    { year: '2023', title: 'Multidisciplinary Motion & Brand Practice', desc: 'Expanded into full-stack 3D visualization, kinetic typography, and commercial video production.', image: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=800&q=80' }
  ]
};

// 20 PRE-CONFIGURED SERVICES ACROSS GRAPHIC DESIGN (9), VIDEO (6), MOTION & 3D (5)
const DEFAULT_SERVICES = [
  // Graphic Design (9)
  { id: 'srv-1', group: 'Graphic Design', slug: 'logo-design', number: '01', title: 'Logo Design', shortDesc: 'Timeless geometric marks, wordmarks, and monograms built for instant recall.', description: 'Every mark is constructed on precise geometric grids for legibility from a 16px favicon to a 40-foot billboard.', coverImage: 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['3 Concept Directions', 'Master Vector Suite (AI, SVG, EPS)', 'Light/Dark/Mono Variants'], benefits: ['100% original vector craft', 'Trademark-ready clarity'] },
  { id: 'srv-2', group: 'Graphic Design', slug: 'brand-identity', number: '02', title: 'Brand Identity', shortDesc: 'Complete visual identity systems, typography, color architecture, and brand books.', description: 'We architect comprehensive brand worlds that scale effortlessly across digital and physical touchpoints.', coverImage: 'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Primary & Secondary Logos', 'Brand Guidelines Book (PDF)', 'Stationery & Social Kit'], benefits: ['Unmistakable market positioning', 'Cohesive cross-platform visual language'] },
  { id: 'srv-3', group: 'Graphic Design', slug: 'social-media-design', number: '03', title: 'Social Media Design', shortDesc: 'Scroll-stopping posts, carousels, stories, and modular feed templates.', description: 'Turn passive scrollers into engaged audiences with editorial-grade social media campaigns.', coverImage: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Posts, Carousels & Stories', 'Editable Figma/PSD Templates', 'Platform-Optimized Exports'], benefits: ['Higher engagement & saves', 'Consistent brand feed aesthetic'] },
  { id: 'srv-4', group: 'Graphic Design', slug: 'youtube-thumbnail-design', number: '04', title: 'YouTube Thumbnail Design', shortDesc: 'High-CTR YouTube thumbnails with dramatic lighting and instant visual hooks.', description: 'Psychology-backed thumbnails with clean focal hierarchy and unmistakable mobile contrast.', coverImage: 'https://images.unsplash.com/photo-1611162616475-46b635cb6868?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['1920x1080 High-Res PNG/JPG', 'A/B Test Variant Option'], benefits: ['CTR-focused composition', '24–48h rapid turnaround'] },
  { id: 'srv-5', group: 'Graphic Design', slug: 'print-design', number: '05', title: 'Print Design', shortDesc: 'Business cards, brochures, flyers, posters, magazines, and press-ready collateral.', description: 'Tactile editorial layouts prepared with exact CMYK color profiles, bleeds, and print finishes.', coverImage: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Print-Ready CMYK PDF', 'Source AI/InDesign Files', 'Realistic Mockups'], benefits: ['Zero pre-press errors', 'Sharp editorial typography'] },
  { id: 'srv-6', group: 'Graphic Design', slug: 'packaging-design', number: '06', title: 'Packaging Design', shortDesc: 'Shelf-dominating boxes, labels, pouches, and 3D product visualization.', description: 'From luxury minimalist cartons to vibrant beverage labels that elevate unboxing into a brand ritual.', coverImage: 'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Print-Ready Dieline Files', '3D Photorealistic Renders', 'Pantone/CMYK Specs'], benefits: ['Retail shelf impact', 'Manufacturer-ready accuracy'] },
  { id: 'srv-7', group: 'Graphic Design', slug: 'advertising-design', number: '07', title: 'Advertising Design', shortDesc: 'High-converting Facebook Ads, Google Display banners, and e-commerce promos.', description: 'Performance creative engineered to stop the scroll and drive measurable conversions.', coverImage: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Multi-Ratio Ad Set', 'Campaign Key Visuals'], benefits: ['Strong visual hierarchy', 'Conversion-focused CTA clarity'] },
  { id: 'srv-8', group: 'Graphic Design', slug: 'photo-editing', number: '08', title: 'Photo Editing', shortDesc: 'High-end retouching, compositing, background replacement, and color grading.', description: 'Seamless Photoshop craftsmanship for portraits, e-commerce products, and surreal key visuals.', coverImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['High-Res Retouched Masters', 'Layered PSD on Request'], benefits: ['Natural skin & product fidelity', 'Cinematic lighting'] },
  { id: 'srv-9', group: 'Graphic Design', slug: 'ui-graphics', number: '09', title: 'UI Graphics', shortDesc: 'Landing page UI, mobile interfaces, dashboards, and bespoke web graphics.', description: 'Modern, clean digital interfaces and visual assets built for speed and conversion.', coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Figma Design System', 'Exported SVG/WebP Assets'], benefits: ['Developer-ready handoff', 'Modern editorial polish'] },
  // Video Services (6)
  { id: 'srv-10', group: 'Video Services', slug: 'youtube-video-editing', number: '10', title: 'YouTube Video Editing', shortDesc: 'Retention-engineered long-form YouTube edits with custom motion graphics.', description: 'Narrative pacing, B-roll storytelling, sound design, and color grading built for maximum watch time.', coverImage: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['4K Master Export', 'Custom Motion Callouts', 'Color & Audio Mix'], benefits: ['Higher audience retention', 'Consistent channel style'] },
  { id: 'srv-11', group: 'Video Services', slug: 'reels-editing', number: '11', title: 'Reels Editing', shortDesc: 'Fast-paced Instagram & Facebook Reels with kinetic captions and crisp SFX.', description: 'Vertical storytelling engineered for the first 3-second hook and viral replayability.', coverImage: 'https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['9:16 4K Vertical Master', 'Dynamic Subtitles & SFX'], benefits: ['Hook-driven pacing', 'Platform-native polish'] },
  { id: 'srv-12', group: 'Video Services', slug: 'shorts-editing', number: '12', title: 'Shorts Editing', shortDesc: 'High-impact YouTube Shorts & TikTok edits built for rapid growth.', description: 'Tight cuts, visual pattern interrupts, and bold motion typography.', coverImage: 'https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Vertical 60fps Export', 'Custom Captions'], benefits: ['Maximum completion rate', 'Fast turnaround'] },
  { id: 'srv-13', group: 'Video Services', slug: 'promotional-videos', number: '13', title: 'Promotional Videos', shortDesc: 'Product launches, brand teasers, and high-converting promo films.', description: 'Polished promotional storytelling combining footage, typography, and motion design.', coverImage: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['16:9 + 9:16 Cutdowns', 'Licensed Music & SFX Sync'], benefits: ['Launch-ready impact', 'Multi-platform formats'] },
  { id: 'srv-14', group: 'Video Services', slug: 'commercial-video-editing', number: '14', title: 'Commercial Video Editing', shortDesc: 'Agency-grade commercial ads for social, web, and broadcast campaigns.', description: 'Sharp editorial rhythm, cinema color grading, and persuasive visual storytelling.', coverImage: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Master Commercial Cut', 'Ad Ratio Variants'], benefits: ['Broadcast-level finish', 'Clear conversion arc'] },
  { id: 'srv-15', group: 'Video Services', slug: 'podcast-editing', number: '15', title: 'Podcast Editing', shortDesc: 'Multi-cam video podcast editing, audio mastering, and viral micro-clips.', description: 'Clean multi-camera switching, crisp dialogue mastering, and branded lower thirds.', coverImage: 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Full Episode Video/Audio', '3–5 Vertical Highlight Clips'], benefits: ['Studio-grade audio', 'Effortless weekly workflow'] },
  // Motion & 3D (5)
  { id: 'srv-16', group: 'Motion & 3D', slug: 'motion-graphics', number: '16', title: 'Motion Graphics', shortDesc: 'Kinetic typography, explainer animations, and sleek motion identity systems.', description: 'Custom graph-editor easing, bespoke transitions, and synchronized sound design.', coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['4K 60fps MP4 / ProRes', 'Transparent Alpha Exports'], benefits: ['Fluid custom choreography', 'Distinctive brand motion'] },
  { id: 'srv-17', group: 'Motion & 3D', slug: 'logo-animation', number: '17', title: 'Logo Animation', shortDesc: 'Memorable 2D and 3D logo reveals and stings for video & web.', description: 'Transform your static logo into a signature animated moment.', coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['4K Reveal + Sound Design', 'Transparent Alpha Version'], benefits: ['Instant brand authority', 'Reusable across all videos'] },
  { id: 'srv-18', group: 'Motion & 3D', slug: '2d-animation', number: '18', title: '2D Animation', shortDesc: 'Vector motion stories, UI animations, and animated social campaigns.', description: 'Clean vector animation crafted in After Effects for explainers and digital products.', coverImage: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['Full 2D Animated Master', 'Lottie / GIF Loops'], benefits: ['Crystal-clear storytelling', 'Lightweight web options'] },
  { id: 'srv-19', group: 'Motion & 3D', slug: '3d-design', number: '19', title: '3D Design', shortDesc: '3D product renders, abstract chrome art, 3D typography, and spatial scenes.', description: 'Studio-lit 3D visuals crafted with photorealistic materials and procedural shaders.', coverImage: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['4K Still Renders', 'Turntable / Loop Animations'], benefits: ['Hyper-real visual impact', 'No physical photoshoot needed'] },
  { id: 'srv-20', group: 'Motion & 3D', slug: 'product-visualization', number: '20', title: 'Product Visualization', shortDesc: 'Photorealistic 3D packaging mockups and commercial product animations.', description: 'Showcase hardware, cosmetics, and packaging in studio-grade 3D before manufacturing.', coverImage: 'https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?auto=format&fit=crop&w=1000&q=80', published: true, deliverables: ['High-Res Packshots', '360° Product Motion'], benefits: ['Faster launch timelines', 'Consistent studio lighting'] }
];

// PORTFOLIO PROJECTS (STRICTLY TAGGED TO SPECIFIC DISCIPLINES & CATEGORIES)
const DEFAULT_PORTFOLIO = [
  {
    id: 'prj-1', slug: 'monolith-audio-identity', title: 'MONOLITH AUDIO', subtitle: 'Architectural Brand Identity & Minimal Logo',
    discipline: 'Logo & Brand Identity', category: 'Brand Identity', subcategory: 'Minimal Logo',
    year: '2025', client: 'Monolith Acoustics', featured: true, published: true, isCaseStudy: true, isMotion3D: false, isCreativeLab: false,
    coverImage: 'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=1400&q=85',
    gallery: ['https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=1200&q=85', 'https://images.unsplash.com/photo-1626785774573-4b799315345d?auto=format&fit=crop&w=1200&q=85'],
    description: 'A brutalist-minimalist brand identity, bespoke geometric monogram, and architectural grid system for a studio monitor manufacturer.',
    background: 'Monolith needed to stand apart from generic audio hardware brands with an unmistakable editorial presence.',
    challenge: 'Balancing industrial acoustic precision with luxury warmth across physical hardware markings and digital launch assets.',
    solution: 'A modular Swiss grid system, razor-sharp monogram, and high-contrast monochrome + lime technical language.',
    tags: ['Brand Identity', 'Logo Design', 'Minimal Logo']
  },
  {
    id: 'prj-2', slug: 'kinetix-social-campaign', title: 'KINETIX LABS CAMPAIGN', subtitle: 'Instagram Carousel & Paid Social System',
    discipline: 'Social Media Design', category: 'Instagram Carousel', subcategory: 'Social Media Campaign',
    year: '2025', client: 'Kinetix Athletics', featured: true, published: true, isCaseStudy: true, isMotion3D: false, isCreativeLab: false,
    coverImage: 'https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1200&q=85',
    gallery: ['https://images.unsplash.com/photo-1611162617474-5b21e879e113?auto=format&fit=crop&w=1200&q=85'],
    description: 'A 30-asset social media campaign featuring kinetic typography carousels, Instagram stories, and high-CTR Meta ad creatives.',
    background: 'Launching a limited-edition urban running drop across Instagram and Facebook.',
    challenge: 'Stopping fast-scrolling feeds while maintaining cohesive luxury-sport brand DNA.',
    solution: 'High-contrast halftone textures, bold diagonal grids, and modular campaign templates.',
    tags: ['Social Media Design', 'Instagram Carousel', 'Facebook Ad Creative']
  },
  {
    id: 'prj-3', slug: 'creator-youtube-thumbnails', title: 'HIGH-CTR THUMBNAIL SUITE', subtitle: 'YouTube Thumbnail & Channel Branding',
    discipline: 'YouTube & Content Design', category: 'YouTube Thumbnail', subcategory: 'Channel Branding',
    year: '2025', client: 'Documentary & Tech Creators', featured: true, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: 'https://images.unsplash.com/photo-1611162616475-46b635cb6868?auto=format&fit=crop&w=1200&q=85',
    gallery: ['https://images.unsplash.com/photo-1611162616475-46b635cb6868?auto=format&fit=crop&w=1200&q=85'],
    description: 'Cinematic YouTube thumbnails crafted with advanced Photoshop lighting, clean 3-element focal hierarchy, and bold contrast.',
    background: 'Top creators need thumbnails that communicate an entire story in under 0.3 seconds.',
    challenge: 'Standing out on mobile screens without resorting to messy clickbait clutter.',
    solution: 'Dramatic rim lighting, hyper-real compositing, and unmistakable typographic hooks.',
    tags: ['YouTube Thumbnail', 'Video Thumbnail']
  },
  {
    id: 'prj-4', slug: 'solstice-packaging-system', title: 'SOLSTICE BOTANICALS', subtitle: 'Cosmetic Packaging & Bottle Label Architecture',
    discipline: 'Packaging Design', category: 'Cosmetic Packaging', subcategory: 'Bottle Label',
    year: '2024', client: 'Solstice Skin', featured: true, published: true, isCaseStudy: true, isMotion3D: false, isCreativeLab: false,
    coverImage: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85',
    gallery: ['https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1200&q=85'],
    description: 'Tactile apothecary-inspired packaging, blind-debossed folding cartons, and serene editorial bottle labels.',
    background: 'Transitioning an artisan botanical brand into premium international retail boutiques.',
    challenge: 'Communicating clinical efficacy alongside raw organic purity.',
    solution: 'Refined serif-and-monospace typography printed on uncoated textured stock.',
    tags: ['Packaging Design', 'Cosmetic Packaging', 'Bottle Label']
  },
  {
    id: 'prj-5', slug: 'apex-ecommerce-ads', title: 'APEX PERFORMANCE ADS', subtitle: 'E-commerce Ads & Promotional Banners',
    discipline: 'Advertising Design', category: 'E-commerce Ads', subcategory: 'Facebook Ads',
    year: '2025', client: 'Apex Gear', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: 'https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1200&q=85',
    gallery: ['https://images.unsplash.com/photo-1558655146-d09347e92766?auto=format&fit=crop&w=1200&q=85'],
    description: 'Conversion-focused product advertisements, multi-ratio display banners, and seasonal sales promotion creatives.',
    background: 'Scaling paid acquisition across Meta and Google Display networks.',
    challenge: 'Maintaining premium brand perception during high-urgency promotional campaigns.',
    solution: 'Clean product hero framing paired with crisp typographic offer badges.',
    tags: ['Facebook Ads', 'E-commerce Ads', 'Product Advertisements']
  },
  {
    id: 'prj-6', slug: 'nova-saas-ui', title: 'NOVA STUDIO DASHBOARD', subtitle: 'Website UI & Landing Page Design',
    discipline: 'UI & Digital Design', category: 'Landing Page Design', subcategory: 'Dashboard UI',
    year: '2025', client: 'Nova Cloud', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=85',
    gallery: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=85'],
    description: 'Editorial dark-mode SaaS landing page, component system, and high-density analytics dashboard UI.',
    background: 'Redesigning a developer platform for clarity and conversion.',
    challenge: 'Presenting complex data workflows with effortless visual hierarchy.',
    solution: 'Modular bento cards, restrained accent tokens, and razor-sharp typography.',
    tags: ['Website UI', 'Landing Page Design', 'Dashboard UI']
  },
  {
    id: 'prj-7', slug: 'obsidian-editorial-retouch', title: 'OBSIDIAN PORTRAIT GRADE', subtitle: 'Portrait Retouching & Creative Photo Editing',
    discipline: 'Photo Editing & Manipulation', category: 'Photo Retouching', subcategory: 'Color Grading',
    year: '2025', client: 'Editorial Lookbook', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1200&q=85',
    gallery: ['https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1200&q=85'],
    description: 'High-end frequency separation retouching, tonal sculpting, and cinematic film color grading.',
    background: 'Studio fashion portrait series requiring consistent editorial color science.',
    challenge: 'Preserving natural skin texture while achieving dramatic magazine contrast.',
    solution: 'Non-destructive dodge & burn with custom split-tone color curves.',
    tags: ['Photo Retouching', 'Color Grading', 'Portrait Retouching']
  },
  {
    id: 'prj-8', slug: 'aether-3d-chrome', title: 'AETHER CHROME 3D', subtitle: '3D Abstract Art & Motion Posters',
    discipline: 'Merchandise & Other Design', category: 'Experimental Design', subcategory: 'Digital Artwork',
    motionCategory: 'Motion Posters', threeDCategory: '3D Abstract Art',
    year: '2025', client: 'Studio Exploration', featured: true, published: true, isCaseStudy: false, isMotion3D: true, isCreativeLab: true,
    coverImage: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1400&q=85',
    gallery: ['https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?auto=format&fit=crop&w=1200&q=85'],
    description: 'Iridescent liquid-metal 3D sculptures paired with kinetic Swiss typography exploring weightlessness and refraction.',
    background: 'Created inside Arafat Hussain Creative Lab to push shader aesthetics.',
    challenge: 'Achieving photorealistic chrome dispersion with razor-sharp typographic overlays.',
    solution: 'Custom Blender 3D lighting rigs composited with After Effects displacement maps.',
    tags: ['3D Abstract Art', 'Motion Posters', 'Experimental Design']
  },
  {
    id: 'prj-9', slug: 'vortex-3d-product', title: 'VORTEX 3D HARDWARE', subtitle: '3D Product Design & Visualization',
    discipline: 'Packaging Design', category: 'Packaging Mockups', subcategory: 'Product Packaging',
    motionCategory: 'Product Animation', threeDCategory: '3D Product Design',
    year: '2025', client: 'Vortex Hardware', featured: false, published: true, isCaseStudy: false, isMotion3D: true, isCreativeLab: true,
    coverImage: 'https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?auto=format&fit=crop&w=1200&q=85',
    gallery: ['https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?auto=format&fit=crop&w=1200&q=85'],
    description: 'Studio-lit 3D product key visuals and kinetic reveal sequences for a hardware launch.',
    background: 'Launching photorealistic visuals prior to physical manufacturing.',
    challenge: 'Delivering tactile material fidelity purely in 3D.',
    solution: 'Procedural brushed-metal shaders and dramatic rim-lit camera sweeps.',
    tags: ['3D Product Design', 'Product Animation']
  },
  {
    id: 'food-poster-1', slug: 'food-poster-collection-1', title: 'FOOD POSTER COLLECTION 1', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: true, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-01.jpg', gallery: ['/projects/food-design/food-poster-01.jpg', '/projects/food-design/food-poster-02.jpg', '/projects/food-design/food-poster-03.jpg', '/projects/food-design/food-poster-04.jpg', '/projects/food-design/food-poster-05.jpg', '/projects/food-design/food-poster-06.jpg', '/projects/food-design/food-poster-07.jpg', '/projects/food-design/food-poster-08.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  },
  {
    id: 'food-poster-2', slug: 'food-poster-collection-2', title: 'FOOD POSTER COLLECTION 2', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-09.jpg', gallery: ['/projects/food-design/food-poster-09.jpg', '/projects/food-design/food-poster-10.jpg', '/projects/food-design/food-poster-11.jpg', '/projects/food-design/food-poster-12.jpg', '/projects/food-design/food-poster-13.jpg', '/projects/food-design/food-poster-14.jpg', '/projects/food-design/food-poster-15.jpg', '/projects/food-design/food-poster-16.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  },
  {
    id: 'food-poster-3', slug: 'food-poster-collection-3', title: 'FOOD POSTER COLLECTION 3', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-17.jpg', gallery: ['/projects/food-design/food-poster-17.jpg', '/projects/food-design/food-poster-18.jpg', '/projects/food-design/food-poster-19.jpg', '/projects/food-design/food-poster-20.jpg', '/projects/food-design/food-poster-21.jpg', '/projects/food-design/food-poster-22.jpg', '/projects/food-design/food-poster-23.jpg', '/projects/food-design/food-poster-24.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  },
  {
    id: 'food-poster-4', slug: 'food-poster-collection-4', title: 'FOOD POSTER COLLECTION 4', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-25.jpg', gallery: ['/projects/food-design/food-poster-25.jpg', '/projects/food-design/food-poster-26.jpg', '/projects/food-design/food-poster-27.jpg', '/projects/food-design/food-poster-28.jpg', '/projects/food-design/food-poster-29.jpg', '/projects/food-design/food-poster-30.jpg', '/projects/food-design/food-poster-31.jpg', '/projects/food-design/food-poster-32.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  },
  {
    id: 'food-poster-5', slug: 'food-poster-collection-5', title: 'FOOD POSTER COLLECTION 5', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-33.jpg', gallery: ['/projects/food-design/food-poster-33.jpg', '/projects/food-design/food-poster-34.jpg', '/projects/food-design/food-poster-35.jpg', '/projects/food-design/food-poster-36.jpg', '/projects/food-design/food-poster-37.jpg', '/projects/food-design/food-poster-38.jpg', '/projects/food-design/food-poster-39.jpg', '/projects/food-design/food-poster-40.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  },
  {
    id: 'food-poster-6', slug: 'food-poster-collection-6', title: 'FOOD POSTER COLLECTION 6', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-41.jpg', gallery: ['/projects/food-design/food-poster-41.jpg', '/projects/food-design/food-poster-42.jpg', '/projects/food-design/food-poster-43.jpg', '/projects/food-design/food-poster-44.jpg', '/projects/food-design/food-poster-45.jpg', '/projects/food-design/food-poster-46.jpg', '/projects/food-design/food-poster-47.jpg', '/projects/food-design/food-poster-48.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  },
  {
    id: 'food-poster-7', slug: 'food-poster-collection-7', title: 'FOOD POSTER COLLECTION 7', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-49.jpg', gallery: ['/projects/food-design/food-poster-49.jpg', '/projects/food-design/food-poster-50.jpg', '/projects/food-design/food-poster-51.jpg', '/projects/food-design/food-poster-52.jpg', '/projects/food-design/food-poster-53.jpg', '/projects/food-design/food-poster-54.jpg', '/projects/food-design/food-poster-55.jpg', '/projects/food-design/food-poster-56.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  },
  {
    id: 'food-poster-8', slug: 'food-poster-collection-8', title: 'FOOD POSTER COLLECTION 8', subtitle: 'Restaurant Social Media & Food Poster Design',
    discipline: 'Social Media Design', category: 'Food Poster', subcategory: 'Social Media Campaign',
    year: '2026', client: 'Restaurant Client Work', featured: false, published: true, isCaseStudy: false, isMotion3D: false, isCreativeLab: false,
    coverImage: '/projects/food-design/food-poster-57.jpg', gallery: ['/projects/food-design/food-poster-57.jpg', '/projects/food-design/food-poster-58.jpg', '/projects/food-design/food-poster-59.jpg', '/projects/food-design/food-poster-60.jpg', '/projects/food-design/food-poster-61.jpg', '/projects/food-design/food-poster-62.jpg', '/projects/food-design/food-poster-63.jpg', '/projects/food-design/food-poster-64.jpg'],
    description: 'Food and restaurant poster designs created for social media promotion.',
    background: '', challenge: '', solution: '', tags: ['Food Poster', 'Social Media Design', 'Restaurant Design']
  }
];

const DEFAULT_VIDEOS = [
  { id: 'vid-1', slug: 'studio-showreel-2026', title: 'Arafat Hussain — 2026 Creative Showreel', category: 'Brand Videos', duration: '01:24', tools: 'After Effects, Premiere Pro, Blender', featured: true, published: true, thumbnail: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1400&q=85', videoUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4', sourceType: 'youtube', description: 'A high-energy montage of brand identities, kinetic typography, commercial edits, and 3D motion experiments.', year: '2026' },
  { id: 'vid-2', slug: 'youtube-documentary-edit', title: 'High-Retention YouTube Documentary', category: 'YouTube Video Editing', duration: '12:40', tools: 'Premiere Pro, After Effects', featured: true, published: true, thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=85', videoUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4', sourceType: 'youtube', description: 'Narrative documentary edit with custom map animations, kinetic callouts, and cinematic sound design.', year: '2025' },
  { id: 'vid-3', slug: 'instagram-reels-pack', title: 'Viral Instagram Reels & Shorts Suite', category: 'Instagram Reels', duration: '00:34', tools: 'Premiere Pro, After Effects', featured: true, published: true, thumbnail: 'https://images.unsplash.com/photo-1536240478700-b869070f9279?auto=format&fit=crop&w=1200&q=85', videoUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4', sourceType: 'youtube', description: 'Fast-paced vertical video editing with dynamic captions, match-cuts, and crisp SFX.', year: '2025' },
  { id: 'vid-4', slug: 'commercial-product-ad', title: 'Commercial Product Launch Film', category: 'Commercial Ads', duration: '00:45', tools: 'After Effects, Blender, Premiere Pro', featured: true, published: true, thumbnail: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=85', videoUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4', sourceType: 'youtube', description: 'High-impact commercial spot combining 3D product reveals and kinetic typography.', year: '2025' },
  { id: 'food-vid-1', slug: 'food-video-1', title: 'Food Product Video 1', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: true, published: true, thumbnail: '/projects/food-design/food-poster-01.jpg', videoUrl: '/projects/food-video/food-video-01.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-2', slug: 'food-video-2', title: 'Food Product Video 2', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-02.jpg', videoUrl: '/projects/food-video/food-video-02.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-3', slug: 'food-video-3', title: 'Food Product Video 3', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-03.jpg', videoUrl: '/projects/food-video/food-video-03.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-4', slug: 'food-video-4', title: 'Food Product Video 4', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-04.jpg', videoUrl: '/projects/food-video/food-video-04.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-5', slug: 'food-video-5', title: 'Food Product Video 5', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-05.jpg', videoUrl: '/projects/food-video/food-video-05.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-6', slug: 'food-video-6', title: 'Food Product Video 6', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-06.jpg', videoUrl: '/projects/food-video/food-video-06.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-7', slug: 'food-video-7', title: 'Food Product Video 7', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-07.jpg', videoUrl: '/projects/food-video/food-video-07.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-8', slug: 'food-video-8', title: 'Food Product Video 8', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-08.jpg', videoUrl: '/projects/food-video/food-video-08.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-9', slug: 'food-video-9', title: 'Food Product Video 9', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-09.jpg', videoUrl: '/projects/food-video/food-video-09.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-10', slug: 'food-video-10', title: 'Food Product Video 10', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-10.jpg', videoUrl: '/projects/food-video/food-video-10.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' },
  { id: 'food-vid-11', slug: 'food-video-11', title: 'Food Product Video 11', category: 'Commercial Ads', duration: '00:08', tools: 'Video Editing', featured: false, published: true, thumbnail: '/projects/food-design/food-poster-11.jpg', videoUrl: '/projects/food-video/food-video-11.mp4', sourceType: 'mp4', description: 'Short food/product promotional video.', year: '2026' }
];

// 20 INTERNATIONAL CLIENT REVIEWS (LIVE ON HOMEPAGE, /reviews, AND CMS)
const DEFAULT_CLIENT_REVIEWS = [
  { id: 'rev-01', name: 'Marcus Vance', role: 'Founder, Apex Roasters', country: 'United States', flag: '🇺🇸', projectType: 'Brand Identity & Logo Design', platform: 'Fiverr', rating: 5.0, date: 'Dec 2026', verified: true, published: true, quote: 'Arafat completely transformed our coffee brand from a rough sketch into a bold, retail-ready identity. The brand guidelines document was super organized and every file format we needed for print and web was included on the first delivery.' },
  { id: 'rev-02', name: 'Hannah Lindqvist', role: 'Brand Manager, Nordik Glow', country: 'Sweden', flag: '🇸🇪', projectType: 'Product Packaging Design', platform: 'Upwork', rating: 5.0, date: 'Nov 2026', verified: true, published: true, quote: "Clean, minimal, and shelf-ready. Our skincare boxes look genuinely high-end now, and our print vendor didn't flag a single issue with the dielines or bleed setup. Will definitely come back for our next product line." },
  { id: 'rev-03', name: 'David Okafor', role: 'Tech YouTuber', country: 'United Kingdom', flag: '🇬🇧', projectType: 'YouTube Video Editing', platform: 'Fiverr', rating: 5.0, date: 'Nov 2026', verified: true, published: true, quote: 'My audience retention jumped by nearly 18% after switching to Arafat for editing. His pacing, sound design, and subtle motion callouts keep viewers hooked without feeling over-edited.' },
  { id: 'rev-04', name: 'Elena Weber', role: 'Marketing Lead, Kinetix Audio', country: 'Germany', flag: '🇩🇪', projectType: '3D Product Visualization', platform: 'Direct Client', rating: 5.0, date: 'Oct 2026', verified: true, published: true, quote: 'The 3D renders of our wireless headphones looked indistinguishable from studio photography. Lighting, reflections, and material textures were spot on, and turnaround was faster than our local agency.' },
  { id: 'rev-05', name: 'Liam Callahan', role: 'Content Creator', country: 'Canada', flag: '🇨🇦', projectType: 'YouTube Thumbnail Design', platform: 'Fiverr', rating: 5.0, date: 'Oct 2026', verified: true, published: true, quote: "Ordered a pack of 10 thumbnails and three of those videos became my highest-CTR uploads this year. Arafat understands visual hierarchy and mobile readability way better than most designers I've hired." },
  { id: 'rev-06', name: 'Sofia Morales', role: 'E-commerce Director, Solara Wear', country: 'Spain', flag: '🇪🇸', projectType: 'Social Media Design & Campaigns', platform: 'Upwork', rating: 5.0, date: 'Sep 2026', verified: true, published: true, quote: 'Consistent aesthetic across all our Instagram carousels, stories, and launch banners. Communication was effortless, and the editable templates saved our internal marketing team hours every week.' },
  { id: 'rev-07', name: 'Kenji Takahashi', role: 'Creative Producer, Studio K', country: 'Japan', flag: '🇯🇵', projectType: 'Logo Animation & Motion Graphics', platform: 'Behance', rating: 5.0, date: 'Sep 2026', verified: true, published: true, quote: 'Silky smooth easing and zero cliché templates. The 4-second logo reveal he animated for our studio intro feels bespoke, sharp, and timeless.' },
  { id: 'rev-08', name: 'Chloe Beaumont', role: 'Founder, Maison Lumière', country: 'France', flag: '🇫🇷', projectType: 'Cosmetic Packaging & Label Design', platform: 'Direct Client', rating: 5.0, date: 'Aug 2026', verified: true, published: true, quote: 'Arafat has a rare eye for luxury typography and spacing. Our perfume bottle labels and embossed outer cartons came out looking like a heritage Parisian brand.' },
  { id: 'rev-09', name: 'Noah van der Berg', role: 'Performance Marketer', country: 'Netherlands', flag: '🇳🇱', projectType: 'Facebook & Instagram Ad Creatives', platform: 'Fiverr', rating: 5.0, date: 'Aug 2026', verified: true, published: true, quote: "We tested Arafat's static and motion ad creatives against our previous agency's ads—his variations cut our cost per acquisition by 30%. He designs for conversions, not just looks." },
  { id: 'rev-10', name: 'Aisha Al-Mansoor', role: 'Operations Director, Desert Horizon Realty', country: 'United Arab Emirates', flag: '🇦🇪', projectType: 'Corporate Identity & Brand Guidelines', platform: 'Direct Client', rating: 5.0, date: 'Jul 2026', verified: true, published: true, quote: 'Professional from discovery call to final handover. He built our complete corporate visual system—logo, stationery, pitch decks, and signage—with remarkable attention to detail.' },
  { id: 'rev-11', name: 'Matteo Conti', role: 'Fitness Coach & Creator', country: 'Italy', flag: '🇮🇹', projectType: 'Instagram Reels & Short-Form Editing', platform: 'Fiverr', rating: 5.0, date: 'Jul 2026', verified: true, published: true, quote: 'Fast, punchy cuts with crisp captions and great music sync. Sent him raw phone footage and got back 15 scroll-stopping Reels ready to post.' },
  { id: 'rev-12', name: 'Lachlan Reid', role: 'SaaS Co-Founder, MetricFlow', country: 'Australia', flag: '🇦🇺', projectType: 'Website UI & Landing Page Design', platform: 'Upwork', rating: 5.0, date: 'Jun 2026', verified: true, published: true, quote: "Our Figma handoff was spotless—proper auto-layout, component variants, and responsive frames for mobile and desktop. Our front-end developer loved working from Arafat's files." },
  { id: 'rev-13', name: 'Priya Nair', role: 'Brand Lead, Botanica Tea Co.', country: 'Singapore', flag: '🇸🇬', projectType: 'Commercial Product Video Editing', platform: 'Direct Client', rating: 5.0, date: 'Jun 2026', verified: true, published: true, quote: 'The 30-second commercial edit exceeded every expectation. Color grading was rich and warm, transitions were seamless, and every single revision note was handled within hours.' },
  { id: 'rev-14', name: 'Lucas Ferreira', role: 'Esports Team Manager, Nova Gaming', country: 'Brazil', flag: '🇧🇷', projectType: 'Gaming & Merchandise Design', platform: 'Fiverr', rating: 5.0, date: 'May 2026', verified: true, published: true, quote: "Hired Arafat for our team jerseys, stream overlays, and tournament posters. Our fans immediately asked where to buy the jersey—easily the sharpest merch drop we've ever done." },
  { id: 'rev-15', name: 'Freja Sorensen', role: 'Editorial Coordinator, Vesterbro Interiors', country: 'Denmark', flag: '🇩🇰', projectType: 'Print Design (Brochure & Catalogue)', platform: 'Upwork', rating: 5.0, date: 'May 2026', verified: true, published: true, quote: 'Designed our 48-page seasonal furniture catalogue with balanced grids and refined editorial typography. Print proofs came back flawless on the first run.' },
  { id: 'rev-16', name: 'Daniel Kim', role: 'Product Manager, PulseApp', country: 'South Korea', flag: '🇰🇷', projectType: 'Kinetic Typography & 2D Motion', platform: 'Behance', rating: 5.0, date: 'Apr 2026', verified: true, published: true, quote: 'We needed a high-energy launch teaser for our mobile app and Arafat nailed the rhythm on the first draft. Crisp typography motion that immediately grabs attention on LinkedIn and X.' },
  { id: 'rev-17', name: 'Nadia Kowalski', role: 'Studio Photographer', country: 'Poland', flag: '🇵🇱', projectType: 'Photo Retouching & Manipulation', platform: 'Fiverr', rating: 5.0, date: 'Apr 2026', verified: true, published: true, quote: 'Natural skin texture preservation with spotless lighting cleanup and compositing. Zero plastic look—he treats high-resolution editorial retouching with real craft.' },
  { id: 'rev-18', name: 'Tariq Al-Harbi', role: 'CEO, Riyadh Ventures', country: 'Saudi Arabia', flag: '🇸🇦', projectType: 'Rebranding & Executive Presentations', platform: 'Direct Client', rating: 5.0, date: 'Mar 2026', verified: true, published: true, quote: 'Arafat modernized our entire visual presence and rebuilt our investor deck from scratch. The clarity and polish made a noticeable difference during our Series A meetings.' },
  { id: 'rev-19', name: 'Aoife Murphy', role: "Podcast Host, The Founder's Table", country: 'Ireland', flag: '🇮🇪', projectType: 'Podcast Editing & Cover Art', platform: 'Upwork', rating: 5.0, date: 'Mar 2026', verified: true, published: true, quote: 'From cleaning up room echo to crafting our Apple Podcasts cover and weekly YouTube clips, Arafat handles our post-production like clockwork. Reliable, creative, and easy to work with.' },
  { id: 'rev-20', name: 'Sebastian Keller', role: 'Head of Marketing, Helvetia Tech', country: 'Switzerland', flag: '🇨🇭', projectType: 'Explainer Video & 3D Motion', platform: 'Direct Client', rating: 5.0, date: 'Feb 2026', verified: true, published: true, quote: "Explaining complex B2B hardware in 60 seconds isn't easy, yet Arafat turned our script into a crystal-clear 3D motion explainer that our sales team now plays in every client demo." }
];

const DEFAULT_FAQS = [
  { id: 'faq-1', category: 'Services', question: 'What services do you offer?', answer: 'I offer end-to-end Graphic Design (across 10 disciplines including Logos, Brand Identity, Social Media, YouTube Thumbnails, Print, Packaging, Ads, Photo Editing, UI), Video Editing (YouTube, Reels, Shorts, Commercials, Podcasts), Motion Graphics, and 3D Design.', published: true, order: 1 },
  { id: 'faq-2', category: 'Process', question: 'How can I start a project?', answer: 'Submit your project brief via the Contact page with your service, timeline, and budget range. I respond within 24 hours to align on scope and kickoff.', published: true, order: 2 },
  { id: 'faq-3', category: 'Timeline', question: 'How long does a project take?', answer: 'Thumbnails and social kits take 24–72 hours. Video edits take 2–5 days. Complete Brand Identity and Packaging systems typically take 2–4 weeks.', published: true, order: 3 },
  { id: 'faq-4', category: 'Deliverables', question: 'What file formats do you deliver?', answer: 'Graphic design: AI, EPS, SVG, PDF, PSD, Figma, PNG, JPG. Video & Motion: 4K MP4, ProRes, Alpha-channel MOV, and source project files on request.', published: true, order: 4 },
  { id: 'faq-5', category: 'Process', question: 'What is your revision policy?', answer: 'Every project includes structured, collaborative revision rounds so we refine every detail until it aligns 100% with your vision.', published: true, order: 5 },
  { id: 'faq-6', category: 'General', question: 'Do you work with international clients?', answer: 'Yes! I collaborate remotely with founders, agencies, and creators across North America, Europe, the Middle East, Australia, and Asia.', published: true, order: 6 }
];

const DEFAULT_CUSTOM_PAGES = [
  {
    id: 'page-privacy', slug: 'privacy-policy', title: 'Privacy Policy', published: true, isSystem: true,
    sections: [{ id: 'priv-1', type: 'rich_editorial', visible: true, layout: 'centered', bg: 'default', align: 'left', spacing: 'normal', motion: 'fade-up', data: { eyebrow: 'LEGAL / PRIVACY', heading: 'Privacy Policy', body: 'Arafat Hussain Studio respects your privacy. Information submitted through our Contact & Project Inquiry forms or Newsletter signup is used solely to communicate regarding your creative inquiry or send requested updates. We never sell or share your data with third parties. Contact hello@arafathussain.studio to request data deletion.' } }]
  },
  {
    id: 'page-terms', slug: 'terms', title: 'Terms & Conditions', published: true, isSystem: true,
    sections: [{ id: 'terms-1', type: 'rich_editorial', visible: true, layout: 'centered', bg: 'default', align: 'left', spacing: 'normal', motion: 'fade-up', data: { eyebrow: 'LEGAL / TERMS', heading: 'Terms & Conditions', body: 'All creative work, portfolio case studies, and visual assets displayed on this website are the intellectual property of Arafat Hussain Studio or respective commissioned clients. Final commercial rights to custom deliverables transfer to the client upon full settlement of the agreed project fee.' } }]
  }
];

// ALL 28 INDEPENDENTLY EDITABLE, REORDERABLE, HIDEABLE HOMEPAGE SECTIONS
const DEFAULT_HOMEPAGE_SECTIONS = [
  { id: 'sec-01', type: 'announcement', label: '01. Announcement Bar', visible: true, layout: 'centered', bg: 'accent', align: 'center', spacing: 'compact', motion: 'none', data: { status: 'AVAILABLE', text: 'Booking select Brand Identity, Graphic, Video & 3D commissions.', promo: 'Priority turnaround available', ctaText: 'Start a Project', ctaLink: '/contact' } },
  { id: 'sec-02', type: 'navigation', label: '02. Creative Navigation', visible: true, layout: 'split', bg: 'default', align: 'left', spacing: 'compact', motion: 'none', data: { sticky: true, showAdminBtn: true, showMegaMenu: true } },
  { id: 'sec-03', type: 'hero', label: '03. Cinematic Hero', visible: true, layout: 'asymmetric', bg: 'default', align: 'left', spacing: 'spacious', motion: 'split-text', data: { badge: 'AVAILABLE FOR GLOBAL COMMISSIONS', name: 'ARAFAT HUSSAIN', designation: 'Creative Director · Graphic, Video, Motion & 3D Designer', headline: 'VISUAL SYSTEMS BUILT TO DOMINATE.', intro: 'An independent creative studio crafting editorial brand identities, scroll-stopping campaigns, kinetic motion graphics, and high-retention video stories.', primaryCtaText: 'Start a Project', primaryCtaLink: '/contact', secondaryCtaText: 'Explore Portfolio', secondaryCtaLink: '/portfolio', heroImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=85' } },
  { id: 'sec-04', type: 'creative_intro', label: '04. Creative Introduction', visible: true, layout: 'centered', bg: 'surface', align: 'left', spacing: 'spacious', motion: 'fade-up', data: { eyebrow: 'STUDIO MANIFESTO', heading: 'WE DO NOT DECORATE. WE ARCHITECT VISUAL AUTHORITY.', description: 'From razor-sharp geometric brand marks and tactile packaging to 60fps kinetic typography and cinematic video edits—every pixel and frame is engineered to make your brand impossible to ignore.', ctaText: 'About the Studio', ctaLink: '/about' } },
  { id: 'sec-05', type: 'brand_strip', label: '05. Trusted Brand / Client Showcase', visible: true, layout: 'centered', bg: 'default', align: 'center', spacing: 'compact', motion: 'marquee', data: { label: 'STUDIO COLLABORATION & DISCIPLINE MARQUEE (EDITABLE IN CMS)', items: ['BRAND IDENTITY', 'PACKAGING DESIGN', 'MOTION GRAPHICS', 'YOUTUBE EDITING', '3D VISUALIZATION', 'EDITORIAL PRINT', 'SOCIAL CAMPAIGNS'] } },
  { id: 'sec-06', type: 'featured_graphic', label: '06. Featured Graphic Design Projects', visible: true, layout: 'asymmetric', bg: 'default', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: '01 / FEATURED WORK', heading: 'CRAFTED FOR IMPACT', description: 'Flagship graphic design projects spanning identity, packaging, social media, and creator branding.' } },
  { id: 'sec-07', type: 'categories_explorer', label: '07. Graphic Design Categories Explorer', visible: true, layout: 'grid', bg: 'surface', align: 'left', spacing: 'spacious', motion: 'fade-up', data: { eyebrow: '02 / 10 DISCIPLINES · 98+ CATEGORIES', heading: 'EXPLORE BY DESIGN DISCIPLINE', description: 'Click any discipline or specific category to view strictly filtered, dedicated portfolio galleries.' } },
  { id: 'sec-08', type: 'discipline_showcase', label: '08. Logo & Branding Showcase', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: 'DISCIPLINE 01', heading: 'LOGO & BRAND IDENTITY', description: 'Minimal marks, monograms, corporate identities, and comprehensive brand guidelines.', disciplineFilter: 'Logo & Brand Identity', ctaLink: '/portfolio/category/logo-brand-identity' } },
  { id: 'sec-09', type: 'discipline_showcase', label: '09. Social Media Design Showcase', visible: true, layout: 'grid', bg: 'surface', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: 'DISCIPLINE 02', heading: 'SOCIAL MEDIA DESIGN', description: 'Instagram carousels, stories, Facebook ads, and cohesive social feed systems.', disciplineFilter: 'Social Media Design', ctaLink: '/portfolio/category/social-media-design' } },
  { id: 'sec-10', type: 'discipline_showcase', label: '10. Print & Packaging Showcase', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: 'DISCIPLINE 03', heading: 'PRINT & PACKAGING', description: 'Tactile product boxes, cosmetic labels, brochures, posters, and 3D packaging mockups.', disciplineFilter: 'Packaging Design', ctaLink: '/portfolio/category/packaging-design' } },
  { id: 'sec-11', type: 'discipline_showcase', label: '11. Advertising Creative Showcase', visible: true, layout: 'grid', bg: 'surface', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: 'DISCIPLINE 04', heading: 'ADVERTISING CREATIVE', description: 'Performance-driven Facebook Ads, display banners, and e-commerce product campaigns.', disciplineFilter: 'Advertising Design', ctaLink: '/portfolio/category/advertising-design' } },
  { id: 'sec-12', type: 'discipline_showcase', label: '12. UI & Digital Design Showcase', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: 'DISCIPLINE 05', heading: 'UI & DIGITAL DESIGN', description: 'Editorial landing pages, SaaS dashboards, mobile interfaces, and web graphics.', disciplineFilter: 'UI & Digital Design', ctaLink: '/portfolio/category/ui-digital-design' } },
  { id: 'sec-13', type: 'photo_editing_showcase', label: '13. Photo Editing Showcase (Before/After)', visible: true, layout: 'split', bg: 'surface', align: 'left', spacing: 'spacious', motion: 'fade-up', data: { eyebrow: 'DISCIPLINE 06 / INTERACTIVE', heading: 'PHOTO EDITING & RETOUCHING', description: 'Drag the interactive slider to compare raw photography against editorial color grading and retouching.', beforeImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1200&q=80&sat=-100', afterImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1200&q=85', ctaLink: '/portfolio/category/photo-editing-manipulation' } },
  { id: 'sec-14', type: 'video_showcase', label: '14. Video Editing Showcase', visible: true, layout: 'asymmetric', bg: 'default', align: 'left', spacing: 'spacious', motion: 'stagger', data: { eyebrow: '03 / VIDEO PORTFOLIO', heading: 'VIDEO EDITING SHOWCASE', description: 'YouTube documentaries, high-retention Reels & Shorts, commercial ads, and podcast edits.', ctaText: 'Watch All Videos', ctaLink: '/video' } },
  { id: 'sec-15', type: 'motion_showcase', label: '15. Motion Graphics Showcase', visible: true, layout: 'grid', bg: 'surface', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: '04 / KINETIC', heading: 'MOTION GRAPHICS', description: 'Logo animations, kinetic typography, 2D/3D motion systems, and animated ads.', ctaText: 'Explore Motion', ctaLink: '/motion-graphics' } },
  { id: 'sec-16', type: 'threed_showcase', label: '16. 3D Design Showcase', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: '05 / SPATIAL', heading: '3D DESIGN & VISUALIZATION', description: 'Photorealistic 3D product renders, packaging mockups, 3D typography, and abstract chrome art.', ctaText: 'Explore 3D Lab', ctaLink: '/3d-design' } },
  { id: 'sec-17', type: 'process', label: '17. Creative Process (7 Steps)', visible: true, layout: 'grid', bg: 'surface', align: 'left', spacing: 'spacious', motion: 'stagger', data: { eyebrow: '06 / METHODOLOGY', heading: 'THE CREATIVE PROCESS', description: 'A disciplined 7-stage studio workflow engineered for clarity, speed, and unmistakable visual results.', steps: [{ num: '01', title: 'Discovery', desc: 'Aligning on brand goals, audience psychology, and competitive whitespace.' }, { num: '02', title: 'Briefing', desc: 'Defining exact deliverables, technical specs, timeline, and creative scope.' }, { num: '03', title: 'Research', desc: 'Deep visual audit, cultural references, and art-direction territory mapping.' }, { num: '04', title: 'Concept', desc: 'Developing bold conceptual directions, wireframes, and styleframes.' }, { num: '05', title: 'Design', desc: 'Executing high-craft graphic, motion, or video production with precision.' }, { num: '06', title: 'Revisions', desc: 'Collaborative refinement rounds to polish every typographic and kinetic detail.' }, { num: '07', title: 'Final Delivery', desc: 'Master files, guidelines, and launch-ready assets handed off cleanly.' }] } },
  { id: 'sec-18', type: 'services_overview', label: '18. Services Overview', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'spacious', motion: 'fade-up', data: { eyebrow: '07 / CAPABILITIES', heading: 'STUDIO SERVICES', description: '20 specialized creative services organized across Graphic Design, Video Services, and Motion & 3D.' } },
  { id: 'sec-19', type: 'about_section', label: '19. About Arafat Hussain', visible: true, layout: 'split', bg: 'surface', align: 'left', spacing: 'spacious', motion: 'fade-up', data: { eyebrow: '08 / THE FOUNDER', heading: 'ARAFAT HUSSAIN', ctaText: 'Read Full Story', ctaLink: '/about' } },
  { id: 'sec-20', type: 'skills_software', label: '20. Skills & Software', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: '09 / STACK', heading: 'SKILLS & SOFTWARE' } },
  { id: 'sec-21', type: 'timeline', label: '21. Experience Timeline', visible: true, layout: 'grid', bg: 'surface', align: 'left', spacing: 'normal', motion: 'stagger', data: { eyebrow: '10 / JOURNEY', heading: 'EXPERIENCE TIMELINE' } },
  { id: 'sec-22', type: 'stats', label: '22. Statistics & Achievements', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'fade-up', data: { eyebrow: 'BY THE NUMBERS', heading: 'STUDIO METRICS', items: [{ id: 'st-1', value: 500, suffix: '+', label: 'Projects Completed', visible: true }, { id: 'st-2', value: 180, suffix: '+', label: 'Global Clients Served', visible: true }, { id: 'st-3', value: 7, suffix: '+', label: 'Years Experience', visible: true }, { id: 'st-4', value: 98, suffix: '+', label: 'Design & Motion Categories', visible: true }] } },
  { id: 'sec-23', type: 'case_studies', label: '23. Featured Case Studies', visible: true, layout: 'grid', bg: 'surface', align: 'left', spacing: 'spacious', motion: 'fade-up', data: { eyebrow: '11 / DEEP DIVES', heading: 'FEATURED CASE STUDIES', description: 'Behind the strategy, creative challenge, and final visual execution.' } },
  { id: 'sec-24', type: 'reviews', label: '24. Client Reviews (Fiverr-Style)', visible: true, layout: 'centered', bg: 'default', align: 'left', spacing: 'spacious', motion: 'fade-up', data: { eyebrow: '12 / VERIFIED FEEDBACK', heading: 'CLIENT REVIEWS' } },
  { id: 'sec-25', type: 'faq', label: '25. Frequently Asked Questions', visible: true, layout: 'split', bg: 'surface', align: 'left', spacing: 'normal', motion: 'fade-up', data: { eyebrow: '13 / QUESTIONS', heading: 'FREQUENTLY ASKED QUESTIONS' } },
  { id: 'sec-26', type: 'contact_cta', label: '26. Contact / Let\'s Work Together', visible: true, layout: 'centered', bg: 'accent', align: 'center', spacing: 'spacious', motion: 'fade-up', data: { badge: 'ACCEPTING NEW PROJECTS', heading: "LET'S WORK TOGETHER", description: 'Have an ambitious brand, graphic, video, or 3D project? Let’s craft something unforgettable.', ctaText: 'Contact Now', ctaLink: '/contact' } },
  { id: 'sec-27', type: 'newsletter', label: '27. Newsletter Signup', visible: true, layout: 'centered', bg: 'surface', align: 'center', spacing: 'normal', motion: 'fade-up', data: { enabled: true } },
  { id: 'sec-28', type: 'footer', label: '28. Large Creative Footer', visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'none', data: { showBackToTop: true } }
];

// 17 REUSABLE PAGE BUILDER TEMPLATES
const SECTION_TEMPLATES = [
  { type: 'hero', label: 'Hero', data: { badge: 'FEATURED', name: 'ARAFAT HUSSAIN', designation: 'Creative Director', headline: 'BOLD CREATIVE DIRECTION.', intro: 'Crafting iconic brands and kinetic stories.', primaryCtaText: 'Start a Project', primaryCtaLink: '/contact', secondaryCtaText: 'Portfolio', secondaryCtaLink: '/portfolio', heroImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=85' } },
  { type: 'creative_intro', label: 'Split Hero / Editorial Manifesto', data: { eyebrow: 'EDITORIAL', heading: 'NEW CREATIVE STATEMENT', description: 'Write your custom studio narrative here.', ctaText: 'Learn More', ctaLink: '/about' } },
  { type: 'featured_graphic', label: 'Image Gallery / Featured Project', data: { eyebrow: 'GALLERY', heading: 'FEATURED VISUALS', description: 'Asymmetric visual portfolio presentation.' } },
  { type: 'categories_explorer', label: 'Masonry / Categories Explorer', data: { eyebrow: 'DISCIPLINES', heading: 'EXPLORE CATEGORIES', description: 'Browse by discipline.' } },
  { type: 'discipline_showcase', label: 'Portfolio Grid', data: { eyebrow: 'PORTFOLIO', heading: 'SELECTED WORKS', description: 'Curated discipline showcase.', disciplineFilter: 'Logo & Brand Identity', ctaLink: '/portfolio' } },
  { type: 'photo_editing_showcase', label: 'Before/After Photo Comparison', data: { eyebrow: 'RETOUCHING', heading: 'BEFORE & AFTER', description: 'Interactive comparison slider.', beforeImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1200&q=80&sat=-100', afterImage: 'https://images.unsplash.com/photo-1542038784456-1ea8e935640e?auto=format&fit=crop&w=1200&q=85', ctaLink: '/portfolio/category/photo-editing-manipulation' } },
  { type: 'video_showcase', label: 'Video Showcase', data: { eyebrow: 'VIDEO', heading: 'FEATURED REELS', description: 'Watch our latest productions.', ctaText: 'All Videos', ctaLink: '/video' } },
  { type: 'services_overview', label: 'Service Grid', data: { eyebrow: 'SERVICES', heading: 'WHAT WE DO', description: 'Full-spectrum creative capabilities.' } },
  { type: 'about_section', label: 'About Section', data: { eyebrow: 'ABOUT', heading: 'ARAFAT HUSSAIN', ctaText: 'Read Story', ctaLink: '/about' } },
  { type: 'timeline', label: 'Timeline', data: { eyebrow: 'TIMELINE', heading: 'EXPERIENCE & JOURNEY' } },
  { type: 'reviews', label: 'Testimonials / Reviews', data: { eyebrow: 'REVIEWS', heading: 'CLIENT FEEDBACK' } },
  { type: 'faq', label: 'FAQ Accordion', data: { eyebrow: 'FAQ', heading: 'COMMON QUESTIONS' } },
  { type: 'contact_cta', label: 'Contact CTA Banner', data: { badge: 'OPEN FOR WORK', heading: "LET'S CREATE", description: 'Ready to elevate your brand?', ctaText: 'Get in Touch', ctaLink: '/contact' } },
  { type: 'brand_strip', label: 'Marquee Strip', data: { label: 'STUDIO MARQUEE', items: ['BRANDING', 'MOTION', 'VIDEO', '3D DESIGN'] } },
  { type: 'stats', label: 'Statistics', data: { eyebrow: 'METRICS', heading: 'IMPACT IN NUMBERS', items: [{ id: 's1', value: 100, suffix: '%', label: 'Commitment', visible: true }, { id: 's2', value: 500, suffix: '+', label: 'Deliverables', visible: true }] } },
  { type: 'newsletter', label: 'Newsletter', data: { enabled: true } },
  { type: 'rich_editorial', label: 'Custom Rich Editorial', data: { eyebrow: 'CUSTOM', heading: 'Custom Section', body: 'Add your custom text, image, and CTA.', ctaText: 'Contact', ctaLink: '/contact', image: '' } }
];

// ============================================================================
// 4. ULTRA-SMOOTH MOTION COMPONENTS (60FPS, REDUCED-MOTION SAFE)
// ============================================================================
function useMotionLevel(cmsPreference) {
  const [osReduced, setOsReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setOsReduced(mq.matches);
    const handler = (e) => setOsReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  if (osReduced || cmsPreference === 'reduced') return 'reduced';
  return cmsPreference || 'standard';
}

function Reveal({ children, className = '', delay = 0, motionLevel = 'standard' }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(motionLevel === 'reduced');

  useEffect(() => {
    if (motionLevel === 'reduced') {
      setVisible(true);
      return;
    }
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [motionLevel]);

  const translateY = motionLevel === 'subtle' ? '14px' : '28px';
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translate3d(0,0,0)' : `translate3d(0,${translateY},0)`,
        transition: motionLevel === 'reduced'
          ? 'none'
          : `opacity 700ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, transform 700ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms`
      }}
    >
      {children}
    </div>
  );
}

function SplitHeadline({ text = '', className = '', motionLevel = 'standard' }) {
  const words = String(text).split(' ');
  return (
    <h1 className={className}>
      {words.map((word, idx) => (
        <span key={idx} className="inline-block overflow-hidden mr-[0.25em] align-bottom">
          <span
            className="inline-block"
            style={{
              animation: motionLevel === 'reduced'
                ? 'none'
                : `wordReveal 750ms cubic-bezier(0.22, 1, 0.36, 1) ${idx * 65}ms both`
            }}
          >
            {word}
          </span>
        </span>
      ))}
    </h1>
  );
}

function MagneticButton({ children, onClick, className = '', style = {}, motionLevel = 'standard', type = 'button', disabled = false }) {
  const ref = useRef(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e) => {
    if (motionLevel !== 'standard' || !ref.current || window.innerWidth < 1024) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.18;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.18;
    setOffset({ x, y });
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setOffset({ x: 0, y: 0 })}
      className={className}
      style={{
        ...style,
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease'
      }}
    >
      {children}
    </button>
  );
}

function AnimatedCounter({ value, suffix = '' }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started.current) {
          started.current = true;
          const target = Number(value) || 0;
          const duration = 1200;
          const startTime = performance.now();
          const tick = (now) => {
            const p = Math.min((now - startTime) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            setCount(Math.round(target * eased));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [value]);

  return <span ref={ref}>{count}{suffix}</span>;
}

function BeforeAfterSlider({ beforeImage, afterImage, accent }) {
  const [pos, setPos] = useState(50);
  const containerRef = useRef(null);

  const updatePos = (clientX) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    setPos(pct);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => { if (e.buttons === 1) updatePos(e.clientX); }}
      onClick={(e) => updatePos(e.clientX)}
      onTouchMove={(e) => { if (e.touches[0]) updatePos(e.touches[0].clientX); }}
      className="relative w-full aspect-[16/10] rounded-3xl overflow-hidden select-none cursor-ew-resize border border-white/15"
      data-cursor="DRAG"
    >
      <img src={afterImage} alt="After Retouching" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 overflow-hidden" style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}>
        <img src={beforeImage} alt="Before Retouching" className="w-full h-full object-cover" />
      </div>
      <div className="absolute top-4 left-4 px-3 py-1 rounded-full bg-black/70 text-white font-mono text-[11px] uppercase">Before</div>
      <div className="absolute top-4 right-4 px-3 py-1 rounded-full bg-black/70 text-white font-mono text-[11px] uppercase">After</div>
      <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-xl" style={{ left: `${pos}%` }}>
        <div
          style={{ backgroundColor: accent, color: '#09090B' }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full flex items-center justify-center shadow-2xl"
        >
          <MoveHorizontal className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
}

function CustomCursor({ accentColor, motionLevel }) {
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [label, setLabel] = useState('');
  const [hovering, setHovering] = useState(false);
  const [isTouch, setIsTouch] = useState(true);

  useEffect(() => {
    const touch = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth < 1024;
    setIsTouch(touch);
    if (touch || motionLevel === 'reduced') return;

    const onMove = (e) => {
      setPos({ x: e.clientX, y: e.clientY });
      const target = e.target;
      const customEl = target.closest('[data-cursor]');
      if (customEl) {
        setLabel(customEl.getAttribute('data-cursor') || '');
        setHovering(true);
      } else {
        setLabel('');
        setHovering(!!target.closest('a, button, [role="button"], input, select, textarea'));
      }
    };
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => window.removeEventListener('mousemove', onMove);
  }, [motionLevel]);

  if (isTouch || motionLevel === 'reduced') return null;

  const size = label ? 64 : hovering ? 38 : 14;
  return (
    <div
      className="fixed top-0 left-0 pointer-events-none z-[9999] flex items-center justify-center font-mono text-[10px] font-bold tracking-wider uppercase transition-transform duration-150 ease-out"
      style={{
        transform: `translate3d(${pos.x - size / 2}px, ${pos.y - size / 2}px, 0)`,
        width: size,
        height: size,
        borderRadius: '9999px',
        backgroundColor: label ? accentColor : hovering ? 'transparent' : accentColor,
        color: '#09090B',
        border: hovering && !label ? `1.5px solid ${accentColor}` : 'none',
        mixBlendMode: label ? 'normal' : 'difference'
      }}
    >
      {label}
    </div>
  );
}

function VideoModal({ video, onClose }) {
  if (!video) return null;
  const isMp4 = video.sourceType === 'mp4' || (video.videoUrl && video.videoUrl.endsWith('.mp4'));
  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <div className="relative w-full max-w-5xl bg-zinc-950 border border-white/15 rounded-2xl overflow-hidden shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-zinc-400">{video.category} · {video.duration}</span>
            <h3 className="text-lg font-display font-bold text-white">{video.title}</h3>
          </div>
          <button onClick={onClose} className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="aspect-video bg-black w-full">
          {isMp4 ? (
            <video src={video.videoUrl} controls autoPlay className="w-full h-full object-contain" />
          ) : (
            <iframe src={video.videoUrl} title={video.title} className="w-full h-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
          )}
        </div>
        {video.description && (
          <div className="px-6 py-4 text-sm text-zinc-300 border-t border-white/10 flex flex-wrap justify-between gap-2">
            <span>{video.description}</span>
            {video.tools && <span className="font-mono text-xs opacity-60">Tools: {video.tools}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

function LightboxModal({ image, title, onClose }) {
  if (!image) return null;
  return (
    <div className="fixed inset-0 z-[110] bg-black/95 backdrop-blur-md flex items-center justify-center p-4" onClick={onClose}>
      <button onClick={onClose} className="absolute top-6 right-6 p-3 rounded-full bg-white/10 text-white hover:bg-white/20">
        <X className="w-6 h-6" />
      </button>
      <div className="max-w-6xl max-h-[90vh] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
        <img src={image} alt={title || 'Preview'} className="max-h-[82vh] w-auto object-contain rounded-xl shadow-2xl" />
        {title && <p className="mt-4 font-mono text-xs uppercase tracking-widest text-zinc-300">{title}</p>}
      </div>
    </div>
  );
}

// ============================================================================
// 5. MAIN APPLICATION COMPONENT
// ============================================================================
export default function App() {
  // --- Auth & Firestore State ---
  const [user, setUser] = useState(null);
  const [adminUid, setAdminUid] = useState(null);
  const [dbReady, setDbReady] = useState(false);

  // --- UI & Navigation State ---
  const [theme, setTheme] = useState('dark');
  const [route, setRoute] = useState('/');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [megaMenuOpen, setMegaMenuOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  const [lightbox, setLightbox] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmState, setConfirmState] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // --- CMS Data State ---
  const [globalSettings, setGlobalSettings] = useState(DEFAULT_GLOBAL_SETTINGS);
  const [uiText, setUiText] = useState(DEFAULT_UI_TEXT);
  const [aboutData, setAboutData] = useState(DEFAULT_ABOUT_DATA);
  const [disciplineGroups, setDisciplineGroups] = useState(DEFAULT_DISCIPLINE_GROUPS);
  const [homepageSections, setHomepageSections] = useState(DEFAULT_HOMEPAGE_SECTIONS);
  const [services, setServices] = useState(DEFAULT_SERVICES);
  const [portfolio, setPortfolio] = useState(DEFAULT_PORTFOLIO);
  const [videos, setVideos] = useState(DEFAULT_VIDEOS);
  const [reviews, setReviews] = useState(DEFAULT_CLIENT_REVIEWS);
  const [faqs, setFaqs] = useState(DEFAULT_FAQS);
  const [customPages, setCustomPages] = useState(DEFAULT_CUSTOM_PAGES);
  const [inquiries, setInquiries] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [mediaLibrary, setMediaLibrary] = useState([
    { id: 'med-1', name: 'Hero Abstract Chrome', url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=85', type: 'image/jpeg', createdAt: Date.now() },
    { id: 'med-2', name: 'Monolith Packaging', url: 'https://images.unsplash.com/photo-1600607686527-6fb886090705?auto=format&fit=crop&w=1200&q=85', type: 'image/jpeg', createdAt: Date.now() },
    { id: 'med-3', name: 'Video Showreel Frame', url: 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=1200&q=85', type: 'image/jpeg', createdAt: Date.now() }
  ]);
  const [versionHistory, setVersionHistory] = useState([]);

  // --- LOCALSTORAGE CMS FALLBACK (when Firebase env is not configured) ---
  const [localLoaded, setLocalLoaded] = useState(false);
  useEffect(() => {
    if (db) { setLocalLoaded(true); return; }
    try {
      const raw = localStorage.getItem('arafat-cms-v1');
      if (raw) {
        const d = JSON.parse(raw);
        if (d.globalSettings) setGlobalSettings((p) => ({ ...p, ...d.globalSettings }));
        if (d.uiText) setUiText((p) => ({ ...p, ...d.uiText }));
        if (d.aboutData) setAboutData((p) => ({ ...p, ...d.aboutData }));
        if (Array.isArray(d.disciplineGroups) && d.disciplineGroups.length) setDisciplineGroups(d.disciplineGroups);
        if (Array.isArray(d.homepageSections) && d.homepageSections.length) setHomepageSections(d.homepageSections);
        if (Array.isArray(d.services) && d.services.length) setServices(d.services);
        if (Array.isArray(d.portfolio)) setPortfolio(d.portfolio);
        if (Array.isArray(d.videos)) setVideos(d.videos);
        if (Array.isArray(d.reviews)) setReviews(d.reviews);
        if (Array.isArray(d.faqs)) setFaqs(d.faqs);
        if (Array.isArray(d.customPages)) setCustomPages(d.customPages);
        if (Array.isArray(d.inquiries)) setInquiries(d.inquiries);
        if (Array.isArray(d.subscribers)) setSubscribers(d.subscribers);
        if (Array.isArray(d.mediaLibrary) && d.mediaLibrary.length) setMediaLibrary(d.mediaLibrary);
        if (d.theme) setTheme(d.theme);
      }
    } catch (e) { console.warn('local CMS load failed', e); }
    setLocalLoaded(true);
  }, []);
  useEffect(() => {
    if (db || !localLoaded) return;
    try {
      localStorage.setItem('arafat-cms-v1', JSON.stringify({ globalSettings, uiText, aboutData, disciplineGroups, homepageSections, services, portfolio, videos, reviews, faqs, customPages, inquiries, subscribers, mediaLibrary, theme }));
    } catch (e) { console.warn('local CMS save failed', e); }
  }, [localLoaded, globalSettings, uiText, aboutData, disciplineGroups, homepageSections, services, portfolio, videos, reviews, faqs, customPages, inquiries, subscribers, mediaLibrary, theme]);

  const motionLevel = useMotionLevel(globalSettings.motionPreference);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => setToast((prev) => (prev && Date.now() - prev.id >= 3400 ? null : prev)), 3500);
  }, []);

  const askConfirm = useCallback((title, message, onConfirm) => {
    setConfirmState({ title, message, onConfirm });
  }, []);

  // --- Inject Google Fonts & Motion Keyframes ---
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Syne:wght@600;700;800&display=swap';
    document.head.appendChild(link);

    const style = document.createElement('style');
    style.innerHTML = `
      html { scroll-behavior: smooth; }
      body { font-family: 'Inter', sans-serif; overflow-x: hidden; }
      .font-display { font-family: 'Syne', sans-serif; }
      .font-mono { font-family: 'JetBrains Mono', monospace; }
      @keyframes marquee { 0% { transform: translateX(0%); } 100% { transform: translateX(-50%); } }
      .animate-marquee { display: flex; width: max-content; animation: marquee 30s linear infinite; }
      .animate-marquee:hover { animation-play-state: paused; }
      @keyframes wordReveal {
        0% { transform: translateY(110%); opacity: 0; }
        100% { transform: translateY(0%); opacity: 1; }
      }
      @media (prefers-reduced-motion: reduce) {
        .animate-marquee { animation: none; }
      }
    `;
    document.head.appendChild(style);
    return () => {
      document.head.removeChild(link);
      document.head.removeChild(style);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 500);
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // --- Dynamic SEO Document Title ---
  useEffect(() => {
    if (route === '/') document.title = globalSettings.siteTitle;
    else if (route.startsWith('/portfolio/category/')) {
      const slug = route.replace('/portfolio/category/', '');
      document.title = `${slug.replace(/-/g, ' ').toUpperCase()} — ${globalSettings.brandName}`;
    } else {
      document.title = `${route.replace(/\//g, ' ').trim().toUpperCase() || 'HOME'} — ${globalSettings.brandName}`;
    }
  }, [route, globalSettings]);

  const navigate = useCallback((path) => {
    setRoute(path);
    setMobileMenuOpen(false);
    setMegaMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // --- FIREBASE AUTH (RULE 3: AUTH FIRST) ---
  useEffect(() => {
    if (!auth) return;
    const initAuth = async () => {
      try {
        await signInAnonymously(auth);
      } catch (e) {
        console.warn('Auth fallback:', e);
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(auth, (u) => setUser(u));
    return () => unsub();
  }, []);

  // --- FIREBASE FIRESTORE SYNC (RULE 1 & RULE 2: STRICT PATHS, NO COMPLEX QUERIES) ---
  useEffect(() => {
    if (!db || !user) return;
    const base = ['artifacts', appId, 'public', 'data'];

    const unsubs = [
      onSnapshot(doc(db, ...base, 'site_config', 'global'), (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setGlobalSettings((prev) => ({ ...prev, ...d }));
          if (d.defaultTheme) setTheme(d.defaultTheme);
        }
        setDbReady(true);
      }, (e) => console.warn(e)),
      onSnapshot(doc(db, ...base, 'site_config', 'ui_text'), (snap) => {
        if (snap.exists()) setUiText((prev) => ({ ...prev, ...snap.data() }));
      }, (e) => console.warn(e)),
      onSnapshot(doc(db, ...base, 'site_config', 'admin'), (snap) => {
        if (snap.exists()) setAdminUid(snap.data().uid || null);
      }, (e) => console.warn(e)),
      onSnapshot(doc(db, ...base, 'site_config', 'about'), (snap) => {
        if (snap.exists()) setAboutData((prev) => ({ ...prev, ...snap.data() }));
      }, (e) => console.warn(e)),
      onSnapshot(doc(db, ...base, 'site_config', 'disciplines'), (snap) => {
        if (snap.exists() && Array.isArray(snap.data().items) && snap.data().items.length > 0) {
          setDisciplineGroups(snap.data().items);
        }
      }, (e) => console.warn(e)),
      onSnapshot(doc(db, ...base, 'site_config', 'homepage_sections_v2'), (snap) => {
        if (snap.exists() && Array.isArray(snap.data().items) && snap.data().items.length > 0) {
          setHomepageSections(snap.data().items);
        }
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'services'), (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => String(a.number || '').localeCompare(String(b.number || '')));
          setServices(list);
        }
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'portfolio'), (snap) => {
        if (!snap.empty) setPortfolio(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'videos'), (snap) => {
        if (!snap.empty) setVideos(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'reviews'), (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
          setReviews(list);
        }
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'faqs'), (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (a.order || 0) - (b.order || 0));
          setFaqs(list);
        }
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'pages'), (snap) => {
        if (!snap.empty) setCustomPages(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'inquiries'), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setInquiries(list);
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'newsletter'), (snap) => {
        setSubscribers(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'media'), (snap) => {
        if (!snap.empty) setMediaLibrary(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      }, (e) => console.warn(e)),
      onSnapshot(collection(db, ...base, 'versions'), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setVersionHistory(list);
      }, (e) => console.warn(e))
    ];
    return () => unsubs.forEach((u) => u && u());
  }, [user]);

  const saveDoc = async (colName, docId, data) => {
    if (!db || !user) return;
    try {
      await setDoc(doc(db, 'artifacts', appId, 'public', 'data', colName, docId), data, { merge: true });
    } catch (err) {
      console.error('Firestore write error:', err);
    }
  };

  const removeDoc = async (colName, docId) => {
    if (!db || !user) return;
    try {
      await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', colName, docId));
    } catch (err) {
      console.error('Firestore delete error:', err);
    }
  };

  const claimAdmin = async () => {
    const uid = user?.uid || 'local-admin';
    setAdminUid(uid);
    if (db && user) await saveDoc('site_config', 'admin', { uid, claimedAt: Date.now() });
    showToast('Admin privileges activated!');
  };

  const isAdmin = !adminUid || (user && adminUid === user.uid) || adminUid === 'local-admin';
  const isDark = theme === 'dark';
  const accent = globalSettings.accentColor || '#D4FF00';
  const radius = globalSettings.borderRadius || 'rounded-2xl';
  const container = globalSettings.containerWidth || 'max-w-7xl';

  const bgMain = isDark ? 'bg-[#09090B] text-[#FAFAFA]' : 'bg-[#FAFAFA] text-[#09090B]';
  const bgSurface = isDark ? 'bg-[#111114]' : 'bg-[#F2F2F5]';
  const borderCol = isDark ? 'border-white/10' : 'border-black/10';
  const textMuted = isDark ? 'text-zinc-400' : 'text-zinc-600';

  const publishedServices = useMemo(() => services.filter((s) => s.published !== false), [services]);
  const publishedPortfolio = useMemo(() => portfolio.filter((p) => p.published !== false), [portfolio]);
  const publishedVideos = useMemo(() => videos.filter((v) => v.published !== false), [videos]);
  const publishedReviews = useMemo(() => reviews.filter((r) => r.published !== false), [reviews]);
  const publishedFaqs = useMemo(() => faqs.filter((f) => f.published !== false), [faqs]);

  // Flatten all categories for quick lookup
  const allGraphicCategories = useMemo(() => {
    const list = [];
    disciplineGroups.forEach((g) => {
      list.push({ name: g.name, slug: g.slug, isGroup: true, group: g });
      (g.categories || []).forEach((c) => {
        list.push({ name: c, slug: slugify(c), isGroup: false, group: g });
      });
    });
    return list;
  }, [disciplineGroups]);

  // Strict Category Filter Helper
  const getProjectsForCategorySlug = useCallback((catSlug) => {
    const match = allGraphicCategories.find((c) => c.slug === catSlug);
    if (!match) return { meta: null, items: [] };
    const items = publishedPortfolio.filter((p) => {
      if (match.isGroup) {
        return slugify(p.discipline) === match.slug ||
          (match.group.categories || []).some((sub) => slugify(sub) === slugify(p.category) || slugify(sub) === slugify(p.subcategory));
      }
      return slugify(p.category) === match.slug || slugify(p.subcategory) === match.slug || (p.tags || []).some((t) => slugify(t) === match.slug);
    });
    return { meta: match, items };
  }, [allGraphicCategories, publishedPortfolio]);

  // Newsletter state
  const [nlEmail, setNlEmail] = useState('');
  const [nlConsent, setNlConsent] = useState(false);
  const handleNewsletter = async (e) => {
    e.preventDefault();
    if (!nlEmail.trim() || !nlConsent) {
      showToast('Please enter your email and check the consent box.', 'error');
      return;
    }
    const entry = { email: nlEmail.trim(), consent: true, createdAt: Date.now() };
    if (db && user) await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'newsletter'), entry);
    else setSubscribers((prev) => [{ id: `sub-${Date.now()}`, ...entry }, ...prev]);
    setNlEmail('');
    setNlConsent(false);
    showToast('Subscribed to Studio Dispatch!');
  };

  // Interactive Section States
  const [activeDisciplineTab, setActiveDisciplineTab] = useState(0);
  const [activeServiceGroup, setActiveServiceGroup] = useState('Graphic Design');
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const [openFaqId, setOpenFaqId] = useState('faq-1');
  const [reviewSlideIdx, setReviewSlideIdx] = useState(0);
  const [revPlatformFilter, setRevPlatformFilter] = useState('All');
  const [revServiceFilter, setRevServiceFilter] = useState('All');
  const [revSearch, setRevSearch] = useState('');

  // ============================================================================
  // 6. 28-SECTION RENDERER (POWERS HOMEPAGE, CUSTOM PAGES & VISUAL PAGE BUILDER)
  // ============================================================================
  const renderSection = (sec, isPreview = false) => {
    if (!sec.visible && !isPreview) return null;
    const d = sec.data || {};
    const padClass = sec.spacing === 'compact' ? 'py-6 md:py-10' : sec.spacing === 'spacious' ? 'py-20 md:py-32' : 'py-14 md:py-24';
    const alignClass = sec.align === 'center' ? 'text-center items-center' : sec.align === 'right' ? 'text-right items-end' : 'text-left items-start';
    const sectionBg = sec.bg === 'surface' ? bgSurface : sec.bg === 'dark' ? 'bg-[#09090B] text-[#FAFAFA]' : '';

    switch (sec.type) {
      // 01. ANNOUNCEMENT BAR
      case 'announcement':
        return (
          <div key={sec.id} style={{ backgroundColor: accent, color: '#09090B' }} className="w-full px-4 py-2.5 text-xs md:text-sm font-medium border-b border-black/10">
            <div className={`${container} mx-auto flex flex-wrap items-center justify-center md:justify-between gap-2`}>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-2 w-2 rounded-full bg-black animate-pulse" />
                <span className="font-mono font-bold tracking-wider uppercase">{d.status}</span>
                <span className="hidden sm:inline opacity-60">|</span>
                <span>{d.text}</span>
              </div>
              <div className="flex items-center gap-3">
                {d.promo && <span className="hidden md:inline font-mono text-xs px-2 py-0.5 rounded bg-black/10">{d.promo}</span>}
                <button onClick={() => navigate(d.ctaLink || '/contact')} className="inline-flex items-center gap-1 font-bold underline underline-offset-4 hover:opacity-75">
                  {d.ctaText} <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        );

      // 02. CREATIVE NAVIGATION WITH 10-DISCIPLINE MEGA-MENU
      case 'navigation':
        return (
          <header
            key={sec.id}
            className={`${d.sticky !== false ? 'sticky top-0' : 'relative'} z-40 transition-all duration-300 border-b ${borderCol} ${
              scrolled ? (isDark ? 'bg-[#09090B]/90 backdrop-blur-xl py-0' : 'bg-[#FAFAFA]/90 backdrop-blur-xl py-0') : (isDark ? 'bg-[#09090B]/75 backdrop-blur-md' : 'bg-[#FAFAFA]/75 backdrop-blur-md')
            }`}
          >
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-4`}>
              <button onClick={() => navigate('/')} className="flex items-center gap-2.5">
                {globalSettings.logoImage ? (
                  <img src={globalSettings.logoImage} alt={globalSettings.brandName} className="h-8 w-auto object-contain" />
                ) : (
                  <span style={{ backgroundColor: accent, color: '#09090B' }} className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-extrabold text-sm">
                    {globalSettings.brandMark}
                  </span>
                )}
                <span className="font-display font-bold tracking-tight text-sm md:text-base uppercase">{globalSettings.brandName}</span>
              </button>

              <nav className="hidden xl:flex items-center gap-5 text-xs font-mono uppercase tracking-wider">
                <button onClick={() => navigate('/')} className={`hover:opacity-100 ${route === '/' ? 'font-bold opacity-100' : 'opacity-65'}`}>Home</button>
                {/* Graphic Design Mega Menu Trigger */}
                <div className="relative" onMouseEnter={() => setMegaMenuOpen(true)} onMouseLeave={() => setMegaMenuOpen(false)}>
                  <button
                    onClick={() => navigate('/portfolio/graphic-design')}
                    className={`inline-flex items-center gap-1 hover:opacity-100 ${route.startsWith('/portfolio') ? 'font-bold opacity-100' : 'opacity-65'}`}
                  >
                    Portfolio <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                  {megaMenuOpen && d.showMegaMenu !== false && (
                    <div className={`absolute top-full left-1/2 -translate-x-1/2 pt-4 w-[780px] z-50`}>
                      <div className={`p-6 rounded-2xl border ${borderCol} shadow-2xl ${isDark ? 'bg-[#111114]' : 'bg-white'} grid grid-cols-2 gap-4`}>
                        {disciplineGroups.map((grp) => (
                          <button
                            key={grp.id}
                            onClick={() => navigate(`/portfolio/category/${grp.slug}`)}
                            className={`text-left p-3 rounded-xl border ${borderCol} hover:border-current transition flex items-center justify-between`}
                          >
                            <div>
                              <div className="font-display font-bold text-xs uppercase">{grp.name}</div>
                              <div className={`text-[10px] mt-0.5 ${textMuted}`}>{grp.categories.length} Categories</div>
                            </div>
                            <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
                          </button>
                        ))}
                        <button onClick={() => navigate('/portfolio')} style={{ backgroundColor: accent, color: '#09090B' }} className="col-span-2 py-2.5 rounded-xl font-bold text-xs uppercase text-center">
                          {uiText.viewAllPortfolio}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                {[
                  ['Video', '/video'], ['Motion', '/motion-graphics'], ['3D', '/3d-design'],
                  ['Services', '/services'], ['Reviews', '/reviews'], ['About', '/about'],
                  ['FAQ', '/faq'], ['Contact', '/contact']
                ].map(([label, path]) => (
                  <button key={path} onClick={() => navigate(path)} className={`hover:opacity-100 ${route === path ? 'font-bold opacity-100' : 'opacity-65'}`} style={route === path ? { color: isDark ? accent : '#09090B' } : {}}>
                    {label}
                  </button>
                ))}
              </nav>

              <div className="flex items-center gap-2">
                <button onClick={() => setTheme(isDark ? 'light' : 'dark')} aria-label="Toggle Theme" className={`p-2.5 rounded-full border ${borderCol} hover:scale-105 transition`}>
                  {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
                {d.showAdminBtn !== false && (
                  <button onClick={() => navigate('/admin')} className={`hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-mono uppercase border ${borderCol}`}>
                    <Sliders className="w-3.5 h-3.5" /> {uiText.navCms}
                  </button>
                )}
                <MagneticButton motionLevel={motionLevel} onClick={() => navigate('/contact')} style={{ backgroundColor: accent, color: '#09090B' }} className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider">
                  {uiText.navCta} <ArrowUpRight className="w-3.5 h-3.5" />
                </MagneticButton>
                <button onClick={() => setMobileMenuOpen(true)} aria-label="Open Menu" className={`xl:hidden p-2.5 rounded-full border ${borderCol}`}>
                  <Menu className="w-5 h-5" />
                </button>
              </div>
            </div>
          </header>
        );

      // 03. CINEMATIC HERO
      case 'hero':
        return (
          <section key={sec.id} className={`relative overflow-hidden ${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className="pointer-events-none absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full blur-[150px] opacity-20" style={{ backgroundColor: accent }} />
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8 relative z-10`}>
              <div className={`grid grid-cols-1 ${sec.layout === 'centered' ? '' : 'lg:grid-cols-12'} gap-10 lg:gap-12 items-center`}>
                <div className={`${sec.layout === 'centered' ? 'max-w-4xl mx-auto text-center items-center' : 'lg:col-span-7'} flex flex-col ${alignClass}`}>
                  <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border ${borderCol} text-xs font-mono uppercase tracking-widest mb-6`}>
                    <span className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: accent }} />
                    {d.badge || globalSettings.availabilityText}
                  </div>
                  <p className="font-mono text-xs md:text-sm uppercase tracking-[0.25em] mb-3 opacity-75">
                    {d.name} — {d.designation}
                  </p>
                  <SplitHeadline
                    text={d.headline}
                    motionLevel={motionLevel}
                    className="font-display font-extrabold text-4xl sm:text-6xl lg:text-7xl xl:text-[5.2rem] leading-[0.95] tracking-tight uppercase mb-6"
                  />
                  <p className={`text-base md:text-lg max-w-2xl leading-relaxed mb-8 ${textMuted}`}>{d.intro}</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <MagneticButton motionLevel={motionLevel} onClick={() => navigate(d.primaryCtaLink || '/contact')} style={{ backgroundColor: accent, color: '#09090B' }} className="inline-flex items-center gap-2 px-7 py-4 rounded-full font-bold text-sm uppercase tracking-wider">
                      {d.primaryCtaText} <ArrowUpRight className="w-4 h-4" />
                    </MagneticButton>
                    <MagneticButton motionLevel={motionLevel} onClick={() => navigate(d.secondaryCtaLink || '/portfolio')} className={`inline-flex items-center gap-2 px-7 py-4 rounded-full font-bold text-sm uppercase tracking-wider border ${borderCol}`}>
                      {d.secondaryCtaText} <ArrowRight className="w-4 h-4" />
                    </MagneticButton>
                  </div>
                </div>
                {sec.layout !== 'centered' && (
                  <div className="lg:col-span-5 relative">
                    <div className={`relative ${radius} overflow-hidden border ${borderCol} aspect-[4/5] group`} data-cursor="PLAY">
                      <img src={d.heroImage} alt={d.name} className="w-full h-full object-cover group-hover:scale-105 transition duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                        <div>
                          <div className="text-[11px] font-mono uppercase tracking-widest opacity-80">Showreel 2026</div>
                          <div className="font-display font-bold text-xl">Watch Studio Reel</div>
                        </div>
                        <button onClick={() => setActiveVideo(publishedVideos[0])} style={{ backgroundColor: accent, color: '#09090B' }} className="w-12 h-12 rounded-full flex items-center justify-center hover:scale-110 transition">
                          <Play className="w-5 h-5 fill-current ml-0.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <div className="mt-12 pt-6 border-t border-white/10 flex items-center justify-between text-xs font-mono uppercase tracking-widest opacity-60">
                <span>{uiText.heroScrollLabel}</span>
                <span>{uiText.heroDisciplinesLabel}</span>
              </div>
            </div>
          </section>
        );

      // 04. CREATIVE INTRODUCTION
      case 'creative_intro':
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <Reveal motionLevel={motionLevel} className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl lg:text-6xl uppercase tracking-tight leading-[1.02] mt-4 mb-6 max-w-5xl">{d.heading}</h2>
              <p className={`text-base md:text-xl max-w-3xl leading-relaxed mb-8 ${textMuted}`}>{d.description}</p>
              {d.ctaText && (
                <button onClick={() => navigate(d.ctaLink || '/about')} className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest underline underline-offset-4">
                  {d.ctaText} <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
            </Reveal>
          </section>
        );

      // 05. BRAND STRIP MARQUEE
      case 'brand_strip': {
        const items = d.items || [];
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol} overflow-hidden`}>
            <div className="max-w-7xl mx-auto px-4 mb-5 text-center">
              <span className={`text-[11px] font-mono uppercase tracking-[0.25em] ${textMuted}`}>{d.label}</span>
            </div>
            <div className="relative overflow-hidden">
              <div className="animate-marquee flex items-center gap-12 md:gap-20">
                {[...items, ...items].map((brand, i) => (
                  <div key={i} className="flex items-center gap-12 md:gap-20">
                    <span className="font-display font-extrabold text-xl md:text-3xl tracking-tight opacity-45 hover:opacity-100 transition whitespace-nowrap">{brand}</span>
                    <Sparkles className="w-4 h-4 opacity-30" style={{ color: accent }} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      // 06. FEATURED GRAPHIC DESIGN PROJECTS
      case 'featured_graphic': {
        const featured = publishedPortfolio.filter((p) => p.featured).slice(0, 4);
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                </div>
                <button onClick={() => navigate('/portfolio')} className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest underline underline-offset-4">
                  {uiText.viewAllPortfolio} <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                {featured.map((proj, idx) => (
                  <Reveal key={proj.id} delay={idx * 80} motionLevel={motionLevel} className={idx === 0 || idx === 3 ? 'md:col-span-7' : 'md:col-span-5'}>
                    <div onClick={() => navigate(`/portfolio/${proj.slug}`)} data-cursor="VIEW" className={`group cursor-pointer ${radius} overflow-hidden border ${borderCol} relative aspect-[16/11]`}>
                      <img src={proj.coverImage} alt={proj.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-700" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                      <span className="absolute top-4 left-4 px-3 py-1 rounded-full text-[11px] font-mono uppercase bg-black/60 text-white backdrop-blur-md border border-white/15">{proj.category}</span>
                      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between text-white">
                        <div>
                          <h3 className="font-display font-bold text-xl md:text-2xl">{proj.title}</h3>
                          <p className="text-xs md:text-sm text-zinc-300 mt-0.5">{proj.subtitle}</p>
                        </div>
                        <span className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center group-hover:bg-white group-hover:text-black transition">
                          <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        );
      }

      // 07. GRAPHIC DESIGN CATEGORIES EXPLORER (10 DISCIPLINES / 98+ CATEGORIES)
      case 'categories_explorer': {
        const activeGroup = disciplineGroups[activeDisciplineTab] || disciplineGroups[0];
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="mb-10">
                <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                <p className={`max-w-2xl mt-3 text-sm md:text-base ${textMuted}`}>{d.description}</p>
              </Reveal>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-4 flex flex-col gap-1.5">
                  {disciplineGroups.map((grp, idx) => (
                    <button
                      key={grp.id}
                      onClick={() => setActiveDisciplineTab(idx)}
                      className={`text-left px-4 py-3 rounded-xl border transition flex items-center justify-between text-xs font-display font-bold uppercase ${borderCol} ${
                        activeDisciplineTab === idx ? (isDark ? 'bg-white/10 border-white/40' : 'bg-black/10 border-black/40') : 'opacity-65 hover:opacity-100'
                      }`}
                    >
                      <span>{String(idx + 1).padStart(2, '0')} · {grp.name}</span>
                      <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                  ))}
                </div>
                {activeGroup && (
                  <div className={`lg:col-span-8 p-6 md:p-8 ${radius} border ${borderCol} ${isDark ? 'bg-[#09090B]' : 'bg-white'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                      <div>
                        <h3 className="font-display font-extrabold text-2xl md:text-3xl uppercase">{activeGroup.name}</h3>
                        <p className={`text-sm mt-1 ${textMuted}`}>{activeGroup.intro}</p>
                      </div>
                      <button
                        onClick={() => navigate(`/portfolio/category/${activeGroup.slug}`)}
                        style={{ backgroundColor: accent, color: '#09090B' }}
                        className="px-5 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5"
                      >
                        Open Discipline <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-6">
                      {(activeGroup.categories || []).map((cat) => {
                        const cSlug = slugify(cat);
                        const count = getProjectsForCategorySlug(cSlug).items.length;
                        return (
                          <button
                            key={cat}
                            onClick={() => navigate(`/portfolio/category/${cSlug}`)}
                            className={`p-3 rounded-xl border ${borderCol} text-left hover:border-current transition flex items-center justify-between gap-2`}
                          >
                            <span className="text-xs font-medium truncate">{cat}</span>
                            <span className="font-mono text-[10px] opacity-50">{count}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      }

      // 08–12. DEDICATED DISCIPLINE SHOWCASE SECTIONS
      case 'discipline_showcase': {
        const items = publishedPortfolio.filter((p) => p.discipline === d.disciplineFilter).slice(0, 3);
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                  <p className={`max-w-xl mt-2 text-sm ${textMuted}`}>{d.description}</p>
                </div>
                <button onClick={() => navigate(d.ctaLink || '/portfolio')} className="inline-flex items-center gap-2 font-mono text-xs uppercase underline underline-offset-4">
                  View Dedicated Gallery <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
              {items.length === 0 ? (
                <div className={`p-10 ${radius} border ${borderCol} text-center ${textMuted} text-sm`}>
                  {uiText.emptyCategoryBody}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {items.map((proj) => (
                    <div key={proj.id} onClick={() => navigate(`/portfolio/${proj.slug}`)} data-cursor="VIEW" className={`group cursor-pointer ${radius} overflow-hidden border ${borderCol}`}>
                      <div className="aspect-[4/3] overflow-hidden">
                        <img src={proj.coverImage} alt={proj.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                      </div>
                      <div className="p-5 flex items-center justify-between gap-3">
                        <div>
                          <div className={`text-[11px] font-mono uppercase ${textMuted}`}>{proj.category}</div>
                          <h3 className="font-display font-bold text-lg mt-0.5">{proj.title}</h3>
                        </div>
                        <ArrowUpRight className="w-4 h-4 opacity-60 group-hover:opacity-100" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      }

      // 13. PHOTO EDITING SHOWCASE (INTERACTIVE BEFORE/AFTER SLIDER)
      case 'photo_editing_showcase':
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center`}>
              <Reveal motionLevel={motionLevel} className="lg:col-span-5">
                <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2 mb-4">{d.heading}</h2>
                <p className={`text-sm md:text-base leading-relaxed mb-8 ${textMuted}`}>{d.description}</p>
                <button onClick={() => navigate(d.ctaLink || '/portfolio/category/photo-editing-manipulation')} style={{ backgroundColor: accent, color: '#09090B' }} className="px-6 py-3.5 rounded-full font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2">
                  Explore Photo Editing <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
              <div className="lg:col-span-7">
                <BeforeAfterSlider beforeImage={d.beforeImage} afterImage={d.afterImage} accent={accent} />
              </div>
            </div>
          </section>
        );

      // 14. VIDEO EDITING SHOWCASE
      case 'video_showcase':
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                </div>
                <button onClick={() => navigate(d.ctaLink || '/video')} className="inline-flex items-center gap-2 font-mono text-xs uppercase underline underline-offset-4">
                  {d.ctaText || uiText.viewAllVideos} <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {publishedVideos.slice(0, 4).map((vid) => (
                  <div key={vid.id} className={`group ${radius} overflow-hidden border ${borderCol}`}>
                    <div className="aspect-video relative overflow-hidden cursor-pointer" data-cursor="PLAY" onClick={() => setActiveVideo(vid)}>
                      <img src={vid.thumbnail} alt={vid.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                      <div className="absolute inset-0 bg-black/40 group-hover:bg-black/25 transition flex items-center justify-center">
                        <span style={{ backgroundColor: accent, color: '#09090B' }} className="w-14 h-14 rounded-full flex items-center justify-center shadow-xl">
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/80 text-white font-mono text-xs">{vid.duration}</span>
                    </div>
                    <div className="p-5 flex items-center justify-between gap-4">
                      <div>
                        <span className={`text-[11px] font-mono uppercase ${textMuted}`}>{vid.category}</span>
                        <h3 className="font-display font-bold text-lg mt-0.5">{vid.title}</h3>
                      </div>
                      <button onClick={() => navigate(`/video/${vid.slug}`)} className="text-xs font-mono uppercase underline">Details</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      // 15 & 16. MOTION GRAPHICS & 3D DESIGN SHOWCASES
      case 'motion_showcase':
      case 'threed_showcase': {
        const is3D = sec.type === 'threed_showcase';
        const items = publishedPortfolio.filter((p) => (is3D ? p.threeDCategory : p.motionCategory) || p.isMotion3D);
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                </div>
                <button onClick={() => navigate(d.ctaLink || (is3D ? '/3d-design' : '/motion-graphics'))} className="inline-flex items-center gap-2 font-mono text-xs uppercase underline underline-offset-4">
                  {d.ctaText} <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {items.slice(0, 2).map((item) => (
                  <div key={item.id} onClick={() => navigate(`/portfolio/${item.slug}`)} data-cursor="VIEW" className={`group cursor-pointer ${radius} overflow-hidden border ${borderCol} relative aspect-[16/10]`}>
                    <img src={item.coverImage} alt={item.title} className="w-full h-full object-cover group-hover:scale-110 transition duration-700" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute bottom-6 left-6 right-6 text-white">
                      <span className="font-mono text-xs uppercase tracking-widest opacity-80">{is3D ? (item.threeDCategory || '3D Design') : (item.motionCategory || 'Motion Graphics')}</span>
                      <h3 className="font-display font-bold text-2xl mt-1">{item.title}</h3>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      // 17. CREATIVE PROCESS (7 STEPS)
      case 'process': {
        const steps = d.steps || DEFAULT_HOMEPAGE_SECTIONS[16].data.steps;
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="mb-12">
                <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
              </Reveal>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {steps.map((st, idx) => (
                  <div key={st.num} onMouseEnter={() => setActiveProcessStep(idx)} className={`p-6 ${radius} border transition ${borderCol} ${activeProcessStep === idx ? (isDark ? 'bg-white/5 border-white/30' : 'bg-black/5 border-black/30') : ''}`}>
                    <div className="font-display font-extrabold text-4xl mb-5" style={{ color: activeProcessStep === idx ? accent : undefined }}>{st.num}</div>
                    <h3 className="font-display font-bold text-lg uppercase mb-2">{st.title}</h3>
                    <p className={`text-sm leading-relaxed ${textMuted}`}>{st.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      // 18. SERVICES OVERVIEW (GROUPED: GRAPHIC, VIDEO, MOTION & 3D)
      case 'services_overview': {
        const groups = ['Graphic Design', 'Video Services', 'Motion & 3D'];
        const list = publishedServices.filter((s) => s.group === activeServiceGroup);
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                </div>
                <button onClick={() => navigate('/services')} className="inline-flex items-center gap-2 font-mono text-xs uppercase underline underline-offset-4">
                  {uiText.viewAllServices} <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
              <div className="flex flex-wrap gap-2 mb-8">
                {groups.map((g) => (
                  <button key={g} onClick={() => setActiveServiceGroup(g)} className={`px-5 py-2.5 rounded-full text-xs font-mono uppercase border ${borderCol}`} style={activeServiceGroup === g ? { backgroundColor: accent, color: '#09090B', borderColor: accent } : {}}>
                    {g}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {list.map((srv) => (
                  <div key={srv.id} onClick={() => navigate(`/services/${srv.slug}`)} className={`group cursor-pointer p-6 ${radius} border ${borderCol} hover:border-current transition flex flex-col justify-between gap-4`}>
                    <div>
                      <span className="font-mono text-xs opacity-50">{srv.number}</span>
                      <h3 className="font-display font-bold text-xl uppercase mt-2 mb-2">{srv.title}</h3>
                      <p className={`text-sm ${textMuted}`}>{srv.shortDesc}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono uppercase font-bold">{uiText.learnMore} <ArrowUpRight className="w-3.5 h-3.5" /></span>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      // 19. ABOUT ARAFAT HUSSAIN
      case 'about_section':
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center`}>
              <div className="lg:col-span-5">
                <div className={`${radius} overflow-hidden border ${borderCol} aspect-[4/5]`}>
                  <img src={aboutData.portrait} alt="Arafat Hussain" className="w-full h-full object-cover" />
                </div>
              </div>
              <Reveal motionLevel={motionLevel} className="lg:col-span-7">
                <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2 mb-6">{d.heading}</h2>
                <p className="text-lg md:text-xl font-medium leading-relaxed mb-5">{aboutData.subheadline}</p>
                <p className={`text-base leading-relaxed mb-6 ${textMuted}`}>{aboutData.biography}</p>
                <button onClick={() => navigate(d.ctaLink || '/about')} style={{ backgroundColor: accent, color: '#09090B' }} className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full font-bold text-xs uppercase tracking-wider">
                  {d.ctaText} <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
            </div>
          </section>
        );

      // 20. SKILLS & SOFTWARE
      case 'skills_software':
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="mb-10">
                <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
              </Reveal>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {(aboutData.tools || []).map((tool, i) => (
                  <div key={i} className={`p-5 ${radius} border ${borderCol} flex flex-col justify-between gap-4`}>
                    <span style={{ backgroundColor: accent, color: '#09090B' }} className="w-10 h-10 rounded-lg font-mono font-bold text-sm flex items-center justify-center">{tool.tag}</span>
                    <div>
                      <div className="font-display font-bold text-sm">{tool.name}</div>
                      <div className={`text-xs mt-1 ${textMuted}`}>{tool.role}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      // 21. EXPERIENCE TIMELINE
      case 'timeline':
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="mb-10">
                <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
              </Reveal>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {(aboutData.timeline || []).map((t, i) => (
                  <div key={i} className={`p-6 ${radius} border ${borderCol}`}>
                    <span className="font-mono text-xs uppercase" style={{ color: isDark ? accent : undefined }}>{t.year}</span>
                    <h3 className="font-display font-bold text-xl mt-1">{t.role} — <span className="opacity-70">{t.org}</span></h3>
                    <p className={`text-sm mt-2 ${textMuted}`}>{t.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );

      // 22. STATISTICS & ACHIEVEMENTS
      case 'stats': {
        const statItems = (d.items || []).filter((s) => s.visible !== false);
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 lg:grid-cols-4 gap-6`}>
              {statItems.map((st) => (
                <div key={st.id} className={`p-6 md:p-8 ${radius} border ${borderCol}`}>
                  <div className="font-display font-extrabold text-4xl sm:text-6xl mb-2" style={{ color: isDark ? accent : undefined }}>
                    <AnimatedCounter value={st.value} suffix={st.suffix} />
                  </div>
                  <div className={`font-mono text-xs uppercase tracking-wider ${textMuted}`}>{st.label}</div>
                </div>
              ))}
            </div>
          </section>
        );
      }

      // 23. FEATURED CASE STUDIES
      case 'case_studies': {
        const studies = publishedPortfolio.filter((p) => p.isCaseStudy).slice(0, 3);
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                  {d.description && <p className={`max-w-xl mt-2 text-sm ${textMuted}`}>{d.description}</p>}
                </div>
                <button onClick={() => navigate('/case-studies')} className="inline-flex items-center gap-2 font-mono text-xs uppercase underline underline-offset-4">
                  All Case Studies <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {studies.map((cs) => (
                  <div key={cs.id} onClick={() => navigate(`/case-studies/${cs.slug}`)} data-cursor="VIEW" className={`group cursor-pointer ${radius} overflow-hidden border ${borderCol} flex flex-col justify-between`}>
                    <div className="aspect-[16/10] overflow-hidden">
                      <img src={cs.coverImage} alt={cs.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <span className={`font-mono text-[11px] uppercase ${textMuted}`}>{cs.category} · {cs.year}</span>
                        <h3 className="font-display font-bold text-xl mt-1">{cs.title}</h3>
                        <p className={`text-sm mt-2 line-clamp-2 ${textMuted}`}>{cs.challenge || cs.description}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase font-bold">
                        {uiText.readCaseStudy} <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      // 24. CLIENT REVIEWS (FIVERR-STYLE WITH CAROUSEL + 20 INTERNATIONAL REVIEWS)
      case 'reviews': {
        const totalRev = publishedReviews.length;
        const avgScore = totalRev ? (publishedReviews.reduce((a, r) => a + (Number(r.rating) || 5), 0) / totalRev).toFixed(1) : '5.0';
        const featuredRev = publishedReviews[reviewSlideIdx % Math.max(totalRev, 1)];
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <Reveal motionLevel={motionLevel} className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mt-2">{d.heading}</h2>
                </div>
                <button onClick={() => navigate('/reviews')} style={{ backgroundColor: accent, color: '#09090B' }} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-xs uppercase tracking-wider">
                  View All {totalRev} Reviews <ArrowUpRight className="w-4 h-4" />
                </button>
              </Reveal>

              {/* Fiverr-Style Rating Summary Bar */}
              <div className={`p-5 md:p-6 ${radius} border ${borderCol} ${bgSurface} flex flex-wrap items-center justify-between gap-6 mb-8`}>
                <div className="flex items-center gap-4">
                  <div className="font-display font-extrabold text-4xl sm:text-5xl" style={{ color: isDark ? accent : undefined }}>{avgScore}</div>
                  <div>
                    <div className="flex gap-1 mb-1">
                      {[1, 2, 3, 4, 5].map((i) => <Star key={i} className="w-4 h-4 fill-current" style={{ color: isDark ? accent : '#09090B' }} />)}
                    </div>
                    <div className="font-mono text-xs uppercase opacity-70">{totalRev} Verified Global Reviews · 20 Countries</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-6 text-xs font-mono">
                  <div><span className="opacity-60 block">Communication</span><span className="font-bold">5.0 ★</span></div>
                  <div><span className="opacity-60 block">Service as Described</span><span className="font-bold">5.0 ★</span></div>
                  <div><span className="opacity-60 block">Recommend to a Friend</span><span className="font-bold">5.0 ★</span></div>
                </div>
              </div>

              {/* Interactive Featured Carousel */}
              {featuredRev && (
                <div className={`p-6 md:p-10 ${radius} border ${borderCol} mb-8 relative`}>
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{featuredRev.flag || '🌍'}</span>
                      <div>
                        <div className="font-display font-bold text-lg">{featuredRev.name} <span className={`text-xs font-normal ${textMuted}`}>— {featuredRev.role}</span></div>
                        <div className="font-mono text-[11px] opacity-65">{featuredRev.country} · {featuredRev.projectType} · {featuredRev.date}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-full border border-current text-[10px] font-mono uppercase">{featuredRev.platform}</span>
                      {featuredRev.verified && <span className="px-3 py-1 rounded-full text-[10px] font-mono uppercase font-bold" style={{ backgroundColor: accent, color: '#09090B' }}>Verified</span>}
                    </div>
                  </div>
                  <p className="text-lg md:text-2xl font-medium leading-relaxed mb-6">“{featuredRev.quote}”</p>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs opacity-60">Review {((reviewSlideIdx % totalRev) + 1)} / {totalRev}</span>
                    <div className="flex gap-2">
                      <button onClick={() => setReviewSlideIdx((i) => (i - 1 + totalRev) % totalRev)} className={`p-2.5 rounded-full border ${borderCol} hover:opacity-75`} aria-label="Previous Review"><ArrowLeft className="w-4 h-4" /></button>
                      <button onClick={() => setReviewSlideIdx((i) => (i + 1) % totalRev)} className={`p-2.5 rounded-full border ${borderCol} hover:opacity-75`} aria-label="Next Review"><ArrowRight className="w-4 h-4" /></button>
                    </div>
                  </div>
                </div>
              )}

              {/* 3-Card Preview Grid */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {publishedReviews.slice(0, 3).map((r) => (
                  <div key={r.id} className={`p-6 ${radius} border ${borderCol} flex flex-col justify-between gap-5`}>
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex gap-0.5">{Array.from({ length: Math.round(r.rating || 5) }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-current" style={{ color: isDark ? accent : '#09090B' }} />)}</div>
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded border border-current opacity-70">{r.platform}</span>
                      </div>
                      <p className="text-sm leading-relaxed">“{r.quote}”</p>
                    </div>
                    <div className="pt-4 border-t border-white/10 text-xs flex items-center justify-between gap-2">
                      <div>
                        <div className="font-bold">{r.flag} {r.name}</div>
                        <div className={textMuted}>{r.country} · {r.projectType}</div>
                      </div>
                      <span className="font-mono text-[10px] opacity-60 shrink-0">{r.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      // 25. FAQ
      case 'faq':
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12`}>
              <div className="lg:col-span-4">
                <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>
                <h2 className="font-display font-extrabold text-3xl sm:text-4xl uppercase tracking-tight mt-2 mb-4">{d.heading}</h2>
                <button onClick={() => navigate('/faq')} className="text-xs font-mono uppercase underline underline-offset-4">View All Questions</button>
              </div>
              <div className="lg:col-span-8 space-y-3">
                {publishedFaqs.slice(0, 6).map((f) => {
                  const open = openFaqId === f.id;
                  return (
                    <div key={f.id} className={`${radius} border ${borderCol} overflow-hidden`}>
                      <button onClick={() => setOpenFaqId(open ? null : f.id)} className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-display font-bold text-base">
                        <span>{f.question}</span>
                        <ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                      </button>
                      {open && <div className={`px-6 pb-5 text-sm leading-relaxed ${textMuted}`}>{f.answer}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );

      // 26. CONTACT CTA
      case 'contact_cta':
        return (
          <section key={sec.id} className={`${padClass} px-4 sm:px-6 lg:px-8`}>
            <div style={{ backgroundColor: accent, color: '#09090B' }} className={`${container} mx-auto rounded-[2rem] p-10 md:p-20 text-center flex flex-col items-center`}>
              <span className="font-mono text-xs uppercase tracking-widest px-3 py-1 rounded-full bg-black/10 mb-6">{d.badge}</span>
              <h2 className="font-display font-extrabold text-4xl sm:text-6xl md:text-7xl uppercase tracking-tight leading-[0.95] max-w-4xl mb-6">{d.heading}</h2>
              <p className="text-base md:text-lg max-w-xl opacity-80 mb-10">{d.description}</p>
              <MagneticButton motionLevel={motionLevel} onClick={() => navigate(d.ctaLink || '/contact')} className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#09090B] text-white font-bold text-sm uppercase tracking-wider">
                {d.ctaText} <ArrowUpRight className="w-4 h-4" />
              </MagneticButton>
            </div>
          </section>
        );

      // 27. NEWSLETTER SIGNUP
      case 'newsletter':
        if (d.enabled === false) return null;
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-t border-b ${borderCol}`}>
            <div className="max-w-2xl mx-auto px-4 text-center">
              <h3 className="font-display font-extrabold text-2xl sm:text-3xl uppercase mb-2">{uiText.newsletterHeading}</h3>
              <p className={`text-sm mb-6 ${textMuted}`}>{uiText.newsletterSub}</p>
              <form onSubmit={handleNewsletter} className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input type="email" required value={nlEmail} onChange={(e) => setNlEmail(e.target.value)} placeholder="you@studio.com" className={`flex-1 px-5 py-3.5 rounded-full border ${borderCol} bg-transparent text-sm`} />
                  <button type="submit" style={{ backgroundColor: accent, color: '#09090B' }} className="px-7 py-3.5 rounded-full font-bold text-xs uppercase tracking-wider">{uiText.newsletterBtn}</button>
                </div>
                <label className="inline-flex items-center gap-2 text-xs opacity-75 cursor-pointer">
                  <input type="checkbox" checked={nlConsent} onChange={(e) => setNlConsent(e.target.checked)} />
                  <span>{uiText.newsletterConsent}</span>
                </label>
              </form>
            </div>
          </section>
        );

      // 28. LARGE CREATIVE FOOTER
      case 'footer':
        return (
          <footer key={sec.id} className={`pt-16 pb-10 border-t ${borderCol} ${sectionBg}`}>
            <div className={`${container} mx-auto px-4 sm:px-6 lg:px-8`}>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
                <div className="lg:col-span-4">
                  <div className="flex items-center gap-2.5 mb-4">
                    <span style={{ backgroundColor: accent, color: '#09090B' }} className="w-9 h-9 rounded-lg flex items-center justify-center font-display font-extrabold text-sm">{globalSettings.brandMark}</span>
                    <span className="font-display font-bold text-lg uppercase">{globalSettings.brandName}</span>
                  </div>
                  <p className={`text-sm leading-relaxed mb-4 ${textMuted}`}>{globalSettings.tagline}</p>
                  <a href={`mailto:${globalSettings.email}`} className="font-mono text-xs underline underline-offset-4">{globalSettings.email}</a>
                </div>
                <div className="lg:col-span-2">
                  <h4 className="font-mono text-xs uppercase tracking-widest mb-4 opacity-60">{uiText.footerNavHeading}</h4>
                  <ul className="space-y-2 text-sm">
                    {[['Home', '/'], ['About', '/about'], ['Portfolio', '/portfolio'], ['Video', '/video'], ['Reviews', '/reviews'], ['FAQ', '/faq'], ['Contact', '/contact']].map(([l, p]) => (
                      <li key={p}><button onClick={() => navigate(p)} className="hover:underline">{l}</button></li>
                    ))}
                  </ul>
                </div>
                <div className="lg:col-span-3">
                  <h4 className="font-mono text-xs uppercase tracking-widest mb-4 opacity-60">{uiText.footerServicesHeading}</h4>
                  <ul className="space-y-2 text-sm">
                    {publishedServices.slice(0, 6).map((s) => (
                      <li key={s.id}><button onClick={() => navigate(`/services/${s.slug}`)} className="hover:underline">{s.title}</button></li>
                    ))}
                  </ul>
                </div>
                <div className="lg:col-span-3">
                  <h4 className="font-mono text-xs uppercase tracking-widest mb-4 opacity-60">{uiText.footerConnectHeading}</h4>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(globalSettings.socials || {}).map(([key, url]) => (
                      <a key={key} href={url} target="_blank" rel="noreferrer" className={`px-3 py-1.5 rounded-full text-xs font-mono uppercase border ${borderCol} hover:opacity-75`}>{key}</a>
                    ))}
                  </div>
                </div>
              </div>
              <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono opacity-65">
                <div>{globalSettings.copyright}</div>
                <div className="flex items-center gap-6">
                  <button onClick={() => navigate('/privacy-policy')} className="hover:underline">Privacy Policy</button>
                  <button onClick={() => navigate('/terms')} className="hover:underline">Terms</button>
                  <button onClick={() => navigate('/admin')} className="hover:underline">Admin CMS</button>
                  {d.showBackToTop !== false && (
                    <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="inline-flex items-center gap-1 hover:underline">
                      {uiText.backToTop} <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </footer>
        );

      // CUSTOM RICH EDITORIAL BLOCK
      case 'rich_editorial':
      default:
        return (
          <section key={sec.id} className={`${padClass} ${sectionBg} border-b ${borderCol}`}>
            <div className={`max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col ${alignClass}`}>
              {d.eyebrow && <span className="font-mono text-xs uppercase tracking-widest mb-3" style={{ color: isDark ? accent : undefined }}>{d.eyebrow}</span>}
              {d.heading && <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight mb-6">{d.heading}</h2>}
              {d.image && <img src={d.image} alt={d.heading} className={`w-full ${radius} mb-6 object-cover max-h-[460px]`} />}
              {d.body && <p className={`text-base md:text-lg leading-relaxed whitespace-pre-line ${textMuted}`}>{d.body}</p>}
              {d.ctaText && (
                <button onClick={() => navigate(d.ctaLink || '/contact')} style={{ backgroundColor: accent, color: '#09090B' }} className="mt-8 px-6 py-3 rounded-full font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2">
                  {d.ctaText} <ArrowUpRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>
        );
    }
  };

  // ============================================================================
  // 7. DEDICATED PAGES (STRICT CATEGORY ISOLATION, VIDEO, REVIEWS, CONTACT)
  // ============================================================================
  const PageChrome = ({ children }) => {
    const navSec = homepageSections.find((s) => s.type === 'navigation') || DEFAULT_HOMEPAGE_SECTIONS[1];
    const footSec = homepageSections.find((s) => s.type === 'footer') || DEFAULT_HOMEPAGE_SECTIONS[27];
    return (
      <>
        {renderSection(navSec)}
        <main className="min-h-[70vh]">{children}</main>
        {renderSection(footSec)}
      </>
    );
  };

  // --- DEDICATED CATEGORY PAGE (/portfolio/category/:slug) ---
  const renderCategoryPage = (catSlug) => {
    const { meta, items } = getProjectsForCategorySlug(catSlug);
    if (!meta) return renderNotFoundPage();
    const siblings = meta.group.categories || [];
    return (
      <PageChrome>
        <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button onClick={() => navigate('/portfolio/graphic-design')} className="inline-flex items-center gap-2 font-mono text-xs uppercase mb-6 opacity-70 hover:opacity-100">
            <ArrowLeft className="w-4 h-4" /> All Graphic Design Disciplines
          </button>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end mb-12">
            <div className="lg:col-span-8">
              <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>
                {meta.group.name} · {items.length} {items.length === 1 ? 'Project' : 'Projects'}
              </span>
              <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2">{meta.name}</h1>
              <p className={`mt-4 text-base md:text-lg max-w-2xl ${textMuted}`}>{meta.group.intro}</p>
            </div>
            <div className="lg:col-span-4 flex lg:justify-end">
              <button onClick={() => navigate('/contact')} style={{ backgroundColor: accent, color: '#09090B' }} className="px-6 py-3.5 rounded-full font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2">
                Commission {meta.name} <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Strictly Isolated Project Gallery */}
          {items.length === 0 ? (
            <div className={`p-14 ${radius} border ${borderCol} ${bgSurface} text-center mb-16`}>
              <Sparkles className="w-10 h-10 mx-auto mb-4 opacity-40" />
              <h2 className="font-display font-bold text-2xl uppercase mb-2">{uiText.emptyCategoryHeading}</h2>
              <p className={`max-w-lg mx-auto text-sm mb-6 ${textMuted}`}>{uiText.emptyCategoryBody}</p>
              <div className="flex flex-wrap justify-center gap-3">
                <button onClick={() => navigate('/contact')} style={{ backgroundColor: accent, color: '#09090B' }} className="px-6 py-3 rounded-full font-bold text-xs uppercase">Start a {meta.name} Project</button>
                <button onClick={() => navigate('/portfolio')} className={`px-6 py-3 rounded-full border ${borderCol} text-xs font-mono uppercase`}>Browse All Projects</button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-16">
              {items.map((proj) => (
                <div key={proj.id} onClick={() => navigate(`/portfolio/${proj.slug}`)} data-cursor="VIEW" className={`group cursor-pointer ${radius} overflow-hidden border ${borderCol}`}>
                  <div className="aspect-[4/3] overflow-hidden relative">
                    <img src={proj.coverImage} alt={proj.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                  </div>
                  <div className="p-6">
                    <div className={`text-[11px] font-mono uppercase ${textMuted}`}>{proj.category} · {proj.year}</div>
                    <h2 className="font-display font-bold text-xl mt-1">{proj.title}</h2>
                    <p className={`text-sm mt-1.5 ${textMuted}`}>{proj.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Related Sibling Categories */}
          <div className={`p-8 ${radius} border ${borderCol} ${bgSurface}`}>
            <h3 className="font-mono text-xs uppercase tracking-widest mb-4 opacity-70">Related Categories in {meta.group.name}</h3>
            <div className="flex flex-wrap gap-2">
              {siblings.map((sib) => {
                const sSlug = slugify(sib);
                return (
                  <button
                    key={sib}
                    onClick={() => navigate(`/portfolio/category/${sSlug}`)}
                    className={`px-4 py-2 rounded-full text-xs font-mono uppercase border transition ${borderCol}`}
                    style={sSlug === catSlug ? { backgroundColor: accent, color: '#09090B', borderColor: accent } : {}}
                  >
                    {sib}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </PageChrome>
    );
  };

  // --- GRAPHIC DESIGN HUB (/portfolio/graphic-design) ---
  const renderGraphicDesignHub = () => (
    <PageChrome>
      <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>10 DISCIPLINES · 98+ CATEGORIES</span>
        <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2 mb-12">Graphic Design Directory</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {disciplineGroups.map((grp, idx) => (
            <div key={grp.id} className={`p-6 md:p-8 ${radius} border ${borderCol} ${bgSurface} flex flex-col justify-between gap-6`}>
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-mono text-xs opacity-60">DISCIPLINE {String(idx + 1).padStart(2, '0')}</span>
                  <button onClick={() => navigate(`/portfolio/category/${grp.slug}`)} className="text-xs font-mono uppercase underline">View All</button>
                </div>
                <h2 className="font-display font-extrabold text-2xl uppercase mb-2">{grp.name}</h2>
                <p className={`text-sm mb-5 ${textMuted}`}>{grp.intro}</p>
                <div className="flex flex-wrap gap-2">
                  {(grp.categories || []).map((cat) => (
                    <button key={cat} onClick={() => navigate(`/portfolio/category/${slugify(cat)}`)} className={`px-3 py-1.5 rounded-full text-[11px] font-mono border ${borderCol} hover:border-current transition`}>
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </PageChrome>
  );

  // --- PORTFOLIO ALL / MOTION / 3D / LAB / CASE STUDIES ---
  const [portSearch, setPortSearch] = useState('');
  const [motionFilter, setMotionFilter] = useState('All');
  const [threeDFilter, setThreeDFilter] = useState('All');

  const renderPortfolioPage = (mode = 'all') => {
    let list = publishedPortfolio;
    let heading = 'All Portfolio Projects';
    let eyebrow = 'STUDIO ARCHIVE';
    if (mode === 'motion') {
      list = publishedPortfolio.filter((p) => p.isMotion3D || p.motionCategory);
      if (motionFilter !== 'All') list = list.filter((p) => p.motionCategory === motionFilter);
      heading = 'Motion Graphics';
      eyebrow = '12 MOTION DISCIPLINES';
    } else if (mode === '3d') {
      list = publishedPortfolio.filter((p) => p.isMotion3D || p.threeDCategory);
      if (threeDFilter !== 'All') list = list.filter((p) => p.threeDCategory === threeDFilter);
      heading = '3D Design Showcase';
      eyebrow = '8 3D DISCIPLINES';
    } else if (mode === 'case') {
      list = publishedPortfolio.filter((p) => p.isCaseStudy);
      heading = 'Case Studies';
      eyebrow = 'STRATEGIC DEEP DIVES';
    } else if (mode === 'lab') {
      list = publishedPortfolio.filter((p) => p.isCreativeLab);
      heading = 'Creative Lab';
      eyebrow = 'EXPERIMENTAL ARCHIVE';
    }

    const filtered = list.filter((p) => !portSearch || `${p.title} ${p.category} ${p.discipline}`.toLowerCase().includes(portSearch.toLowerCase()));

    return (
      <PageChrome>
        <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>{eyebrow}</span>
              <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2">{heading}</h1>
            </div>
            {mode === 'all' && (
              <button onClick={() => navigate('/portfolio/graphic-design')} style={{ backgroundColor: accent, color: '#09090B' }} className="px-6 py-3 rounded-full font-bold text-xs uppercase tracking-wider">
                Browse 98+ Graphic Categories
              </button>
            )}
          </div>

          {mode === 'all' && (
            <div className="mb-8 max-w-md relative">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 opacity-50" />
              <input value={portSearch} onChange={(e) => setPortSearch(e.target.value)} placeholder="Search projects..." className={`w-full pl-11 pr-4 py-3 rounded-full border ${borderCol} bg-transparent text-sm`} />
            </div>
          )}

          {mode === 'motion' && (
            <div className="flex flex-wrap gap-2 mb-8">
              {['All', ...MOTION_CATEGORIES].map((c) => (
                <button key={c} onClick={() => setMotionFilter(c)} className={`px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase border ${borderCol}`} style={motionFilter === c ? { backgroundColor: accent, color: '#09090B', borderColor: accent } : {}}>{c}</button>
              ))}
            </div>
          )}

          {mode === '3d' && (
            <div className="flex flex-wrap gap-2 mb-8">
              {['All', ...THREED_CATEGORIES].map((c) => (
                <button key={c} onClick={() => setThreeDFilter(c)} className={`px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase border ${borderCol}`} style={threeDFilter === c ? { backgroundColor: accent, color: '#09090B', borderColor: accent } : {}}>{c}</button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((proj) => (
              <div key={proj.id} onClick={() => navigate(mode === 'case' ? `/case-studies/${proj.slug}` : `/portfolio/${proj.slug}`)} data-cursor="VIEW" className={`group cursor-pointer ${radius} overflow-hidden border ${borderCol}`}>
                <div className="aspect-[4/3] overflow-hidden">
                  <img src={proj.coverImage} alt={proj.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                </div>
                <div className="p-6">
                  <div className={`text-[11px] font-mono uppercase ${textMuted}`}>{proj.category} · {proj.year}</div>
                  <h2 className="font-display font-bold text-xl mt-1">{proj.title}</h2>
                  <p className={`text-sm mt-1.5 ${textMuted}`}>{proj.subtitle}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </PageChrome>
    );
  };

  // --- PROJECT DETAIL PAGE ---
  const renderPortfolioDetailPage = (slug, isCase = false) => {
    const proj = publishedPortfolio.find((p) => p.slug === slug);
    if (!proj) return renderNotFoundPage();
    return (
      <PageChrome>
        <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <button onClick={() => navigate(isCase ? '/case-studies' : '/portfolio')} className="inline-flex items-center gap-2 font-mono text-xs uppercase mb-8 opacity-70 hover:opacity-100">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
          <div className="flex flex-wrap gap-2 mb-4">
            <button onClick={() => navigate(`/portfolio/category/${slugify(proj.category)}`)} className={`px-3 py-1 rounded-full text-xs font-mono uppercase border ${borderCol}`}>{proj.category}</button>
            <span className="font-mono text-xs opacity-60 self-center">{proj.year} · {proj.client}</span>
          </div>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mb-4">{proj.title}</h1>
          <p className={`text-lg max-w-3xl mb-10 ${textMuted}`}>{proj.description}</p>
          <div className="relative group cursor-zoom-in mb-12" onClick={() => setLightbox({ image: proj.coverImage, title: proj.title })}>
            <img src={proj.coverImage} alt={proj.title} className={`w-full ${radius} border ${borderCol} object-cover max-h-[620px]`} />
            <span className="absolute bottom-4 right-4 p-2.5 rounded-full bg-black/70 text-white"><Maximize2 className="w-4 h-4" /></span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
            <div className={`p-6 ${radius} border ${borderCol} ${bgSurface}`}><h3 className="font-mono text-xs uppercase mb-2" style={{ color: isDark ? accent : undefined }}>01 / Background</h3><p className={`text-sm ${textMuted}`}>{proj.background}</p></div>
            <div className={`p-6 ${radius} border ${borderCol} ${bgSurface}`}><h3 className="font-mono text-xs uppercase mb-2" style={{ color: isDark ? accent : undefined }}>02 / Challenge</h3><p className={`text-sm ${textMuted}`}>{proj.challenge}</p></div>
            <div className={`p-6 ${radius} border ${borderCol} ${bgSurface}`}><h3 className="font-mono text-xs uppercase mb-2" style={{ color: isDark ? accent : undefined }}>03 / Solution</h3><p className={`text-sm ${textMuted}`}>{proj.solution}</p></div>
          </div>
          {(proj.gallery || []).length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {proj.gallery.map((img, i) => (
                <img key={i} src={img} alt={`${proj.title} ${i + 1}`} onClick={() => setLightbox({ image: img, title: proj.title })} className={`w-full ${radius} border ${borderCol} object-cover aspect-[16/11] cursor-zoom-in`} />
              ))}
            </div>
          )}
        </section>
      </PageChrome>
    );
  };

  // --- VIDEO PORTFOLIO & DETAIL ---
  const [vidFilter, setVidFilter] = useState('All');
  const renderVideoPage = () => {
    const filtered = vidFilter === 'All' ? publishedVideos : publishedVideos.filter((v) => v.category === vidFilter);
    return (
      <PageChrome>
        <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>16 VIDEO CATEGORIES</span>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2 mb-8">Video Editing Portfolio</h1>
          <div className="flex flex-wrap gap-2 mb-10">
            {['All', ...VIDEO_CATEGORIES].map((cat) => (
              <button key={cat} onClick={() => setVidFilter(cat)} className={`px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase border ${borderCol}`} style={vidFilter === cat ? { backgroundColor: accent, color: '#09090B', borderColor: accent } : {}}>{cat}</button>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((vid) => (
              <div key={vid.id} className={`group ${radius} overflow-hidden border ${borderCol}`}>
                <div className="aspect-video relative overflow-hidden cursor-pointer" data-cursor="PLAY" onClick={() => setActiveVideo(vid)}>
                  <img src={vid.thumbnail} alt={vid.title} className="w-full h-full object-cover group-hover:scale-105 transition duration-500" />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <span style={{ backgroundColor: accent, color: '#09090B' }} className="w-14 h-14 rounded-full flex items-center justify-center"><Play className="w-6 h-6 fill-current ml-0.5" /></span>
                  </div>
                  <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded bg-black/80 text-white font-mono text-xs">{vid.duration}</span>
                </div>
                <div className="p-6 flex items-center justify-between gap-4">
                  <div>
                    <span className={`text-xs font-mono uppercase ${textMuted}`}>{vid.category} · {vid.year}</span>
                    <h2 className="font-display font-bold text-xl mt-1">{vid.title}</h2>
                  </div>
                  <button onClick={() => navigate(`/video/${vid.slug}`)} className="text-xs font-mono uppercase underline">Details</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </PageChrome>
    );
  };

  const renderVideoDetailPage = (slug) => {
    const vid = publishedVideos.find((v) => v.slug === slug);
    if (!vid) return renderNotFoundPage();
    return (
      <PageChrome>
        <section className="py-16 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <button onClick={() => navigate('/video')} className="inline-flex items-center gap-2 font-mono text-xs uppercase mb-8 opacity-70 hover:opacity-100"><ArrowLeft className="w-4 h-4" /> Back to Video Portfolio</button>
          <span className="font-mono text-xs uppercase" style={{ color: isDark ? accent : undefined }}>{vid.category} · {vid.duration}</span>
          <h1 className="font-display font-extrabold text-3xl sm:text-5xl uppercase mt-2 mb-6">{vid.title}</h1>
          <div className={`aspect-video ${radius} overflow-hidden border ${borderCol} bg-black mb-8`}>
            <iframe src={vid.videoUrl} title={vid.title} className="w-full h-full" allowFullScreen />
          </div>
          <p className={`text-base md:text-lg leading-relaxed mb-4 ${textMuted}`}>{vid.description}</p>
          {vid.tools && <div className="font-mono text-xs uppercase opacity-70">Tools Used: {vid.tools}</div>}
        </section>
      </PageChrome>
    );
  };

  // --- SERVICES & DETAIL ---
  const renderServicesPage = () => (
    <PageChrome>
      <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>20 SPECIALIZED SERVICES</span>
        <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2 mb-12">Studio Services</h1>
        {['Graphic Design', 'Video Services', 'Motion & 3D'].map((group) => (
          <div key={group} className="mb-14">
            <h2 className="font-display font-bold text-2xl uppercase mb-6 pb-3 border-b border-white/10">{group}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {publishedServices.filter((s) => s.group === group).map((srv) => (
                <div key={srv.id} onClick={() => navigate(`/services/${srv.slug}`)} className={`group cursor-pointer p-6 ${radius} border ${borderCol} hover:border-current transition flex flex-col justify-between gap-4`}>
                  <div>
                    <span className="font-mono text-xs opacity-50">{srv.number}</span>
                    <h3 className="font-display font-bold text-xl uppercase mt-2 mb-2">{srv.title}</h3>
                    <p className={`text-sm ${textMuted}`}>{srv.shortDesc}</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase font-bold">{uiText.learnMore} <ArrowUpRight className="w-4 h-4" /></span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </PageChrome>
  );

  const renderServiceDetailPage = (slug) => {
    const srv = publishedServices.find((s) => s.slug === slug);
    if (!srv) return renderNotFoundPage();
    return (
      <PageChrome>
        <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <button onClick={() => navigate('/services')} className="inline-flex items-center gap-2 font-mono text-xs uppercase mb-8 opacity-70 hover:opacity-100"><ArrowLeft className="w-4 h-4" /> Back to Services</button>
          <span className="font-mono text-xs uppercase" style={{ color: isDark ? accent : undefined }}>{srv.group} · SERVICE {srv.number}</span>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2 mb-6">{srv.title}</h1>
          <p className={`text-lg max-w-3xl mb-10 ${textMuted}`}>{srv.description}</p>
          <img src={srv.coverImage} alt={srv.title} className={`w-full aspect-[21/9] object-cover ${radius} border ${borderCol} mb-12`} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
            <div className={`p-8 ${radius} border ${borderCol} ${bgSurface}`}>
              <h2 className="font-display font-bold text-2xl uppercase mb-4">Deliverables</h2>
              <ul className="space-y-2.5">{(srv.deliverables || []).map((item, i) => <li key={i} className="flex items-center gap-2.5 text-sm"><Check className="w-4 h-4" style={{ color: isDark ? accent : '#09090B' }} /> {item}</li>)}</ul>
            </div>
            <div className={`p-8 ${radius} border ${borderCol} ${bgSurface}`}>
              <h2 className="font-display font-bold text-2xl uppercase mb-4">Benefits</h2>
              <ul className="space-y-2.5">{(srv.benefits || []).map((item, i) => <li key={i} className="flex items-center gap-2.5 text-sm"><Sparkles className="w-4 h-4" style={{ color: isDark ? accent : '#09090B' }} /> {item}</li>)}</ul>
            </div>
          </div>
          <div style={{ backgroundColor: accent, color: '#09090B' }} className={`p-10 ${radius} flex flex-col md:flex-row items-center justify-between gap-6`}>
            <div><h3 className="font-display font-extrabold text-3xl uppercase">Start Your {srv.title} Project</h3><p className="text-sm opacity-80 mt-1">Response guaranteed within 24 hours.</p></div>
            <button onClick={() => { setContactForm((prev) => ({ ...prev, service: srv.title })); navigate('/contact'); }} className="px-7 py-3.5 rounded-full bg-black text-white font-bold text-xs uppercase tracking-wider">Inquire Now</button>
          </div>
        </section>
      </PageChrome>
    );
  };

  // --- FIVERR-STYLE REVIEWS PAGE (/reviews) ---
  const renderReviewsPage = () => {
    const avg = publishedReviews.length
      ? (publishedReviews.reduce((acc, r) => acc + (Number(r.rating) || 5), 0) / publishedReviews.length).toFixed(1)
      : '5.0';
    const platforms = ['All', 'Fiverr', 'Upwork', 'Direct Client', 'Behance'];
    const serviceTypes = ['All', ...Array.from(new Set(publishedReviews.map((r) => r.projectType).filter(Boolean)))];
    const filteredReviews = publishedReviews.filter((r) => {
      const matchPlat = revPlatformFilter === 'All' || r.platform === revPlatformFilter;
      const matchSrv = revServiceFilter === 'All' || r.projectType === revServiceFilter;
      const matchSearch = !revSearch || `${r.name} ${r.role} ${r.country} ${r.projectType} ${r.quote}`.toLowerCase().includes(revSearch.toLowerCase());
      return matchPlat && matchSrv && matchSearch;
    });

    return (
      <PageChrome>
        <section className="py-16 md:py-24 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>VERIFIED GLOBAL FEEDBACK · 20 COUNTRIES</span>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2 mb-10">Client Reviews</h1>

          {/* Fiverr-Style Rating Summary Card */}
          <div className={`p-8 ${radius} border ${borderCol} ${bgSurface} grid grid-cols-1 lg:grid-cols-12 gap-8 items-center mb-10`}>
            <div className="lg:col-span-3 text-center lg:border-r border-white/10 lg:pr-6">
              <div className="font-display font-extrabold text-6xl" style={{ color: isDark ? accent : undefined }}>{avg}</div>
              <div className="flex justify-center gap-1 my-2">
                {[1, 2, 3, 4, 5].map((s) => <Star key={s} className="w-4 h-4 fill-current" style={{ color: isDark ? accent : '#09090B' }} />)}
              </div>
              <div className="text-xs font-mono uppercase opacity-70">{publishedReviews.length} Verified Reviews</div>
            </div>
            <div className="lg:col-span-5 space-y-2">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = publishedReviews.filter((r) => Math.round(r.rating || 5) === stars).length;
                const pct = publishedReviews.length ? (count / publishedReviews.length) * 100 : 0;
                return (
                  <div key={stars} className="flex items-center gap-3 text-xs font-mono">
                    <span className="w-12">{stars} Stars</span>
                    <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: accent }} /></div>
                    <span className="w-8 text-right opacity-60">{count}</span>
                  </div>
                );
              })}
            </div>
            <div className="lg:col-span-4 space-y-3 lg:border-l border-white/10 lg:pl-6 text-xs font-mono">
              <div className="flex justify-between"><span>Seller Communication</span><span className="font-bold">5.0 ★</span></div>
              <div className="flex justify-between"><span>Service as Described</span><span className="font-bold">5.0 ★</span></div>
              <div className="flex justify-between"><span>Recommend to a Friend</span><span className="font-bold">5.0 ★</span></div>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-col md:flex-row gap-3 mb-8">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 opacity-50" />
              <input value={revSearch} onChange={(e) => setRevSearch(e.target.value)} placeholder="Search by client, country, or service..." className={`w-full pl-11 pr-4 py-2.5 rounded-full border ${borderCol} bg-transparent text-sm`} />
            </div>
            <select value={revServiceFilter} onChange={(e) => setRevServiceFilter(e.target.value)} className={`px-4 py-2.5 rounded-full border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-xs font-mono`}>
              {serviceTypes.map((st) => <option key={st} value={st}>{st === 'All' ? 'All Services' : st}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap gap-2 mb-8">
            {platforms.map((p) => (
              <button key={p} onClick={() => setRevPlatformFilter(p)} className={`px-4 py-1.5 rounded-full text-xs font-mono uppercase border ${borderCol}`} style={revPlatformFilter === p ? { backgroundColor: accent, color: '#09090B', borderColor: accent } : {}}>
                {p}
              </button>
            ))}
          </div>

          {/* Review Cards List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredReviews.map((r) => (
              <div key={r.id} className={`p-6 ${radius} border ${borderCol} ${bgSurface} flex flex-col justify-between gap-4`}>
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-lg">{r.flag || r.name?.[0] || '🌍'}</div>
                      <div>
                        <div className="font-bold text-sm">{r.name}</div>
                        <div className={`text-xs ${textMuted}`}>{r.role ? `${r.role} · ` : ''}{r.country}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full border border-current text-[10px] font-mono uppercase">{r.platform}</span>
                      {r.verified && <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase font-bold" style={{ backgroundColor: accent, color: '#09090B' }}>Verified</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex gap-0.5">{Array.from({ length: Math.round(r.rating || 5) }).map((_, i) => <Star key={i} className="w-3.5 h-3.5 fill-current" style={{ color: isDark ? accent : '#09090B' }} />)}</div>
                    <span className="font-mono text-[11px] font-bold">{Number(r.rating || 5).toFixed(1)}</span>
                    <span className="opacity-40">·</span>
                    <span className="font-mono text-[11px] opacity-65">{r.date}</span>
                  </div>
                  <p className="text-sm leading-relaxed">“{r.quote}”</p>
                </div>
                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] font-mono opacity-75">
                  <span>{r.projectType}</span>
                  {r.reviewUrl && <a href={r.reviewUrl} target="_blank" rel="noreferrer" className="underline">Original</a>}
                </div>
              </div>
            ))}
          </div>
        </section>
      </PageChrome>
    );
  };

  // --- ABOUT & FAQ PAGES ---
  const renderAboutPage = () => (
    <PageChrome>
      <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>ABOUT / PERSONAL BRAND STORY</span>
        <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-3 mb-10 max-w-5xl">{aboutData.headline}</h1>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start mb-16">
          <div className="lg:col-span-5"><img src={aboutData.portrait} alt="Arafat Hussain" className={`w-full ${radius} border ${borderCol} aspect-[4/5] object-cover`} /></div>
          <div className="lg:col-span-7 space-y-6">
            <p className="text-xl font-medium leading-relaxed">{aboutData.subheadline}</p>
            <p className={`text-base leading-relaxed ${textMuted}`}>{aboutData.biography}</p>
            <div className={`p-6 ${radius} border ${borderCol} ${bgSurface}`}>
              <div className="font-mono text-xs uppercase opacity-60 mb-1">Mission</div>
              <p className="text-base">{aboutData.mission}</p>
            </div>
            <button onClick={() => navigate('/contact')} style={{ backgroundColor: accent, color: '#09090B' }} className="px-7 py-3.5 rounded-full font-bold text-xs uppercase tracking-wider inline-flex items-center gap-2">Commission a Project <ArrowUpRight className="w-4 h-4" /></button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(aboutData.values || []).map((v, i) => (
            <div key={i} className={`p-6 ${radius} border ${borderCol}`}>
              <div className="font-mono text-xs opacity-50 mb-2">0{i + 1}</div>
              <h3 className="font-display font-bold text-lg mb-2">{v.title}</h3>
              <p className={`text-sm ${textMuted}`}>{v.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </PageChrome>
  );

  const renderFaqPage = () => (
    <PageChrome>
      <section className="py-16 md:py-24 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>SUPPORT & PROCESS</span>
        <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight mt-2 mb-10">Frequently Asked Questions</h1>
        <div className="space-y-3">
          {publishedFaqs.map((f) => {
            const open = openFaqId === f.id;
            return (
              <div key={f.id} className={`${radius} border ${borderCol}`}>
                <button onClick={() => setOpenFaqId(open ? null : f.id)} className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 font-display font-bold">
                  <span>{f.question}</span>
                  <ChevronDown className={`w-5 h-5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && <div className={`px-6 pb-5 text-sm leading-relaxed ${textMuted}`}>{f.answer}</div>}
              </div>
            );
          })}
        </div>
      </section>
    </PageChrome>
  );

  // --- EXTENSIVE CONTACT PAGE ---
  const [contactForm, setContactForm] = useState({
    fullName: '', email: '', phone: '', company: '', service: 'Logo Design',
    category: '', budget: '$1,000 – $3,000', deadline: '', description: '',
    referenceUrl: '', attachmentRef: '', preferredContact: 'Email', websiteTrap: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedOk, setSubmittedOk] = useState(false);

  const handleInquirySubmit = async (e) => {
    e.preventDefault();
    if (contactForm.websiteTrap) return;
    if (!contactForm.fullName.trim() || !contactForm.email.trim() || !contactForm.description.trim()) {
      showToast('Please fill in required fields.', 'error');
      return;
    }
    setSubmitting(true);
    const payload = { ...contactForm, status: 'New', unread: true, notes: '', createdAt: Date.now() };
    delete payload.websiteTrap;
    try {
      if (db && user) await addDoc(collection(db, 'artifacts', appId, 'public', 'data', 'inquiries'), payload);
      else setInquiries((prev) => [{ id: `inq-${Date.now()}`, ...payload }, ...prev]);
      setSubmittedOk(true);
      showToast('Inquiry submitted to studio inbox!');
    } catch (err) {
      showToast('Submission failed. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const renderContactPage = () => (
    <PageChrome>
      <section className="py-16 md:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: isDark ? accent : undefined }}>PROJECT INQUIRY</span>
          <h1 className="font-display font-extrabold text-4xl sm:text-6xl uppercase tracking-tight">Let's Build Something Iconic.</h1>
          <div className={`p-6 ${radius} border ${borderCol} ${bgSurface} space-y-4 text-sm`}>
            <div className="flex items-start gap-3"><Mail className="w-4 h-4 mt-1 opacity-60" /><div><span className="font-mono text-[10px] uppercase opacity-60 block">Email</span>{globalSettings.email}</div></div>
            {globalSettings.showPublicPhone && globalSettings.phone && (
              <div className="flex items-start gap-3"><Phone className="w-4 h-4 mt-1 opacity-60" /><div><span className="font-mono text-[10px] uppercase opacity-60 block">Phone / WhatsApp</span>{globalSettings.phone}</div></div>
            )}
            <div className="flex items-start gap-3"><MapPin className="w-4 h-4 mt-1 opacity-60" /><div><span className="font-mono text-[10px] uppercase opacity-60 block">Location</span>{globalSettings.location}</div></div>
            <div className="flex items-start gap-3"><Clock className="w-4 h-4 mt-1 opacity-60" /><div><span className="font-mono text-[10px] uppercase opacity-60 block">Working Hours & Response</span>{globalSettings.workingHours} · {globalSettings.responseTime}</div></div>
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.entries(globalSettings.socials || {}).map(([k, url]) => (
              <a key={k} href={url} target="_blank" rel="noreferrer" className={`px-3.5 py-2 rounded-full border ${borderCol} text-xs font-mono uppercase hover:opacity-75`}>{k}</a>
            ))}
          </div>
        </div>

        <div className={`lg:col-span-7 p-6 sm:p-10 ${radius} border ${borderCol} ${bgSurface}`}>
          {submittedOk ? (
            <div className="py-16 text-center space-y-4">
              <CheckCircle2 className="w-14 h-14 mx-auto" style={{ color: isDark ? accent : '#09090B' }} />
              <h2 className="font-display font-bold text-3xl uppercase">{uiText.contactSuccessTitle}</h2>
              <p className={textMuted}>{uiText.contactSuccessBody}</p>
              <button onClick={() => setSubmittedOk(false)} className="underline text-xs font-mono uppercase">Send Another Inquiry</button>
            </div>
          ) : (
            <form onSubmit={handleInquirySubmit} className="space-y-4">
              <input type="text" value={contactForm.websiteTrap} onChange={(e) => setContactForm({ ...contactForm, websiteTrap: e.target.value })} className="hidden" tabIndex={-1} autoComplete="off" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block font-mono text-xs uppercase mb-1.5">Full Name *</label><input required value={contactForm.fullName} onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
                <div><label className="block font-mono text-xs uppercase mb-1.5">Email Address *</label><input required type="email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block font-mono text-xs uppercase mb-1.5">Phone / WhatsApp (Optional)</label><input value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
                <div><label className="block font-mono text-xs uppercase mb-1.5">Company / Brand</label><input value={contactForm.company} onChange={(e) => setContactForm({ ...contactForm, company: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-mono text-xs uppercase mb-1.5">Service Required</label>
                  <select value={contactForm.service} onChange={(e) => setContactForm({ ...contactForm, service: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-sm`}>
                    {CONTACT_SERVICE_OPTIONS.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-xs uppercase mb-1.5">Project Budget</label>
                  <select value={contactForm.budget} onChange={(e) => setContactForm({ ...contactForm, budget: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-sm`}>
                    <option>Under $500</option><option>$500 – $1,000</option><option>$1,000 – $3,000</option><option>$3,000 – $7,500</option><option>$7,500+</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block font-mono text-xs uppercase mb-1.5">Target Deadline</label><input type="date" value={contactForm.deadline} onChange={(e) => setContactForm({ ...contactForm, deadline: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
                <div>
                  <label className="block font-mono text-xs uppercase mb-1.5">Preferred Contact</label>
                  <select value={contactForm.preferredContact} onChange={(e) => setContactForm({ ...contactForm, preferredContact: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-sm`}>
                    <option>Email</option><option>WhatsApp</option><option>Zoom / Meet</option><option>LinkedIn</option>
                  </select>
                </div>
              </div>
              <div><label className="block font-mono text-xs uppercase mb-1.5">Reference URL / File Link</label><input value={contactForm.referenceUrl} onChange={(e) => setContactForm({ ...contactForm, referenceUrl: e.target.value })} placeholder="https://..." className={`w-full px-4 py-3 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
              <div><label className="block font-mono text-xs uppercase mb-1.5">Project Description *</label><textarea required rows={4} value={contactForm.description} onChange={(e) => setContactForm({ ...contactForm, description: e.target.value })} className={`w-full px-4 py-3 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
              <button type="submit" disabled={submitting} style={{ backgroundColor: accent, color: '#09090B' }} className="w-full py-4 rounded-full font-bold text-sm uppercase tracking-wider flex items-center justify-center gap-2">
                {submitting ? 'Sending...' : uiText.contactSubmitBtn} <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </section>
    </PageChrome>
  );

  const renderCustomPage = (slug) => {
    const page = customPages.find((p) => p.slug === slug && (p.published !== false || isAdmin));
    if (!page) return renderNotFoundPage();
    return <PageChrome>{(page.sections || []).map((sec) => renderSection(sec))}</PageChrome>;
  };

  const renderNotFoundPage = () => (
    <PageChrome>
      <section className="py-32 text-center px-4">
        <div className="font-display font-extrabold text-8xl sm:text-[10rem] leading-none" style={{ color: isDark ? accent : undefined }}>404</div>
        <h1 className="font-display font-bold text-2xl sm:text-4xl uppercase mt-4 mb-4">Page Not Found</h1>
        <button onClick={() => navigate('/')} style={{ backgroundColor: accent, color: '#09090B' }} className="px-7 py-3.5 rounded-full font-bold text-xs uppercase tracking-wider">Return Home</button>
      </section>
    </PageChrome>
  );

  // ============================================================================
  // 8. 14-MODULE EDITORIAL CMS & ADVANCED VISUAL PAGE BUILDER (/admin)
  // ============================================================================
  const [cmsTab, setCmsTab] = useState('builder');
  const [selectedSecId, setSelectedSecId] = useState(DEFAULT_HOMEPAGE_SECTIONS[2].id);
  const [builderPreview, setBuilderPreview] = useState(false);
  const [dragIdx, setDragIdx] = useState(null);
  const [showSampleReviewsPreview, setShowSampleReviewsPreview] = useState(true);
  const [uiTextSearch, setUiTextSearch] = useState('');

  // Quick CRUD states
  const [newCatName, setNewCatName] = useState('');
  const [targetGroupId, setTargetGroupId] = useState(DEFAULT_DISCIPLINE_GROUPS[0].id);
  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjCat, setNewProjCat] = useState('YouTube Thumbnail');
  const [newRevName, setNewRevName] = useState('');
  const [newRevRole, setNewRevRole] = useState('');
  const [newRevCountry, setNewRevCountry] = useState('');
  const [newRevService, setNewRevService] = useState('Brand Identity & Logo Design');
  const [newRevQuote, setNewRevQuote] = useState('');
  const [newRevPlatform, setNewRevPlatform] = useState('Fiverr');
  const [newMediaUrl, setNewMediaUrl] = useState('');
  const [newMediaName, setNewMediaName] = useState('');

  const publishHomepage = async (label = 'Manual Publish') => {
    const snapshot = { id: `ver-${Date.now()}`, label, createdAt: Date.now(), sections: homepageSections };
    await saveDoc('site_config', 'homepage_sections_v2', { items: homepageSections, updatedAt: Date.now() });
    await saveDoc('versions', snapshot.id, snapshot);
    setVersionHistory((prev) => [snapshot, ...prev]);
    showToast('Published & saved to Version History!');
  };

  const restoreVersion = async (ver) => {
    if (!Array.isArray(ver.sections)) return;
    setHomepageSections(ver.sections);
    await saveDoc('site_config', 'homepage_sections_v2', { items: ver.sections, updatedAt: Date.now() });
    showToast(`Restored version: ${ver.label}`);
  };

  const moveSection = (fromIdx, toIdx) => {
    if (toIdx < 0 || toIdx >= homepageSections.length) return;
    const copy = [...homepageSections];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setHomepageSections(copy);
  };

  const isMediaReferenced = (url) => {
    const blob = JSON.stringify({ homepageSections, portfolio, services, videos, aboutData });
    return blob.includes(url);
  };

  const renderAdminDashboard = () => {
    if (!isAdmin) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className={`max-w-md w-full p-8 ${radius} border ${borderCol} ${bgSurface} text-center space-y-5`}>
            <Shield className="w-12 h-12 mx-auto" style={{ color: accent }} />
            <h1 className="font-display font-bold text-2xl uppercase">Studio CMS Access</h1>
            <button onClick={claimAdmin} style={{ backgroundColor: accent, color: '#09090B' }} className="w-full py-3.5 rounded-full font-bold text-xs uppercase">Activate Admin Session</button>
            <button onClick={() => navigate('/')} className="text-xs font-mono uppercase underline">Back to Website</button>
          </div>
        </div>
      );
    }

    const selectedSec = homepageSections.find((s) => s.id === selectedSecId) || homepageSections[0];
    const unreadCount = inquiries.filter((i) => i.unread).length;

    const cmsNav = [
      { id: 'builder', label: 'Visual Page Builder', icon: Layout },
      { id: 'design', label: 'Global Design & SEO', icon: Settings },
      { id: 'uitext', label: 'Word-by-Word UI Text', icon: Type },
      { id: 'portfolio', label: 'Portfolio & 98+ Cats', icon: Layers },
      { id: 'videos', label: 'Video, Motion & 3D', icon: Video },
      { id: 'services', label: 'Services (20)', icon: Briefcase },
      { id: 'reviews', label: 'Client Reviews', icon: Star },
      { id: 'media', label: 'Media Library', icon: ImageIcon },
      { id: 'inbox', label: `Inbox (${unreadCount})`, icon: Inbox },
      { id: 'versions', label: 'Version History', icon: History }
    ];

    return (
      <div className="min-h-screen flex flex-col lg:flex-row">
        <aside className={`w-full lg:w-64 shrink-0 border-b lg:border-b-0 lg:border-r ${borderCol} ${bgSurface} p-4 flex flex-col justify-between`}>
          <div>
            <div className="flex items-center justify-between mb-6 px-2">
              <div className="flex items-center gap-2">
                <span style={{ backgroundColor: accent, color: '#09090B' }} className="w-8 h-8 rounded-lg flex items-center justify-center font-display font-extrabold text-xs">{globalSettings.brandMark}</span>
                <div>
                  <div className="font-display font-bold text-sm uppercase">Studio CMS 2.0</div>
                  <div className="text-[10px] font-mono opacity-60">{dbReady ? 'Cloud Synced' : 'Live Mode'}</div>
                </div>
              </div>
              <button onClick={() => navigate('/')} className="p-2 rounded-lg hover:bg-white/10" title="View Live Site"><ExternalLink className="w-4 h-4" /></button>
            </div>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-2 lg:pb-0">
              {cmsNav.map((item) => {
                const Icon = item.icon;
                const active = cmsTab === item.id;
                return (
                  <button key={item.id} onClick={() => setCmsTab(item.id)} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap ${active ? 'font-bold' : 'opacity-70 hover:opacity-100'}`} style={active ? { backgroundColor: accent, color: '#09090B' } : {}}>
                    <Icon className="w-4 h-4 shrink-0" /> {item.label}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="hidden lg:block pt-4 border-t border-white/10 space-y-2">
            <div className="text-[10px] font-mono opacity-50 break-all px-2">UID: {user?.uid || 'local-admin'}</div>
            <button onClick={() => navigate('/')} className={`w-full py-2.5 rounded-xl border ${borderCol} text-xs font-mono uppercase`}>Exit to Website</button>
          </div>
        </aside>

        <div className="flex-1 p-4 sm:p-8 overflow-y-auto max-h-screen">
          {/* 1. VISUAL PAGE BUILDER */}
          {cmsTab === 'builder' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-extrabold text-2xl sm:text-3xl uppercase">Visual Page Builder (28 Sections)</h1>
                  <p className={`text-xs ${textMuted}`}>Drag to reorder, edit properties, add from 17 templates, preview live, and publish with automatic version history.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => setBuilderPreview(!builderPreview)} className={`px-4 py-2 rounded-full border ${borderCol} text-xs font-mono uppercase inline-flex items-center gap-1.5`}><Monitor className="w-3.5 h-3.5" /> {builderPreview ? 'Hide Preview' : 'Split Preview'}</button>
                  <button onClick={() => publishHomepage(`Publish (${new Date().toLocaleTimeString()})`)} style={{ backgroundColor: accent, color: '#09090B' }} className="px-5 py-2 rounded-full font-bold text-xs uppercase inline-flex items-center gap-1.5"><Save className="w-3.5 h-3.5" /> Publish & Snapshot</button>
                </div>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className={`xl:col-span-4 p-4 rounded-2xl border ${borderCol} ${bgSurface} space-y-3`}>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs uppercase font-bold">Sections ({homepageSections.length})</span>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const tpl = SECTION_TEMPLATES.find((t) => t.label === e.target.value);
                        if (!tpl) return;
                        const newSec = { id: `sec-${Date.now()}`, type: tpl.type, label: tpl.label, visible: true, layout: 'grid', bg: 'default', align: 'left', spacing: 'normal', motion: 'fade-up', data: { ...tpl.data } };
                        setHomepageSections((prev) => [...prev, newSec]);
                        setSelectedSecId(newSec.id);
                        e.target.value = '';
                      }}
                      className={`text-xs px-2.5 py-1.5 rounded-lg border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'}`}
                    >
                      <option value="">+ Add Template (17)</option>
                      {SECTION_TEMPLATES.map((t) => <option key={t.label} value={t.label}>{t.label}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5 max-h-[62vh] overflow-y-auto pr-1">
                    {homepageSections.map((sec, idx) => (
                      <div
                        key={sec.id}
                        draggable
                        onDragStart={() => setDragIdx(idx)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => { if (dragIdx !== null && dragIdx !== idx) moveSection(dragIdx, idx); setDragIdx(null); }}
                        onClick={() => setSelectedSecId(sec.id)}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer text-xs ${borderCol} ${selectedSecId === sec.id ? (isDark ? 'bg-white/15 border-white/40' : 'bg-black/10 border-black/40') : ''}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <GripVertical className="w-3.5 h-3.5 opacity-40 shrink-0" />
                          <span className={`truncate font-medium ${!sec.visible ? 'line-through opacity-40' : ''}`}>{sec.label}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button onClick={(e) => { e.stopPropagation(); setHomepageSections((p) => p.map((s) => s.id === sec.id ? { ...s, visible: !s.visible } : s)); }} className="p-1">{sec.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 opacity-40" />}</button>
                          <button onClick={(e) => { e.stopPropagation(); const dup = { ...sec, id: `sec-${Date.now()}`, label: `${sec.label} (Copy)` }; setHomepageSections((p) => [...p.slice(0, idx + 1), dup, ...p.slice(idx + 1)]); }} className="p-1"><Copy className="w-3.5 h-3.5" /></button>
                          <button onClick={(e) => { e.stopPropagation(); askConfirm('Delete Section', `Remove "${sec.label}"?`, () => setHomepageSections((p) => p.filter((s) => s.id !== sec.id))); }} className="p-1 text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {selectedSec && (
                  <div className={`${builderPreview ? 'xl:col-span-4' : 'xl:col-span-8'} p-5 rounded-2xl border ${borderCol} ${bgSurface} space-y-4`}>
                    <h2 className="font-display font-bold text-lg uppercase border-b border-white/10 pb-2">{selectedSec.label}</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[['layout', ['asymmetric', 'grid', 'split', 'centered']], ['bg', ['default', 'surface', 'accent', 'dark']], ['align', ['left', 'center', 'right']], ['spacing', ['compact', 'normal', 'spacious']]].map(([field, opts]) => (
                        <div key={field}>
                          <label className="block font-mono text-[10px] uppercase mb-1 opacity-70">{field}</label>
                          <select value={selectedSec[field] || opts[0]} onChange={(e) => setHomepageSections((p) => p.map((s) => s.id === selectedSec.id ? { ...s, [field]: e.target.value } : s))} className={`w-full px-2 py-2 rounded-lg border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-xs`}>
                            {opts.map((o) => <option key={o} value={o}>{o}</option>)}
                          </select>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-3">
                      {Object.entries(selectedSec.data || {}).map(([key, val]) => {
                        if (typeof val !== 'string') return null;
                        return (
                          <div key={key}>
                            <label className="block font-mono text-[10px] uppercase mb-1 opacity-70">{key}</label>
                            <input value={val} onChange={(e) => setHomepageSections((p) => p.map((s) => s.id === selectedSec.id ? { ...s, data: { ...s.data, [key]: e.target.value } } : s))} className={`w-full px-3 py-2 rounded-lg border ${borderCol} bg-transparent text-xs`} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {builderPreview && selectedSec && (
                  <div className={`xl:col-span-4 rounded-2xl border ${borderCol} overflow-hidden`}>
                    <div className="px-4 py-2 border-b border-white/10 font-mono text-[10px] uppercase">Live Preview</div>
                    <div className="max-h-[65vh] overflow-y-auto scale-[0.82] origin-top">{renderSection(selectedSec, true)}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 2. GLOBAL DESIGN & SEO */}
          {cmsTab === 'design' && (
            <div className="max-w-3xl space-y-6">
              <h1 className="font-display font-extrabold text-3xl uppercase">Global Design & SEO Editor</h1>
              <div className={`p-6 rounded-2xl border ${borderCol} ${bgSurface} space-y-4`}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className="block font-mono text-xs uppercase mb-1">Brand Name</label><input value={globalSettings.brandName} onChange={(e) => setGlobalSettings({ ...globalSettings, brandName: e.target.value })} className={`w-full px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
                  <div><label className="block font-mono text-xs uppercase mb-1">Accent Color</label><div className="flex gap-2"><input type="color" value={globalSettings.accentColor} onChange={(e) => setGlobalSettings({ ...globalSettings, accentColor: e.target.value })} className="w-12 h-10 rounded" /><input value={globalSettings.accentColor} onChange={(e) => setGlobalSettings({ ...globalSettings, accentColor: e.target.value })} className={`flex-1 px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-sm font-mono`} /></div></div>
                  <div>
                    <label className="block font-mono text-xs uppercase mb-1">Motion Preference</label>
                    <select value={globalSettings.motionPreference} onChange={(e) => setGlobalSettings({ ...globalSettings, motionPreference: e.target.value })} className={`w-full px-3 py-2 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-sm`}>
                      <option value="standard">Standard (Full 60fps)</option><option value="subtle">Subtle</option><option value="reduced">Reduced Motion</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-xs uppercase mb-1">Border Radius</label>
                    <select value={globalSettings.borderRadius} onChange={(e) => setGlobalSettings({ ...globalSettings, borderRadius: e.target.value })} className={`w-full px-3 py-2 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-sm`}>
                      <option value="rounded-none">Sharp Editorial</option><option value="rounded-xl">Medium (xl)</option><option value="rounded-2xl">Studio (2xl)</option><option value="rounded-3xl">Soft (3xl)</option>
                    </select>
                  </div>
                </div>
                <div><label className="block font-mono text-xs uppercase mb-1">SEO Site Title</label><input value={globalSettings.siteTitle} onChange={(e) => setGlobalSettings({ ...globalSettings, siteTitle: e.target.value })} className={`w-full px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
                <div><label className="block font-mono text-xs uppercase mb-1">Copyright Text</label><input value={globalSettings.copyright} onChange={(e) => setGlobalSettings({ ...globalSettings, copyright: e.target.value })} className={`w-full px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-sm`} /></div>
                <button onClick={async () => { await saveDoc('site_config', 'global', globalSettings); showToast('Global design settings saved!'); }} style={{ backgroundColor: accent, color: '#09090B' }} className="px-6 py-3 rounded-full font-bold text-xs uppercase">Save Global Settings</button>
              </div>
            </div>
          )}

          {/* 3. WORD-BY-WORD UI TEXT EDITOR */}
          {cmsTab === 'uitext' && (
            <div className="max-w-3xl space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h1 className="font-display font-extrabold text-3xl uppercase">Word-by-Word UI Text Editor</h1>
                <button onClick={async () => { await saveDoc('site_config', 'ui_text', uiText); showToast('All UI labels saved!'); }} style={{ backgroundColor: accent, color: '#09090B' }} className="px-5 py-2.5 rounded-full font-bold text-xs uppercase">Save All Labels</button>
              </div>
              <input value={uiTextSearch} onChange={(e) => setUiTextSearch(e.target.value)} placeholder="Filter UI text keys..." className={`w-full px-4 py-2.5 rounded-xl border ${borderCol} bg-transparent text-sm`} />
              <div className={`p-6 rounded-2xl border ${borderCol} ${bgSurface} space-y-4`}>
                {Object.entries(uiText).filter(([k, v]) => !uiTextSearch || `${k} ${v}`.toLowerCase().includes(uiTextSearch.toLowerCase())).map(([key, val]) => (
                  <div key={key}>
                    <label className="block font-mono text-[11px] uppercase opacity-60 mb-1">{key}</label>
                    <input value={val} onChange={(e) => setUiText({ ...uiText, [key]: e.target.value })} className={`w-full px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-sm`} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. PORTFOLIO & 98+ CATEGORIES MANAGER */}
          {cmsTab === 'portfolio' && (
            <div className="space-y-8">
              <h1 className="font-display font-extrabold text-3xl uppercase">Portfolio & Dynamic Categories</h1>
              <div className={`p-5 rounded-2xl border ${borderCol} ${bgSurface} space-y-3`}>
                <h2 className="font-display font-bold text-sm uppercase">Add New Dynamic Category (No Code Needed)</h2>
                <div className="flex flex-wrap gap-2">
                  <select value={targetGroupId} onChange={(e) => setTargetGroupId(e.target.value)} className={`px-3 py-2 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-xs`}>
                    {disciplineGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                  <input value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="New category name..." className={`flex-1 min-w-[200px] px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                  <button
                    onClick={async () => {
                      if (!newCatName.trim()) return;
                      const next = disciplineGroups.map((g) => g.id === targetGroupId ? { ...g, categories: [...(g.categories || []), newCatName.trim()] } : g);
                      setDisciplineGroups(next);
                      await saveDoc('site_config', 'disciplines', { items: next });
                      setNewCatName('');
                      showToast('Category added & live URL created!');
                    }}
                    style={{ backgroundColor: accent, color: '#09090B' }}
                    className="px-4 py-2 rounded-xl font-bold text-xs uppercase inline-flex items-center gap-1"
                  >
                    <FolderPlus className="w-3.5 h-3.5" /> Add Category
                  </button>
                </div>
              </div>

              <div className={`p-5 rounded-2xl border ${borderCol} ${bgSurface} space-y-3`}>
                <h2 className="font-display font-bold text-sm uppercase">Publish New Project</h2>
                <div className="flex flex-wrap gap-2">
                  <input value={newProjTitle} onChange={(e) => setNewProjTitle(e.target.value)} placeholder="Project title..." className={`flex-1 min-w-[200px] px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                  <select value={newProjCat} onChange={(e) => setNewProjCat(e.target.value)} className={`px-3 py-2 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-xs`}>
                    {allGraphicCategories.filter((c) => !c.isGroup).map((c) => <option key={c.slug} value={c.name}>{c.name}</option>)}
                  </select>
                  <button
                    onClick={async () => {
                      if (!newProjTitle.trim()) return;
                      const match = allGraphicCategories.find((c) => c.name === newProjCat);
                      const id = `prj-${Date.now()}`;
                      const item = {
                        id, slug: slugify(newProjTitle), title: newProjTitle.trim().toUpperCase(), subtitle: `${newProjCat} Project`,
                        discipline: match?.group?.name || 'Logo & Brand Identity', category: newProjCat, year: '2026', client: 'Commission',
                        featured: true, published: true, coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1000&q=80',
                        description: 'Original creative work by Arafat Hussain.'
                      };
                      setPortfolio((p) => [item, ...p]);
                      await saveDoc('portfolio', id, item);
                      setNewProjTitle('');
                      showToast(`Published to ${newProjCat}!`);
                    }}
                    style={{ backgroundColor: accent, color: '#09090B' }}
                    className="px-5 py-2 rounded-xl font-bold text-xs uppercase"
                  >
                    + Publish Project
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {portfolio.map((p) => (
                  <div key={p.id} className={`p-4 rounded-2xl border ${borderCol} ${bgSurface} flex items-center justify-between gap-3`}>
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm truncate">{p.title}</div>
                      <div className="font-mono text-[10px] opacity-60 truncate">{p.discipline} · {p.category}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => navigate(`/portfolio/${p.slug}`)}
                        className="p-1.5 rounded hover:bg-white/10"
                        title="View Project"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => askConfirm('Delete Project', `Remove "${p.title}" from portfolio?`, async () => {
                          setPortfolio((prev) => prev.filter((x) => x.id !== p.id));
                          await removeDoc('portfolio', p.id);
                        })}
                        className="p-1.5 text-red-400 rounded hover:bg-red-500/10"
                        title="Delete Project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. CLIENT REVIEWS MANAGER (FULL CRUD FOR ALL 20+ REVIEWS) */}
          {cmsTab === 'reviews' && (
            <div className="space-y-6">
              <h1 className="font-display font-extrabold text-3xl uppercase">Client Reviews Manager ({reviews.length})</h1>
              <div className={`p-5 rounded-2xl border ${borderCol} ${bgSurface} space-y-3 max-w-3xl`}>
                <h2 className="font-display font-bold text-sm uppercase">Add New Client Review</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input value={newRevName} onChange={(e) => setNewRevName(e.target.value)} placeholder="Client name..." className={`px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                  <input value={newRevRole} onChange={(e) => setNewRevRole(e.target.value)} placeholder="Role / Company..." className={`px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                  <input value={newRevCountry} onChange={(e) => setNewRevCountry(e.target.value)} placeholder="Country..." className={`px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                  <input value={newRevService} onChange={(e) => setNewRevService(e.target.value)} placeholder="Service..." className={`px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                  <select value={newRevPlatform} onChange={(e) => setNewRevPlatform(e.target.value)} className={`px-3 py-2 rounded-xl border ${borderCol} ${isDark ? 'bg-zinc-900' : 'bg-white'} text-xs`}>
                    <option>Fiverr</option><option>Upwork</option><option>Direct Client</option><option>Behance</option>
                  </select>
                </div>
                <textarea rows={2} value={newRevQuote} onChange={(e) => setNewRevQuote(e.target.value)} placeholder="Client review text..." className={`w-full px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                <button
                  onClick={async () => {
                    if (!newRevName.trim() || !newRevQuote.trim()) return;
                    const id = `rev-${Date.now()}`;
                    const item = { id, name: newRevName.trim(), role: newRevRole.trim(), country: newRevCountry.trim() || 'Global', flag: '🌍', projectType: newRevService.trim() || 'Creative Commission', quote: newRevQuote.trim(), platform: newRevPlatform, rating: 5.0, verified: true, published: true, date: 'Dec 2026', createdAt: Date.now() };
                    setReviews((p) => [item, ...p]);
                    await saveDoc('reviews', id, item);
                    setNewRevName(''); setNewRevRole(''); setNewRevCountry(''); setNewRevQuote('');
                    showToast('Client review published!');
                  }}
                  style={{ backgroundColor: accent, color: '#09090B' }}
                  className="px-5 py-2 rounded-xl font-bold text-xs uppercase"
                >
                  + Publish Review
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((r) => (
                  <div key={r.id} className={`p-4 rounded-2xl border ${borderCol} ${bgSurface} flex flex-col justify-between gap-3`}>
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-display font-bold text-sm">{r.flag} {r.name} <span className="font-normal opacity-60">({r.country})</span></span>
                        <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded border border-current">{r.platform} · {Number(r.rating || 5).toFixed(1)}★</span>
                      </div>
                      <div className="font-mono text-[10px] opacity-60 mb-2">{r.projectType} · {r.date}</div>
                      <p className={`text-xs ${textMuted}`}>“{r.quote}”</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-white/10">
                      <button
                        onClick={async () => {
                          const updated = { ...r, published: r.published === false };
                          setReviews((p) => p.map((x) => x.id === r.id ? updated : x));
                          await saveDoc('reviews', r.id, updated);
                        }}
                        className="text-[11px] font-mono uppercase underline"
                      >
                        {r.published !== false ? 'Hide' : 'Publish'}
                      </button>
                      <button onClick={() => askConfirm('Delete Review', `Remove review from ${r.name}?`, async () => { setReviews((p) => p.filter((x) => x.id !== r.id)); await removeDoc('reviews', r.id); })} className="p-1.5 text-red-400"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. MEDIA LIBRARY WITH REFERENCE CHECKS */}
          {cmsTab === 'media' && (
            <div className="space-y-6">
              <h1 className="font-display font-extrabold text-3xl uppercase">Media Library</h1>
              <div className="flex flex-wrap gap-2 max-w-2xl">
                <input value={newMediaName} onChange={(e) => setNewMediaName(e.target.value)} placeholder="Asset name..." className={`px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                <input value={newMediaUrl} onChange={(e) => setNewMediaUrl(e.target.value)} placeholder="Image URL..." className={`flex-1 min-w-[200px] px-3 py-2 rounded-xl border ${borderCol} bg-transparent text-xs`} />
                <button
                  onClick={async () => {
                    if (!newMediaUrl.trim()) return;
                    const id = `med-${Date.now()}`;
                    const item = { id, name: newMediaName.trim() || 'Untitled Asset', url: newMediaUrl.trim(), type: 'image', createdAt: Date.now() };
                    setMediaLibrary((p) => [item, ...p]);
                    await saveDoc('media', id, item);
                    setNewMediaName('');
                    setNewMediaUrl('');
                    showToast('Asset added to Media Library!');
                  }}
                  style={{ backgroundColor: accent, color: '#09090B' }}
                  className="px-4 py-2 rounded-xl font-bold text-xs uppercase"
                >
                  + Add URL
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {mediaLibrary.map((m) => {
                  const inUse = isMediaReferenced(m.url);
                  return (
                    <div key={m.id} className={`rounded-2xl border ${borderCol} ${bgSurface} overflow-hidden`}>
                      <img src={m.url} alt={m.name} className="w-full aspect-video object-cover" />
                      <div className="p-4 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-xs truncate">{m.name}</div>
                          <div className="font-mono text-[10px] opacity-60">{inUse ? 'In Use on Site' : 'Unused'}</div>
                        </div>
                        <div className="flex gap-1">
                          <button onClick={() => { navigator.clipboard?.writeText(m.url); showToast('URL copied!'); }} className="p-1.5 rounded hover:bg-white/10"><Copy className="w-3.5 h-3.5" /></button>
                          <button
                            onClick={() => askConfirm(
                              inUse ? 'Warning: Asset In Use' : 'Delete Media',
                              inUse ? `"${m.name}" is currently referenced on your website. Delete anyway?` : `Delete "${m.name}"?`,
                              async () => { setMediaLibrary((p) => p.filter((x) => x.id !== m.id)); await removeDoc('media', m.id); }
                            )}
                            className="p-1.5 rounded text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 7. INQUIRY INBOX */}
          {cmsTab === 'inbox' && (
            <div className="space-y-6">
              <h1 className="font-display font-extrabold text-3xl uppercase">Project Inquiry Inbox ({inquiries.length})</h1>
              {inquiries.length === 0 ? (
                <div className={`p-12 rounded-2xl border ${borderCol} text-center ${textMuted}`}>No inquiries yet. Submissions from /contact appear here in real time.</div>
              ) : (
                <div className="space-y-4">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className={`p-5 rounded-2xl border ${borderCol} ${bgSurface} space-y-2`}>
                      <div className="flex flex-wrap justify-between gap-2">
                        <div className="font-bold">{inq.fullName} <span className="font-mono text-xs opacity-60">({inq.email})</span></div>
                        <div className="font-mono text-xs">{inq.service} · {inq.budget}</div>
                      </div>
                      <p className={`text-sm ${textMuted}`}>{inq.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 8. VERSION HISTORY & 1-CLICK ROLLBACK */}
          {cmsTab === 'versions' && (
            <div className="space-y-6">
              <h1 className="font-display font-extrabold text-3xl uppercase">Version History & Rollback</h1>
              {versionHistory.length === 0 ? (
                <div className={`p-10 rounded-2xl border ${borderCol} text-center ${textMuted}`}>Click "Publish & Snapshot" in the Visual Page Builder to create restore points.</div>
              ) : (
                <div className="space-y-3">
                  {versionHistory.map((v) => (
                    <div key={v.id} className={`p-4 rounded-2xl border ${borderCol} ${bgSurface} flex items-center justify-between gap-4`}>
                      <div>
                        <div className="font-bold text-sm">{v.label}</div>
                        <div className="font-mono text-xs opacity-60">{new Date(v.createdAt).toLocaleString()} · {(v.sections || []).length} sections</div>
                      </div>
                      <button onClick={() => restoreVersion(v)} style={{ backgroundColor: accent, color: '#09090B' }} className="px-4 py-2 rounded-xl font-bold text-xs uppercase inline-flex items-center gap-1.5">
                        <RotateCcw className="w-3.5 h-3.5" /> Rollback
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIDEOS & SERVICES QUICK OVERVIEW */}
          {(cmsTab === 'videos' || cmsTab === 'services') && (
            <div className="space-y-4">
              <h1 className="font-display font-extrabold text-3xl uppercase">{cmsTab === 'videos' ? 'Video, Motion & 3D Manager' : 'Services Manager (20 Services)'}</h1>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(cmsTab === 'videos' ? videos : services).map((item) => (
                  <div key={item.id} className={`p-4 rounded-2xl border ${borderCol} ${bgSurface} flex items-center justify-between`}>
                    <div>
                      <div className="font-display font-bold">{item.title}</div>
                      <div className="font-mono text-xs opacity-60">{item.category || item.group}</div>
                    </div>
                    <span className="font-mono text-[10px] uppercase px-2.5 py-1 rounded border border-current">{item.published !== false ? 'Published' : 'Draft'}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ============================================================================
  // 9. ROUTE SWITCHER
  // ============================================================================
  const renderCurrentRoute = () => {
    if (route === '/') return <div>{homepageSections.map((sec) => renderSection(sec))}</div>;
    if (route === '/about') return renderAboutPage();
    if (route === '/services') return renderServicesPage();
    if (route.startsWith('/services/')) return renderServiceDetailPage(route.replace('/services/', ''));
    if (route === '/portfolio') return renderPortfolioPage('all');
    if (route === '/portfolio/graphic-design') return renderGraphicDesignHub();
    if (route.startsWith('/portfolio/category/')) return renderCategoryPage(route.replace('/portfolio/category/', ''));
    if (route.startsWith('/portfolio/')) return renderPortfolioDetailPage(route.replace('/portfolio/', ''), false);
    if (route === '/video') return renderVideoPage();
    if (route.startsWith('/video/')) return renderVideoDetailPage(route.replace('/video/', ''));
    if (route === '/motion-graphics') return renderPortfolioPage('motion');
    if (route === '/3d-design') return renderPortfolioPage('3d');
    if (route === '/case-studies') return renderPortfolioPage('case');
    if (route.startsWith('/case-studies/')) return renderPortfolioDetailPage(route.replace('/case-studies/', ''), true);
    if (route === '/creative-lab') return renderPortfolioPage('lab');
    if (route === '/reviews') return renderReviewsPage();
    if (route === '/faq') return renderFaqPage();
    if (route === '/contact') return renderContactPage();
    if (route === '/privacy-policy') return renderCustomPage('privacy-policy');
    if (route === '/terms') return renderCustomPage('terms');
    if (route.startsWith('/p/')) return renderCustomPage(route.replace('/p/', ''));
    if (route === '/admin') return renderAdminDashboard();
    return renderNotFoundPage();
  };

  return (
    <div className={`min-h-screen transition-colors duration-300 ${bgMain}`}>
      <CustomCursor accentColor={accent} motionLevel={motionLevel} />
      {renderCurrentRoute()}

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex justify-end" onClick={() => setMobileMenuOpen(false)}>
          <div className={`w-72 h-full p-6 overflow-y-auto ${isDark ? 'bg-[#09090B]' : 'bg-white'} border-l ${borderCol} flex flex-col justify-between`} onClick={(e) => e.stopPropagation()}>
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="font-display font-bold uppercase">{globalSettings.brandName}</span>
                <button onClick={() => setMobileMenuOpen(false)} className="p-2"><X className="w-5 h-5" /></button>
              </div>
              <nav className="flex flex-col gap-3 font-display font-bold text-base uppercase">
                {[
                  ['Home', '/'], ['Graphic Design (98+ Cats)', '/portfolio/graphic-design'], ['All Portfolio', '/portfolio'],
                  ['Video Portfolio', '/video'], ['Motion Graphics', '/motion-graphics'], ['3D Design', '/3d-design'],
                  ['Services (20)', '/services'], ['Client Reviews', '/reviews'], ['Case Studies', '/case-studies'],
                  ['About', '/about'], ['FAQ', '/faq'], ['Contact', '/contact'], ['CMS Admin', '/admin']
                ].map(([label, path]) => (
                  <button key={path} onClick={() => navigate(path)} className="text-left hover:opacity-70">{label}</button>
                ))}
              </nav>
            </div>
            <button onClick={() => navigate('/contact')} style={{ backgroundColor: accent, color: '#09090B' }} className="mt-6 w-full py-3.5 rounded-full font-bold text-xs uppercase">Start a Project</button>
          </div>
        </div>
      )}

      <VideoModal video={activeVideo} onClose={() => setActiveVideo(null)} />
      <LightboxModal image={lightbox?.image} title={lightbox?.title} onClose={() => setLightbox(null)} />

      {confirmState && (
        <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className={`max-w-sm w-full p-6 rounded-2xl border ${borderCol} ${isDark ? 'bg-zinc-950' : 'bg-white'} space-y-4`}>
            <h3 className="font-display font-bold text-lg">{confirmState.title}</h3>
            <p className={`text-sm ${textMuted}`}>{confirmState.message}</p>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setConfirmState(null)} className={`px-4 py-2 rounded-xl border ${borderCol} text-xs font-mono uppercase`}>Cancel</button>
              <button onClick={() => { confirmState.onConfirm?.(); setConfirmState(null); }} className="px-4 py-2 rounded-xl bg-red-500 text-white text-xs font-mono uppercase font-bold">Confirm</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] px-5 py-3 rounded-full bg-zinc-900 text-white border border-white/15 shadow-2xl text-xs font-mono flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: toast.type === 'error' ? '#ef4444' : accent }} />
          {toast.message}
        </div>
      )}

      {showBackToTop && route !== '/admin' && (
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="Back to Top" style={{ backgroundColor: accent, color: '#09090B' }} className="fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full shadow-xl flex items-center justify-center hover:scale-110 transition">
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}