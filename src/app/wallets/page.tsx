'use client';

import { useState } from 'react';
import { walletDb } from '@/lib/firebase-wallets';
import { db } from '@/lib/firebase';
import { ref, get } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Wallet, Search, User } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';

type WalletData = {
  walletBalance: number;
  updatedAt?: number;
};

type DriverData = {
    id: string;
    fullName?: string;
    phone?: string;
};

type SearchResult = {
    driver: DriverData;
    wallet: WalletData;
};

export default function WalletsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const handleSearch = async () => {
    if (!searchTerm) {
        setError("Please enter a phone number to search.");
        return;
    }
    setLoading(true);
    setError(null);
    setNotFound(false);
    setSearchResult(null);

    try {
        // 1. Fetch all drivers from the primary database
        const driversRef = ref(db, 'users');
        const driverSnapshot = await get(driversRef);

        if (!driverSnapshot.exists()) {
            setNotFound(true);
            setLoading(false);
            return;
        }

        const driversData = driverSnapshot.val();
        let foundDriver: DriverData | null = null;
        
        // 2. Find the driver with the matching phone number on the client-side
        for (const driverId in driversData) {
            if (driversData[driverId].phone === searchTerm) {
                foundDriver = {
                    id: driverId,
                    fullName: driversData[driverId].fullName,
                    phone: driversData[driverId].phone,
                };
                break; // Stop searching once a match is found
            }
        }
        
        if (!foundDriver) {
             setNotFound(true);
             setLoading(false);
             return;
        }

        // 3. Use the found driver ID to get wallet data from the wallet database
        const walletRef = ref(walletDb, `wallets/${foundDriver.id}`);
        const walletSnapshot = await get(walletRef);

        if (!walletSnapshot.exists()) {
            // Found a driver but they don't have a wallet entry
             setSearchResult({
                driver: foundDriver,
                wallet: { walletBalance: 0 } // Assume 0 balance if no wallet
            });
        } else {
            setSearchResult({
                driver: foundDriver,
                wallet: walletSnapshot.val() as WalletData
            });
        }

    } catch (err: any) {
        console.error("Error searching for wallet:", err);
        setError(err.message || "An unknown error occurred.");
    } finally {
        setLoading(false);
    }
  };
  
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="max-w-xl mx-auto">
        <h1 className="text-3xl font-bold mb-4 text-center">Driver Wallets</h1>
        <p className="text-muted-foreground text-center mb-8">
          Enter a driver's phone number to find their wallet information.
        </p>
        
        <div className="flex w-full items-center space-x-2">
            <div className="relative flex-grow">
                 <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    type="tel"
                    placeholder="Search by phone number..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="w-full pl-10"
                    disabled={loading}
                />
            </div>
          <Button onClick={handleSearch} disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </Button>
        </div>

        {error && (
            <p className="text-destructive text-center mt-4">{error}</p>
        )}
        
        <div className="mt-8">
            {loading && (
                <Card className="animate-pulse">
                    <CardHeader>
                        <div className="flex items-center gap-4">
                           <Skeleton className="h-12 w-12 rounded-full" />
                            <div className="space-y-2">
                                <Skeleton className="h-6 w-40 rounded" />
                                <Skeleton className="h-4 w-32 rounded" />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                       <Skeleton className="h-10 w-28 rounded" />
                    </CardContent>
                    <CardFooter>
                        <Skeleton className="h-10 w-full rounded" />
                    </CardFooter>
                </Card>
            )}

            {notFound && !loading && (
                <p className="text-center text-muted-foreground text-lg py-8">
                    No driver found with this phone number.
                </p>
            )}

            {searchResult && !loading && (
                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-4">
                             <Avatar className="h-12 w-12 border">
                                <AvatarFallback><User /></AvatarFallback>
                            </Avatar>
                            <div>
                                <CardTitle>{searchResult.driver.fullName}</CardTitle>
                                <CardDescription>{searchResult.driver.phone}</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <p className="text-sm text-muted-foreground">Current Balance</p>
                        <p className="text-4xl font-bold">${searchResult.wallet.walletBalance.toFixed(2)}</p>
                         {searchResult.wallet.updatedAt && (
                            <p className="text-xs text-muted-foreground mt-2">
                                Last Updated: {new Date(searchResult.wallet.updatedAt).toLocaleString()}
                            </p>
                        )}
                    </CardContent>
                    <CardFooter>
                        <Button className="w-full" variant="outline">
                            <Wallet className="mr-2 h-4 w-4" />
                            View Transactions
                        </Button>
                    </CardFooter>
                </Card>
            )}
        </div>
      </div>
    </div>
  );
}
