import Image, { type StaticImageData } from 'next/image';
import { useTranslations } from 'next-intl';
import { Maximize2Icon } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type ScreenshotPreviewProps = {
  screenshots: { light: StaticImageData; dark: StaticImageData };
  screen: string;
  alt: string;
};

const variants = [
  { theme: 'light', className: 'block dark:hidden' },
  { theme: 'dark', className: 'hidden dark:block' },
] as const;

export default function ScreenshotPreview({ screenshots, screen, alt }: ScreenshotPreviewProps) {
  const t = useTranslations('Landing.screenshot');

  return (
    <Dialog>
      <DialogTrigger
        aria-label={t('enlarge', { screen })}
        className="group relative mt-auto block aspect-video cursor-zoom-in overflow-hidden rounded-xl border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        {variants.map(({ theme, className }) => (
          <Image
            key={theme}
            src={screenshots[theme]}
            alt=""
            fill
            sizes="(min-width: 72rem) 19rem, (min-width: 48rem) calc(33.33vw - 5rem), (min-width: 40rem) 33rem, calc(100vw - 4.25rem)"
            className={cn('object-cover object-top', className)}
          />
        ))}
        <span
          aria-hidden="true"
          className="absolute right-2 bottom-2 grid size-8 place-items-center rounded-md border bg-background text-foreground shadow-sm group-hover:bg-primary group-hover:text-primary-foreground"
        >
          <Maximize2Icon className="size-4" />
        </span>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] gap-3 overflow-y-auto sm:max-w-6xl">
        <DialogTitle className="pr-8">{screen}</DialogTitle>
        {variants.map(({ theme, className }) => (
          <Image
            key={theme}
            src={screenshots[theme]}
            alt={alt}
            sizes="(min-width: 72rem) 70rem, calc(100vw - 4rem)"
            className={cn(
              'mx-auto h-auto max-h-[calc(90dvh-4rem)] w-auto max-w-full rounded-lg object-contain',
              className,
            )}
          />
        ))}
      </DialogContent>
    </Dialog>
  );
}
