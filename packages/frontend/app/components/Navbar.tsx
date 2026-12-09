import Image from "next/image";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { RainbowButton } from "@/app/components/rainbow-button";

export function Navbar() {
  return (
    <div className="flex items-center justify-between py-5">
      <Link href="/" className="flex items-center gap-2">
        <Image src="/cellulite.png" alt="CelluLite Data" width={190} height={64} className="h-12 w-auto object-contain" priority />
      </Link>
      <Link href="/dashboard">
        <RainbowButton>Get Started</RainbowButton>
      </Link>
    </div>
  );
}