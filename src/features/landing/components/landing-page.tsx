import Link from "next/link";
import {
  ArrowRight,
  Frame,
  Image as ImageIcon,
  Images,
  Palette,
  ShieldCheck,
  Sparkles,
  UserRound,
  UserPlus,
  Users,
} from "lucide-react";
import { LogoMark } from "@/shared/ui/logo";

const features = [
  {
    icon: Images,
    title: "Collections",
    text: "Folders for pictures you keep together: a trip, a season, a recipe box. Give each one its own colors, cover and mood.",
  },
  {
    icon: Frame,
    title: "Canvas",
    text: "A free board for scrapbook pages, cards and collages. Place pictures, words, drawings, shapes and stickers anywhere.",
  },
  {
    icon: UserRound,
    title: "Your profile",
    text: "Make your corner feel like you. Pick a layout, avatar frame, effects, fonts and colors that stay separate from the rest.",
  },
  {
    icon: Palette,
    title: "Space appearance",
    text: "Warm presets for the whole app, with light and dark palettes you can tune to your taste.",
  },
];

const steps = [
  {
    icon: UserPlus,
    title: "Invite by username",
    text: "Add people with a username. No email or phone number needed.",
  },
  {
    icon: ShieldCheck,
    title: "You choose who can do what",
    text: "Decide who may upload, edit or remove. The rules belong to each collection and canvas.",
  },
  {
    icon: Users,
    title: "Keep it shared",
    text: "Invitations arrive in a quiet inbox. Accept, and the shared space appears in your collections.",
  },
];

const primaryButton =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-ink shadow-lift transition-all hover:brightness-105 active:scale-[0.97] sm:w-auto";
const secondaryButton =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-6 text-sm font-semibold text-ink shadow-soft transition-colors hover:bg-hover active:scale-[0.97] sm:w-auto";

export function LandingPage() {
  return (
    <div className="relative min-h-dvh overflow-hidden bg-bg text-ink">
      {/* Soft background washes */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-accent/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -right-32 top-1/3 h-[26rem] w-[26rem] rounded-full bg-primary/15 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute bottom-0 left-1/4 h-72 w-72 rounded-full bg-accent/10 blur-3xl" aria-hidden />

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-4 sm:px-8 sm:py-5">
        <Link href="/" className="flex min-w-0 items-center gap-2.5 rounded-2xl transition-opacity hover:opacity-90 sm:gap-3">
          <LogoMark size={36} />
          <span className="min-w-0">
            <span className="block font-serif text-lg font-semibold leading-none tracking-tight text-ink sm:text-xl">Nanaven</span>
            <span className="mt-1 hidden text-[11px] text-ink-soft sm:block">a little place to keep things</span>
          </span>
        </Link>
        <nav className="flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="Account">
          <Link
            href="/login"
            className="inline-flex h-10 items-center rounded-full px-3 text-sm font-semibold text-ink-soft transition-colors hover:bg-hover hover:text-ink sm:px-4"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-primary px-4 text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105 active:scale-[0.97]"
          >
            <span className="sm:hidden">Sign up</span>
            <span className="hidden sm:inline">Create your place</span>
            <ArrowRight className="hidden h-4 w-4 sm:block" />
          </Link>
        </nav>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-14 pt-6 sm:gap-12 sm:px-8 sm:pb-16 sm:pt-8 lg:grid-cols-[1.05fr_0.95fr] lg:pb-24 lg:pt-14">
          <div className="nv-anim-up min-w-0">
            <p className="inline-flex max-w-full items-center gap-2 rounded-2xl border border-line bg-surface/80 px-3.5 py-2 text-left text-[11px] font-semibold leading-snug text-primary shadow-soft backdrop-blur sm:rounded-full sm:text-xs">
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              A little place for everything worth keeping
            </p>
            <h1 className="mt-5 text-balance font-serif text-[2.35rem] font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Keep the small things
              <span className="block text-primary">close.</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-soft sm:mt-5 sm:text-lg">
              Nanaven is a cozy private scrapbook for your pictures, ideas and shared moments. Gather them
              into warm collections, arrange them on a canvas, and invite the people who belong in them.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center">
              <Link href="/signup" className={primaryButton}>
                Make your little place
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
              <Link href="/login" className={secondaryButton}>
                I already have one
              </Link>
            </div>
            <ul className="mt-5 flex flex-col gap-1.5 text-xs text-ink-soft sm:mt-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
              <li>Just a username and a password.</li>
              <li className="hidden sm:block" aria-hidden>·</li>
              <li>No email or phone number.</li>
              <li className="hidden sm:block" aria-hidden>·</li>
              <li>Free to start.</li>
            </ul>
          </div>

          {/* Scrapbook preview built from the same shapes the app uses */}
          <div className="nv-anim-up relative mx-auto w-full min-w-0 max-w-md" style={{ animationDelay: "120ms" }}>
            <div className="nv-grain relative overflow-hidden rounded-[28px] border border-line bg-surface p-3.5 shadow-lift sm:rounded-[32px] sm:p-6">
              <div className="pointer-events-none absolute -right-12 -top-14 h-44 w-44 rounded-full bg-accent/25 blur-2xl" aria-hidden />
              {/* Collection card */}
              <div className="relative overflow-hidden rounded-3xl border border-line bg-bg-soft shadow-soft">
                <div className="relative h-32 bg-gradient-to-br from-[#d9b18f] via-[#c98f6b] to-[#8fa382] sm:h-36">
                  <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" aria-hidden />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-neutral-800">
                    <Users className="h-3 w-3" /> Shared
                  </span>
                  <div className="absolute bottom-3 left-4 right-4">
                    <p className="font-serif text-xl font-semibold text-white drop-shadow-sm">Slow Mornings</p>
                    <p className="text-[11px] text-white/85">Quiet breakfasts and soft light</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 p-3">
                  {["from-[#c9a27e] to-[#8b6b52]", "from-[#e6cba8] to-[#b98a5c]", "from-[#a8b39a] to-[#6f845f]"].map((g, i) => (
                    <div key={i} className={`aspect-[4/3] rounded-lg bg-gradient-to-br ${g} opacity-90`}>
                      <div className="sr-only">Sample picture</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Profile chip */}
              <div className="nv-float absolute -left-4 top-48 hidden items-center gap-2.5 rounded-2xl border border-line bg-surface px-3 py-2 shadow-lift sm:flex" style={{ animationDelay: "0.4s" }}>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-accent/30 text-primary">
                  <UserRound className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-xs font-semibold text-ink">Your corner</span>
                  <span className="block text-[10px] text-ink-soft">Frames, fonts, colors</span>
                </span>
              </div>

              {/* Canvas chip */}
              <div className="nv-float absolute -right-4 bottom-16 hidden items-center gap-2.5 rounded-2xl border border-line bg-surface px-3 py-2 shadow-lift sm:flex" style={{ animationDelay: "1.1s" }}>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-primary/20 text-primary">
                  <Frame className="h-4 w-4" />
                </span>
                <span>
                  <span className="block text-xs font-semibold text-ink">Autumn scrapbook</span>
                  <span className="block text-[10px] text-ink-soft">Pictures, words, stickers</span>
                </span>
              </div>

              <div className="relative mt-3.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl border border-dashed border-line bg-bg-soft/60 px-3.5 py-2.5 text-xs text-ink-soft sm:mt-4">
                <span className="inline-flex items-center gap-1.5"><ImageIcon className="h-3.5 w-3.5 shrink-0 text-primary" /> Pictures stay light and fast</span>
                <span className="inline-flex items-center gap-1.5 text-primary"><Sparkles className="h-3.5 w-3.5 shrink-0" /> Yours</span>
              </div>
            </div>
          </div>
        </section>

        {/* What you can keep */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-8 sm:pb-16 lg:pb-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary sm:text-xs">What lives here</p>
            <h2 className="mt-2 text-balance font-serif text-[1.7rem] font-semibold tracking-tight text-ink sm:text-4xl">
              Four quiet places, one warm home
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
              Everything in Nanaven is made to hold something you care about, without shouting for your attention.
            </p>
          </div>

          <div className="mt-8 grid gap-3.5 sm:mt-9 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article key={feature.title} className="group rounded-3xl border border-line bg-surface/85 p-5 shadow-soft backdrop-blur transition-all hover:-translate-y-1 hover:shadow-lift">
                  <span className="grid h-11 w-11 place-items-center rounded-2xl bg-primary/15 text-primary transition-transform group-hover:scale-105">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-lg font-semibold text-ink">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{feature.text}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Sharing */}
        <section className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-8 sm:pb-16 lg:pb-24">
          <div className="relative overflow-hidden rounded-[28px] border border-line bg-surface p-5 shadow-soft sm:rounded-[32px] sm:p-10">
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/20 blur-3xl" aria-hidden />
            <div className="pointer-events-none absolute -bottom-24 left-10 h-48 w-48 rounded-full bg-primary/10 blur-3xl" aria-hidden />
            <div className="relative grid gap-7 sm:gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-primary sm:text-xs">Better together</p>
                <h2 className="mt-2 text-balance font-serif text-[1.7rem] font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                  Share the keeping, not the clutter
                </h2>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
                  Nanaven was made for small groups of people who keep things together: a household, a close
                  pair of friends, a family far apart. Invite them with a username, and let the pictures gather
                  in one calm place.
                </p>
              </div>
              <ol className="space-y-3">
                {steps.map((step, index) => {
                  const Icon = step.icon;
                  return (
                    <li key={step.title} className="flex items-start gap-3.5 rounded-2xl border border-line bg-bg-soft/50 p-3.5 sm:p-4">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold leading-snug text-ink">
                          <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface text-[11px] font-bold text-primary shadow-soft">{index + 1}</span>
                          {step.title}
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-ink-soft">{step.text}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        {/* Final call */}
        <section className="mx-auto w-full max-w-4xl px-4 pb-16 sm:px-8 sm:pb-20">
          <div className="nv-paper relative overflow-hidden rounded-[28px] border border-line bg-surface px-5 py-10 text-center shadow-soft sm:rounded-[32px] sm:px-12 sm:py-16">
            <div className="flex justify-center">
              <LogoMark size={52} />
            </div>
            <h2 className="mx-auto mt-4 max-w-md text-balance font-serif text-[1.7rem] font-semibold tracking-tight text-ink sm:text-4xl">
              Your little place is waiting
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft sm:text-base">
              Start with one collection, or a blank canvas. Add the rest as you go. It is yours, and it is quiet here.
            </p>
            <div className="mx-auto mt-6 flex max-w-sm flex-col gap-3 sm:mt-7 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
              <Link href="/signup" className={primaryButton}>
                Create your account
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
              <Link href="/login" className={secondaryButton}>
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-line/70">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-center text-xs text-ink-soft sm:flex-row sm:gap-2 sm:px-8 sm:text-left">
          <span className="inline-flex flex-wrap items-center justify-center gap-2">
            <LogoMark size={20} />
            Nanaven — a little place for everything worth keeping.
          </span>
          <span className="inline-flex shrink-0 items-center gap-4">
            <Link href="/login" className="font-semibold text-ink-soft transition-colors hover:text-primary">Sign in</Link>
            <Link href="/signup" className="font-semibold text-ink-soft transition-colors hover:text-primary">Create account</Link>
          </span>
        </div>
      </footer>
    </div>
  );
}
