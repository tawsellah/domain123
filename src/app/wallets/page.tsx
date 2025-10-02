
'use client';

import { useState, useEffect } from 'react';
import { walletDb } from '@/lib/firebase-wallets';
import { ref, get } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Wallet } from 'lucide-react';

// Assuming a structure for wallet data for demonstration
type WalletData = {
  id: string;
  userId: string;
  balance: number;
  lastTransactionDate?: number;
};

export default function WalletsPage() {
  const [wallets, setWallets] = useState<WalletData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchWallets = async () => {
      try {
        // Assuming wallet data is stored under a 'wallets' node
        const walletsRef = ref(walletDb, 'wallets'); 
        const snapshot = await get(walletsRef);

        if (snapshot.exists()) {
          const walletsData = snapshot.val();
          const walletsList: WalletData[] = Object.keys(walletsData).map(key => ({
            id: key,
            ...walletsData[key]
          }));
          setWallets(walletsList);
        } else {
          // If no data, set to empty array
          setWallets([]); 
        }
      } catch (err: any) {
        console.error("Error fetching wallets: ", err);
        setError(err.message || "An unknown error occurred while fetching wallet data.");
      } finally {
        setLoading(false);
      }
    };

    fetchWallets();
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-8 text-center">Driver Wallets</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-8 w-3/4 bg-muted rounded"></div>
                <div className="h-5 w-1/2 bg-muted rounded"></div>
              </CardHeader>
              <CardContent className="space-y-3 pt-6">
                 <div className="h-6 w-1/3 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
        <div className="container mx-auto p-4 text-center">
            <h1 className="text-3xl font-bold mb-8 text-destructive">Error</h1>
            <p className="text-destructive-foreground bg-destructive p-4 rounded-md">{error}</p>
        </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-8 text-center">Driver Wallets</h1>
      
      {wallets.length === 0 ? (
        <p className="text-center text-muted-foreground text-lg">No wallet data found.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {wallets.map(wallet => (
            <Card key={wallet.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Wallet/> Wallet
                </CardTitle>
                <CardDescription>User ID: {wallet.userId}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-3xl font-bold">${wallet.balance.toFixed(2)}</p>
                {wallet.lastTransactionDate && (
                    <p className="text-sm text-muted-foreground mt-2">
                        Last activity: {new Date(wallet.lastTransactionDate).toLocaleDateString()}
                    </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
