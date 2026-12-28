import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import {
  ArrowRightIcon,
  BookIcon,
  ChatIcon,
  CheckCircleIcon,
  LayersIcon,
  LockIcon,
  SearchIcon,
  ServerIcon,
  ShieldIcon,
  TagIcon,
  XCircleIcon,
} from '../components/Icons.jsx';

const SAMPLE_LISTINGS = [
  {
    title: 'Engineering Mechanics Textbook',
    category: 'Textbooks',
    location: 'Block A Hostel',
    type: 'DONATE',
    price: 'Free',
    status: 'Available',
  },
  {
    title: 'LED Study Desk Lamp',
    category: 'Room Essentials',
    location: 'Block B Common Room',
    type: 'SELL',
    price: '₹350',
    status: 'Available',
  },
  {
    title: 'Drafting Stationery Set',
    category: 'Stationery',
    location: 'Block C Lobby',
    type: 'DONATE',
    price: 'Free',
    status: 'Reserved',
  },
  {
    title: 'Cotton Winter Hoodie (L)',
    category: 'Clothes',
    location: 'Block A Hostel',
    type: 'SELL',
    price: '₹280',
    status: 'Available',
  },
];

const WHATSAPP_PROBLEMS = [
  {
    title: 'Buried Listings',
    detail: 'Useful items disappear quickly under active hostel chat messages.',
  },
  {
    title: 'Conflicting Claims',
    detail: 'Multiple students try to claim the same textbook or lamp simultaneously.',
  },
  {
    title: 'Unclear Availability',
    detail: 'No live status to tell whether an item is available, reserved, or taken.',
  },
  {
    title: 'Coordination Overhead',
    detail: 'Back-and-forth messages make pickup and handover times hard to track.',
  },
  {
    title: 'No Centralization',
    detail: 'Listings are scattered across informal groups and personal contacts.',
  },
  {
    title: 'Unnecessary Spending',
    detail: 'Incoming students buy new essentials already leaving the hostel next door.',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'List or Discover',
    description:
      'Post usable items as free DONATE listings or fixed-price SELL listings with category, pickup spot, and photo.',
    icon: SearchIcon,
  },
  {
    step: '02',
    title: 'Reserve Safely',
    description:
      'PostgreSQL transactions with SELECT ... FOR UPDATE row locking prevent duplicate claims and auto-reject competing requests.',
    icon: LockIcon,
  },
  {
    step: '03',
    title: 'Coordinate Privately',
    description:
      'Once a request is accepted, a private participant chat opens automatically to schedule pickup cleanly.',
    icon: ChatIcon,
  },
  {
    step: '04',
    title: 'Confirm Handover',
    description:
      'The owner marks the item handed over and the requester confirms receipt to record the exchange as COMPLETED.',
    icon: CheckCircleIcon,
  },
];

const CORE_FEATURES = [
  {
    code: 'F1',
    title: 'Authentication & RBAC',
    description: 'Student registration, login/logout, bcrypt hashing, JWT tokens, and STUDENT / ADMIN roles.',
    icon: ShieldIcon,
  },
  {
    code: 'F2',
    title: 'Student Profile',
    description: 'View and update name and email while tracking your own listings, requests, and exchanges.',
    icon: BookIcon,
  },
  {
    code: 'F3',
    title: 'Marketplace & Discovery',
    description: 'Browse available essentials with keyword search, category filters, and DONATE / SELL toggles.',
    icon: SearchIcon,
  },
  {
    code: 'F4',
    title: 'Item Management',
    description: 'Create, edit, and delete listings with Multer image uploads and validated pickup locations.',
    icon: TagIcon,
  },
  {
    code: 'F5',
    title: 'Student Dashboard',
    description: 'Manage My Listings, Incoming Requests, My Requests, and My Exchanges in one place.',
    icon: LayersIcon,
  },
  {
    code: 'F6',
    title: 'Atomic Reservations',
    description: 'Duplicate pending requests are blocked and accepted exchanges lock rows safely in PostgreSQL.',
    icon: LockIcon,
  },
  {
    code: 'F7',
    title: 'Private Participant Chat',
    description: 'Scoped strictly to the owner and accepted requester once a reservation is confirmed.',
    icon: ChatIcon,
  },
  {
    code: 'F8',
    title: 'Two-Party Completion',
    description: 'Transparent handover workflow from acceptance to confirmed COMPLETED exchange status.',
    icon: CheckCircleIcon,
  },
  {
    code: 'F9',
    title: 'Admin Oversight',
    description: 'Role-protected dashboard for admins to view users, inspect listings, and remove invalid posts.',
    icon: ServerIcon,
  },
];

const CATEGORIES = [
  {
    name: 'Textbooks',
    description: 'Semester coursebooks, lab manuals, reference guides, and printed notes.',
  },
  {
    name: 'Stationery',
    description: 'Drafting tools, calculators, binders, notebooks, and desk organizers.',
  },
  {
    name: 'Clothes',
    description: 'Clean hoodies, jackets, lab coats, and everyday hostel wear.',
  },
  {
    name: 'Room Essentials',
    description: 'Desk lamps, kettles, extension boards, hangers, and storage bins.',
  },
];

const ARCHITECTURE_NODES = [
  {
    name: 'Nginx',
    port: ':80',
    role: 'Reverse Proxy',
    detail: 'Single entry point routing / to the React app and /api/ & /uploads/ to Node.js.',
    badge: 'Entry Point',
  },
  {
    name: 'React + Vite',
    port: ':3000',
    role: 'Frontend UI',
    detail: 'Accessible Tailwind CSS interface for auth, discovery, chat, and dashboards.',
    badge: 'Client Layer',
  },
  {
    name: 'Node.js + Express',
    port: ':5000',
    role: 'REST API',
    detail: 'JWT + bcrypt auth, Zod validation, Multer uploads, Helmet/CORS, and /api/health.',
    badge: 'Service Layer',
  },
  {
    name: 'PostgreSQL',
    port: ':5432',
    role: 'Relational DB',
    detail: 'Persistent postgres_data volume with SELECT ... FOR UPDATE row-level locking.',
    badge: 'Data Layer',
  },
];

const TEAM_MEMBERS = [
  {
    name: 'Harikrishna Reddy Sowreddy',
    role: 'Team Lead & Member',
    initials: 'HS',
  },
  {
    name: 'Bhanu Prasad C',
    role: 'Team Member',
    initials: 'BP',
  },
  {
    name: 'Vaishnavi Kalluri',
    role: 'Team Member',
    initials: 'VK',
  },
  {
    name: 'Anubhav Dixit',
    role: 'Project Mentor',
    initials: 'AD',
  },
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="bg-canvas text-ink">
      {/* Hero */}
      <section className="hero-grid relative overflow-hidden border-b border-slate-200/80">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-emerald-200/35 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-12 h-72 w-72 rounded-full bg-amber-100/45 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:gap-10 lg:px-8">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-forest-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-forest-800 shadow-sm">
              <span className="h-2 w-2 rounded-full bg-forest-500" aria-hidden="true" />
              The Apollo University &middot; Campus Hostel Reuse Platform
            </div>

            <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.08] tracking-tight text-forest-950 sm:text-5xl lg:text-6xl">
              Give hostel essentials a second semester.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              ReLoop replaces buried WhatsApp messages with a structured community marketplace where
              students donate items for free, sell at fixed prices, reserve safely without
              conflicts, and coordinate pickup in one place.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition-all hover:bg-forest-800"
                >
                  Open your dashboard
                  <ArrowRightIcon />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-6 py-3.5 text-sm font-semibold text-white shadow-soft transition-all hover:bg-forest-800"
                  >
                    Create student account
                    <ArrowRightIcon />
                  </Link>
                  <Link
                    to="/marketplace"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 transition-colors hover:border-forest-300 hover:bg-forest-50/60"
                  >
                    Browse marketplace
                  </Link>
                </>
              )}
            </div>

            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-slate-200/90 pt-6">
              <div>
                <dt className="text-xs font-medium text-slate-500">Listing Modes</dt>
                <dd className="mt-1 text-sm font-bold text-forest-950">DONATE &amp; SELL</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Reservation Safety</dt>
                <dd className="mt-1 text-sm font-bold text-forest-950">Row-Level Locking</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Release</dt>
                <dd className="mt-1 text-sm font-bold text-forest-950">Sprint 1 &middot; v2.0</dd>
              </div>
            </dl>
          </div>

          {/* Right visual preview card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-soft sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
                    Marketplace Preview
                  </p>
                  <h2 className="mt-0.5 text-base font-bold text-ink">Sample Hostel Listings</h2>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                  Illustrative
                </span>
              </div>

              <div className="mt-4 space-y-3">
                {SAMPLE_LISTINGS.map((item) => {
                  const isDonate = item.type === 'DONATE';
                  const isReserved = item.status === 'Reserved';
                  return (
                    <div
                      key={item.title}
                      className="rounded-xl border border-slate-200/80 bg-canvas/70 p-3.5 transition-colors hover:border-forest-200"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-semibold text-ink">{item.title}</h3>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {item.category} &middot; {item.location}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${
                            isDonate
                              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200'
                              : 'bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200'
                          }`}
                        >
                          {item.type}
                        </span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between text-xs">
                        <span className="font-semibold text-forest-950">{item.price}</span>
                        <span
                          className={`inline-flex items-center gap-1.5 font-medium ${
                            isReserved ? 'text-amber-700' : 'text-emerald-700'
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isReserved ? 'bg-amber-500' : 'bg-emerald-500'
                            }`}
                            aria-hidden="true"
                          />
                          {item.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <p className="mt-4 text-center text-[11px] text-slate-500">
                Sample data shown to illustrate DONATE / SELL discovery and live availability.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Problem -> Solution */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
            Why ReLoop Exists
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
            Hostel exchanges shouldn&apos;t get lost in group chats.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Every semester, moving-out students leave behind usable items while incoming students
            buy the same things new. Informal WhatsApp groups create six recurring bottlenecks that
            ReLoop solves directly.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <div className="rounded-2xl border border-rose-100 bg-white p-6 shadow-card lg:col-span-7">
            <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-rose-700">
              <XCircleIcon className="h-5 w-5" />
              Informal WhatsApp Groups
            </h3>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2">
              {WHATSAPP_PROBLEMS.map((problem) => (
                <li
                  key={problem.title}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 p-4"
                >
                  <p className="text-sm font-semibold text-ink">{problem.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{problem.detail}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-2xl bg-forest-950 p-6 text-white shadow-soft sm:p-8 lg:col-span-5">
            <div>
              <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-emerald-300">
                <CheckCircleIcon className="h-5 w-5" />
                The ReLoop Platform
              </h3>
              <p className="mt-4 font-display text-2xl font-medium leading-snug text-white">
                One searchable, conflict-free hub built for campus reuse.
              </p>
              <ul className="mt-6 space-y-3.5 text-sm text-emerald-50/90">
                <li className="flex items-start gap-2.5">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Structured free donations (DONATE) and fixed-price sales (SELL).</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Keyword search with category and listing-type filters.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Atomic PostgreSQL reservations with row-level locking.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Private participant chat and two-party completion tracking.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  <span>Containerized with Docker, health checks, CI, and rollback scripts.</span>
                </li>
              </ul>
            </div>

            <Link
              to="/register"
              className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-forest-950 transition-colors hover:bg-emerald-300"
            >
              Join the community
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="scroll-mt-20 border-y border-slate-200/80 bg-white py-16 md:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Exchange Workflow
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
              From listing to confirmed handover
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base text-slate-600">
              Four clear steps keep both owners and incoming students on the same page.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.step}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-canvas/80 p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest-800 ring-1 ring-inset ring-forest-200">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-xs font-bold tracking-widest text-slate-400">
                      {item.step}
                    </span>
                  </div>
                  <h3 className="mt-5 text-base font-bold text-ink">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Core Features (PRD F1-F9) */}
      <section id="features" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              PRD v2.0 Scope
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
              Designed end-to-end for campus reuse
            </h2>
          </div>
          <p className="max-w-sm text-sm text-slate-600">
            Covering all nine core functional requirements from secure student auth to admin
            moderation.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CORE_FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.code}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card transition-colors hover:border-forest-200"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest-50 text-forest-800">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                    {feature.code}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-bold text-ink">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </article>
            );
          })}
        </div>

        {/* Categories strip */}
        <div className="mt-12 rounded-2xl border border-forest-200/70 bg-forest-50/70 p-6 sm:p-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-lg font-bold text-forest-950">Everyday hostel categories</h3>
            <span className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Free or fixed-price
            </span>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((category) => (
              <div
                key={category.name}
                className="rounded-xl border border-white bg-white/90 p-4 shadow-sm"
              >
                <p className="text-sm font-bold text-forest-950">{category.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {category.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture */}
      <section
        id="architecture"
        className="scroll-mt-20 border-y border-slate-200/80 bg-forest-950 py-16 text-white md:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              System Architecture
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Containerized, observable, and ready to roll back.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-emerald-100/80">
              Orchestrated with Docker Compose behind a single Nginx entry point, backed by GitHub
              Actions CI, a sub-2-second PostgreSQL health check, and safe release rollbacks.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ARCHITECTURE_NODES.map((node) => (
              <div
                key={node.name}
                className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-200">
                    {node.badge}
                  </span>
                  <span className="font-mono text-xs text-emerald-300">{node.port}</span>
                </div>
                <h3 className="mt-4 text-lg font-bold text-white">{node.name}</h3>
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300/80">
                  {node.role}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-emerald-50/80">{node.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3 text-xs font-medium text-emerald-100">
            <span className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5">
              GitHub Actions CI (Hadolint + Tests + Build)
            </span>
            <span className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5">
              Persistent postgres_data volume
            </span>
            <span className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5">
              GET /api/health (&lt;2s DB verification)
            </span>
            <span className="rounded-lg border border-white/15 bg-white/5 px-3 py-1.5">
              scripts/rollback.sh (data-safe recovery)
            </span>
          </div>
        </div>
      </section>

      {/* Team & Sprint */}
      <section id="team" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-forest-700">
              Built By Team Doomforge
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-forest-950 sm:text-4xl">
              The Apollo University
            </h2>
          </div>
          <p className="text-sm font-medium text-slate-600">
            Sprint 1 – DevOps Implementation (21 Dec 2026 – 3 Jan 2027)
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {TEAM_MEMBERS.map((member) => (
            <div
              key={member.name}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-sm font-bold text-white"
                aria-hidden="true"
              >
                {member.initials}
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-sm font-bold text-ink">{member.name}</h3>
                <p className="mt-0.5 text-xs text-slate-500">{member.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-3xl border border-forest-200 bg-white p-8 shadow-soft sm:p-10 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-forest-950 sm:text-3xl">
              Ready to reuse smarter on campus?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Create your student account with JWT-secured authentication or sign in to access your
              ReLoop profile dashboard.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-forest-800"
            >
              Create account
              <ArrowRightIcon />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center rounded-xl border border-slate-300 bg-canvas px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-forest-300 hover:bg-forest-50"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
