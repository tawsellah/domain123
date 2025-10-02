import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import { Logo } from "@/components/logo";

export default function Home() {
  return (
    <div className="flex flex-col flex-grow bg-background">
      <main className="flex items-center justify-center flex-grow p-4">
        <div className="flex flex-col items-center w-full max-w-2xl space-y-8">
          <Logo />

          <div className="relative w-full">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search..."
              className="w-full pl-16 pr-32 py-5 rounded-full text-lg shadow-sm focus:shadow-md transition-shadow border-2 border-transparent focus:border-primary h-auto"
              aria-label="Search"
            />
            <Button className="absolute right-2 top-1/2 -translate-y-1/2 h-auto px-8 py-3 rounded-full text-base font-medium shadow-sm hover:shadow-md transition-shadow">
              Search
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
}
