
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
    { href: "/driver-details", label: "Drivers" },
    { href: "/customer-details", label: "Customers" },
    { href: "/statistics", label: "Statistics" },
    { href: "/wallets", label: "Wallets" },
    { href: "/support", label: "Support" },
    { href: "/pricing", label: "Pricing" },
    { href: "/management", label: "Management" },
    { href: "/alerts", label: "Alerts" },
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
