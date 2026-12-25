import Link from "next/link";
import { FiArrowRight } from "react-icons/fi";

export default function SectionHeader({ title, href, moreLabel = "More", icon = null }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 className="flex items-center gap-3 font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
        <span className="h-6 w-1.5 rounded-full bg-gradient-to-b from-brand-400 to-brand-700" aria-hidden />
        {icon}
        <span className="headline !font-bold">{title}</span>
      </h2>
      {href && (
        <Link href={href} className="group inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-700 hover:text-brand-800">
          {moreLabel}
          <FiArrowRight className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}
