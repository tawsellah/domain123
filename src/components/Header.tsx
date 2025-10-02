'use client';
import {
    Menubar,
    MenubarContent,
    MenubarItem,
    MenubarMenu,
    MenubarTrigger,
  } from "@/components/ui/menubar";
import Link from "next/link";
  
export default function Header() {
    return (
        <header className="flex items-center justify-center p-4 border-b">
        <Menubar className="border-none rounded-none">
          <MenubarMenu>
            <Link href="/driver-details" passHref>
              <MenubarTrigger className="text-base cursor-pointer">Drivers</MenubarTrigger>
            </Link>
          </MenubarMenu>
          <MenubarMenu>
            <Link href="/customer-details" passHref>
              <MenubarTrigger className="text-base cursor-pointer">customers</MenubarTrigger>
            </Link>
          </MenubarMenu>
          <MenubarMenu>
            <Link href="/statistics" passHref>
              <MenubarTrigger className="text-base cursor-pointer">statistics</MenubarTrigger>
            </Link>
          </MenubarMenu>
          <MenubarMenu>
            <Link href="/wallets" passHref>
              <MenubarTrigger className="text-base cursor-pointer">Wallets</MenubarTrigger>
            </Link>
          </MenubarMenu>
          <MenubarMenu>
            <Link href="/support" passHref>
              <MenubarTrigger className="text-base cursor-pointer">Support</MenubarTrigger>
            </Link>
          </MenubarMenu>
          <MenubarMenu>
            <Link href="/pricing" passHref>
              <MenubarTrigger className="text-base cursor-pointer">Pricing</MenubarTrigger>
            </Link>
          </MenubarMenu>
          <MenubarMenu>
            <Link href="/management" passHref>
              <MenubarTrigger className="text-base cursor-pointer">Management</MenubarTrigger>
            </Link>
          </MenubarMenu>
        </Menubar>
      </header>
    )
}
