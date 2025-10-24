
'use client';
import {
    Menubar,
    MenubarMenu,
    MenubarTrigger,
  } from "@/components/ui/menubar";
import Link from "next/link";
import { usePathname } from 'next/navigation';
import { cn } from "@/lib/utils";

const navLinks = [
    { href: "/availability", label: "Availability" },
    { href: "/keywords", label: "Keywords" },
    { href: "/trademarks", label: "Trademarks" },
    { href: "/backlinks", label: "Backlinks" },
    { href: "/valuation-generator", label: "Valuation Generator" },
]
  
export default function Header() {
    const pathname = usePathname();

    return (
        <header className="flex items-center justify-center p-4 border-b">
        <Menubar className="border-none rounded-none">
            {navLinks.map((link) => {
                const isActive = pathname.startsWith(link.href);
                return (
                    <MenubarMenu key={link.href}>
                        <Link href={link.href} passHref>
                        <MenubarTrigger 
                            className={cn(
                                "text-base cursor-pointer",
                                isActive && "bg-accent text-accent-foreground"
                            )}
                        >
                            {link.label}
                        </MenubarTrigger>
                        </Link>
                    </MenubarMenu>
                )
            })}
        </Menubar>
      </header>
    )
}
