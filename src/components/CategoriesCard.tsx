import Link from 'next/link';

/** The way into the word categories, which are separate from the daily words. */
export function CategoriesCard() {
  return (
    <section className="card-3d px-5 py-4 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <h2 className="font-black">Categories</h2>
        <p className="text-sm text-[var(--muted)]">Words on a topic you like</p>
      </div>
      <Link href="/words/topic" className="btn-secondary shrink-0">
        Choose
      </Link>
    </section>
  );
}
