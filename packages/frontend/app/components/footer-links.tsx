import Link from "next/link";
import { FileText, Headset, Info, ShieldCheck } from "lucide-react";

const links = [
  { label: "About us", href: "/about", Icon: Info },
  { label: "Help centre", href: "/support", Icon: Headset },
  { label: "Privacy", href: "/privacy", Icon: ShieldCheck },
  { label: "Terms", href: "/terms", Icon: FileText },
];

export function FooterLinks() {
  return (
    <nav className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm font-semibold text-slate-300 sm:grid-cols-2" aria-label="Footer navigation">
      {links.map(({ label, href, Icon }) => (
        <Link key={href} href={href} className="group inline-flex items-center gap-2.5 transition hover:text-white">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-cyan-200 transition group-hover:bg-sky-500 group-hover:text-white"><Icon aria-hidden="true" size={15} /></span>
          {label}
        </Link>
      ))}
    </nav>
  );
}