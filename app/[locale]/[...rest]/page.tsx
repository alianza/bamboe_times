import { notFound } from 'next/navigation';

/** Shows the localized not-found page for unknown paths */
export default function CatchAll() {
  notFound();
}
