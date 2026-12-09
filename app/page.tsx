import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowDownIcon, ArrowRightIcon, DogIcon, FileCheckIcon, FolderOpenIcon, SendIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import SamplePreview from '@/appComponents/landing/SamplePreview';
import SessionSwitch from '@/appComponents/landing/SessionSwitch';
import ScreenshotPreview from '@/appComponents/landing/ScreenshotPreview';
import desktopCalendar from '@/appComponents/landing/screenshots/desktop-calendar.webp';
import desktopCalendarDark from '@/appComponents/landing/screenshots/desktop-calendar-dark.webp';
import earningsReport from '@/appComponents/landing/screenshots/earnings-report.webp';
import earningsReportDark from '@/appComponents/landing/screenshots/earnings-report-dark.webp';
import reportOverview from '@/appComponents/landing/screenshots/report-overview.webp';
import reportOverviewDark from '@/appComponents/landing/screenshots/report-overview-dark.webp';

export const metadata: Metadata = {
  description:
    'Track your salon hours and treatment commissions, check what you earned, and send clear reports. Try Bamboe Times without an account.',
};

const benefits = [
  {
    Icon: SendIcon,
    title: 'Get paid faster',
    description:
      'Send a clear report as soon as the period ends, instead of holding up payment while you total your hours.',
  },
  {
    Icon: FolderOpenIcon,
    title: 'Keep your admin in order',
    description:
      'Keep hours, treatments and reports in one place. See what is still a draft, what you sent and what was paid.',
  },
  {
    Icon: FileCheckIcon,
    title: 'Invoice with confidence',
    description:
      'Check every shift, rate and commission against the report total before you use it to prepare your invoice.',
  },
];

const steps = [
  {
    title: 'Log your work',
    description:
      'Add hours or treatments to the calendar. Set your usual hourly rate or commission so it is filled in for you.',
    screenshots: { light: desktopCalendar, dark: desktopCalendarDark },
    screen: 'Desktop calendar',
    alt: 'A month grid with daily earnings and colored report statuses.',
  },
  {
    title: 'Review your earnings',
    description:
      'Bundle a week, two weeks or a month into a draft report. Check the entries and the calculated total before sharing.',
    screenshots: { light: earningsReport, dark: earningsReportDark },
    screen: 'Draft earnings report',
    alt: 'A draft report with the amount earned, WhatsApp and PDF sharing options, and an itemized list of entries.',
  },
  {
    title: 'Share and track payment',
    description:
      'Share your report via WhatsApp or as a PDF, then mark it as sent or paid so you know what still needs a follow-up.',
    screenshots: { light: reportOverview, dark: reportOverviewDark },
    screen: 'Report overview',
    alt: 'The reports list with Draft, Sent and Paid filters and an Awaiting payment total.',
  },
];

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b bg-background">
        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-8"
        >
          <Link href="/" className="flex items-center gap-2.5 font-semibold">
            <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary">
              <DogIcon className="size-5" aria-hidden="true" />
            </span>
            Bamboe Times
          </Link>
          <div className="flex items-center gap-3 sm:gap-6">
            <a
              href="#how-it-works"
              className="hidden text-sm font-medium text-muted-foreground hover:text-foreground sm:inline"
            >
              How it works
            </a>
            <SessionSwitch
              signedOut={
                <Link href="/login" className={buttonVariants({ variant: 'outline', className: 'h-10 px-4' })}>
                  Sign in
                </Link>
              }
              signedIn={
                <Link href="/calendar" className={buttonVariants({ className: 'h-10 px-4' })}>
                  Open app <ArrowRightIcon aria-hidden="true" />
                </Link>
              }
            />
          </div>
        </nav>
      </header>
      <main className="flex-1">
        <section className="border-b bg-linear-to-br from-primary/10 via-background to-background">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-8 sm:py-16 lg:grid-cols-2 lg:gap-12 lg:py-20">
            <div className="max-w-xl">
              <p className="mb-4 text-xs font-semibold tracking-[0.16em] text-primary uppercase">
                For groomers &amp; salon workers
              </p>
              <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                Track your work. <span className="text-primary">Know what you earned.</span>
              </h1>
              <p className="mt-5 max-w-md leading-relaxed text-muted-foreground sm:text-lg">
                If you&apos;re paid by the hour, earn a cut of treatments, or both, Bamboe Times turns your work into a
                clear earnings report you can share with your salon.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <a href="#sample" className={buttonVariants({ size: 'lg', className: 'h-11 px-4' })}>
                  Try the sample <ArrowDownIcon aria-hidden="true" />
                </a>
                <SessionSwitch
                  signedOut={
                    <Link
                      href="/signup"
                      className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-11 px-4' })}
                    >
                      Create an account
                    </Link>
                  }
                  signedIn={
                    <Link
                      href="/calendar"
                      className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-11 px-4' })}
                    >
                      Open your calendar
                    </Link>
                  }
                />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                <SessionSwitch
                  signedOut="No account needed to try the sample."
                  signedIn="You're signed in. Pick up where you left off."
                />
              </p>
            </div>
            <section id="sample" aria-label="Interactive app preview" className="min-w-0 scroll-mt-4">
              <SamplePreview />
            </section>
          </div>
        </section>

        <section aria-labelledby="benefits-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
          <h2 id="benefits-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Less admin after your shift
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {benefits.map(({ Icon, title, description }) => (
              <article key={title} className="rounded-2xl border bg-card p-5 sm:p-6">
                <span className="mb-4 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="steps-heading" className="scroll-mt-4 border-y bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
            <h2 id="steps-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              How it works
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              These desktop screenshots use sample data. Select a screenshot to enlarge it.
            </p>
            <ol className="mx-auto mt-6 grid max-w-xl gap-6 md:max-w-none md:grid-cols-3">
              {steps.map(({ title, description, screenshots, screen, alt }, index) => (
                <li key={title}>
                  <figure className="flex h-full min-w-0 flex-col rounded-2xl border bg-card p-4 sm:p-5">
                    <figcaption className="mb-4 flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                      >
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="pt-1 font-semibold">{title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                      </div>
                    </figcaption>
                    <ScreenshotPreview screenshots={screenshots} screen={screen} alt={alt} />
                  </figure>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="signup-heading"
          className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-4 py-10 sm:px-8"
        >
          <div>
            <h2 id="signup-heading" className="text-2xl font-semibold tracking-tight">
              Start with your next shift
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Log your first hours or treatment and see what you earned.
            </p>
          </div>
          <SessionSwitch
            signedOut={
              <Link href="/signup" className={buttonVariants({ size: 'lg', className: 'h-11 px-4' })}>
                Create an account <ArrowRightIcon aria-hidden="true" />
              </Link>
            }
            signedIn={
              <Link href="/calendar" className={buttonVariants({ size: 'lg', className: 'h-11 px-4' })}>
                Log your next shift <ArrowRightIcon aria-hidden="true" />
              </Link>
            }
          />
        </section>
      </main>
    </div>
  );
}
