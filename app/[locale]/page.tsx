import type { Metadata } from 'next';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { ArrowDownIcon, ArrowRightIcon, DogIcon, FileCheckIcon, FolderOpenIcon, SendIcon } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import LanguageSelect from '@/appComponents/forms/LanguageSelect';
import SessionSwitch from '@/appComponents/landing/SessionSwitch';
import SamplePreview from '@/appComponents/landing/SamplePreview';
import ScreenshotPreview from '@/appComponents/landing/ScreenshotPreview';
import desktopCalendar from '@/appComponents/landing/screenshots/desktop-calendar.webp';
import desktopCalendarDark from '@/appComponents/landing/screenshots/desktop-calendar-dark.webp';
import earningsReport from '@/appComponents/landing/screenshots/earnings-report.webp';
import earningsReportDark from '@/appComponents/landing/screenshots/earnings-report-dark.webp';
import reportOverview from '@/appComponents/landing/screenshots/report-overview.webp';
import reportOverviewDark from '@/appComponents/landing/screenshots/report-overview-dark.webp';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('Landing');
  return { description: t('metaDescription') };
}

const benefits = [
  { Icon: SendIcon, key: 'paidFaster' },
  { Icon: FolderOpenIcon, key: 'organized' },
  { Icon: FileCheckIcon, key: 'confident' },
] as const;

const steps = [
  { key: 'log', screenshots: { light: desktopCalendar, dark: desktopCalendarDark } },
  { key: 'review', screenshots: { light: earningsReport, dark: earningsReportDark } },
  { key: 'share', screenshots: { light: reportOverview, dark: reportOverviewDark } },
] as const;

export default function HomePage() {
  const t = useTranslations('Landing');

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b bg-background">
        <nav
          aria-label={t('nav.ariaLabel')}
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
              {t('nav.howItWorks')}
            </a>
            <LanguageSelect compact />
            <SessionSwitch
              signedOut={
                <Link href="/login" className={buttonVariants({ variant: 'outline', className: 'h-10 px-4' })}>
                  {t('nav.signIn')}
                </Link>
              }
              signedIn={
                <Link href="/calendar" className={buttonVariants({ className: 'h-10 px-4' })}>
                  {t('nav.openApp')} <ArrowRightIcon aria-hidden="true" />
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
              <p className="mb-4 text-xs font-semibold tracking-[0.16em] text-primary uppercase">{t('hero.eyebrow')}</p>
              <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                {t.rich('hero.title', {
                  highlight: (chunks) => <span className="text-primary">{chunks}</span>,
                })}
              </h1>
              <p className="mt-5 max-w-md leading-relaxed text-muted-foreground sm:text-lg">{t('hero.intro')}</p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <a href="#sample" className={buttonVariants({ size: 'lg', className: 'h-11 px-4' })}>
                  {t('hero.trySample')} <ArrowDownIcon aria-hidden="true" />
                </a>
                <SessionSwitch
                  signedOut={
                    <Link
                      href="/signup"
                      className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-11 px-4' })}
                    >
                      {t('hero.createAccount')}
                    </Link>
                  }
                  signedIn={
                    <Link
                      href="/calendar"
                      className={buttonVariants({ variant: 'outline', size: 'lg', className: 'h-11 px-4' })}
                    >
                      {t('hero.openCalendar')}
                    </Link>
                  }
                />
              </div>
              <p className="mt-3 text-sm text-muted-foreground">
                <SessionSwitch signedOut={t('hero.noAccountNeeded')} signedIn={t('hero.signedIn')} />
              </p>
            </div>
            <section id="sample" aria-label={t('hero.previewLabel')} className="min-w-0 scroll-mt-4">
              <SamplePreview />
            </section>
          </div>
        </section>

        <section aria-labelledby="benefits-heading" className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
          <h2 id="benefits-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
            {t('benefits.heading')}
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {benefits.map(({ Icon, key }) => (
              <article key={key} className="rounded-2xl border bg-card p-5 sm:p-6">
                <span className="mb-4 grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-semibold">{t(`benefits.${key}.title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(`benefits.${key}.description`)}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="steps-heading" className="scroll-mt-4 border-y bg-muted/40">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-8 sm:py-16">
            <h2 id="steps-heading" className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {t('steps.heading')}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('steps.intro')}</p>
            <ol className="mx-auto mt-6 grid max-w-xl gap-6 md:max-w-none md:grid-cols-3">
              {steps.map(({ key, screenshots }, index) => (
                <li key={key}>
                  <figure className="flex h-full min-w-0 flex-col rounded-2xl border bg-card p-4 sm:p-5">
                    <figcaption className="mb-4 flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
                      >
                        {index + 1}
                      </span>
                      <div>
                        <h3 className="pt-1 font-semibold">{t(`steps.${key}.title`)}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                          {t(`steps.${key}.description`)}
                        </p>
                      </div>
                    </figcaption>
                    <ScreenshotPreview
                      screenshots={screenshots}
                      screen={t(`steps.${key}.screen`)}
                      alt={t(`steps.${key}.alt`)}
                    />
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
              {t('cta.heading')}
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">{t('cta.description')}</p>
          </div>
          <SessionSwitch
            signedOut={
              <Link href="/signup" className={buttonVariants({ size: 'lg', className: 'h-11 px-4' })}>
                {t('cta.createAccount')} <ArrowRightIcon aria-hidden="true" />
              </Link>
            }
            signedIn={
              <Link href="/calendar" className={buttonVariants({ size: 'lg', className: 'h-11 px-4' })}>
                {t('cta.logShift')} <ArrowRightIcon aria-hidden="true" />
              </Link>
            }
          />
        </section>
      </main>
    </div>
  );
}
