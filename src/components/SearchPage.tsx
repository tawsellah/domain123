
'use client';

import { useState, useEffect } from "react";
import { useSearchParams } from 'next/navigation';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, User, Phone, Car, Calendar, Clock, MapPin, Hash, Sofa, XCircle, CheckCircle, Ban, ArrowRight, BookOpen } from "lucide-react";
import { Logo } from "@/components/logo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";


export function SearchPage() {
    const searchParams = useSearchParams();
    const tripRefParam = searchParams.get('tripRef');
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    
    useEffect(() => {
        if (tripRefParam) {
            setSearchTerm(tripRefParam);
        }
    }, [tripRefParam]);


    const handleSearch = async (term?: string | null) => {
        const currentSearchTerm = term || searchTerm;
        if (!currentSearchTerm.trim()) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Please enter a trip number or phone number to search.',
            });
            return;
        }
        setLoading(true);
        // Mock loading state
        setTimeout(() => {
            setLoading(false);
            toast({
                title: 'Search Complete',
                description: 'This is a demo. No real data was fetched.',
            });
        }, 1000);
    };


  return (
    <div className="flex flex-col flex-grow bg-background">
      <main className="flex-grow p-4">
        <div className="flex flex-col items-center w-full max-w-2xl mx-auto space-y-8">
          <Logo />

          <div className="relative w-full">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-6 w-6 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search by Trip Number or Phone Number..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-16 pr-32 py-5 rounded-full text-lg shadow-sm focus:shadow-md transition-shadow border-2 border-transparent focus:border-primary h-auto"
              aria-label="Search"
            />
            <Button onClick={() => handleSearch()} disabled={loading} className="absolute right-2 top-1/2 -translate-y-1/2 h-auto px-8 py-3 rounded-full text-base font-medium shadow-sm hover:shadow-md transition-shadow">
              {loading ? "Searching..." : "Search"}
            </Button>
          </div>
        </div>

        <div className="max-w-4xl mx-auto mt-12 space-y-8">
            <p className="text-center text-muted-foreground">Search results will appear here. This is a UI-only demonstration.</p>
        </div>
      </main>
    </div>
  );
}
