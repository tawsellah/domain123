
'use client';

import { useState } from 'react';
import { walletDb } from '@/lib/firebase-wallets';
import { db } from '@/lib/firebase';
import { ref, get, update, push, serverTimestamp, set } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Wallet, Search, User, Loader2, PlusCircle, MinusCircle, Send, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import { WalletActionDialog } from '@/components/WalletActionDialog';
import Link from 'next/link';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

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

type Transaction = {
    id: string;
    amount: number;
    date: number;
    description: string;
    type: 'charge' | 'trip_earning' | 'deduct' | 'transfer' | 'trip_fee';
    tripId?: string;
    balanceAfter?: number;
};

export default function WalletsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isTransactionsOpen, setIsTransactionsOpen] = useState(false);
  const [loadingTransactions, setLoadingTransactions] = useState(false);

  const [isActionDialogOpen, setIsActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'Add' | 'Deduct' | 'Transfer' | null>(null);
  const { toast } = useToast();

  const [bulkPhoneNumbers, setBulkPhoneNumbers] = useState('');
  const [bulkAmount, setBulkAmount] = useState(0);
  const [bulkDescription, setBulkDescription] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);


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
        const driversRef = ref(db, 'users');
        const driverSnapshot = await get(driversRef);

        if (!driverSnapshot.exists()) {
            setNotFound(true);
            setLoading(false);
            return;
        }

        const driversData = driverSnapshot.val();
        let foundDriver: DriverData | null = null;
        let foundDriverId: string | null = null;
        
        // Client-side search
        for (const driverId in driversData) {
            if (driversData[driverId].phone === searchTerm) {
                foundDriverId = driverId;
                foundDriver = {
                    id: driverId,
                    fullName: driversData[driverId].fullName,
                    phone: driversData[driverId].phone,
                };
                break;
            }
        }
        
        if (!foundDriver || !foundDriverId) {
             setNotFound(true);
             setLoading(false);
             return;
        }

        const walletRef = ref(walletDb, `wallets/${foundDriverId}`);
        const walletSnapshot = await get(walletRef);

        if (!walletSnapshot.exists()) {
             setSearchResult({
                driver: foundDriver,
                wallet: { walletBalance: 0 }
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

  const handleViewTransactions = async (driverId: string) => {
    setLoadingTransactions(true);
    setIsTransactionsOpen(true);
    setTransactions([]);
    try {
        const transactionsRef = ref(walletDb, `walletTransactions/${driverId}`);
        const snapshot = await get(transactionsRef);
        if (snapshot.exists()) {
            const data = snapshot.val();
            const transactionsList: Transaction[] = Object.keys(data).map(key => ({
                id: key,
                ...data[key]
            })).sort((a, b) => b.date - a.date); // Sort by most recent
            setTransactions(transactionsList);
        }
    } catch (err) {
        console.error("Error fetching transactions", err);
        toast({
            variant: "destructive",
            title: "Error",
            description: "Failed to fetch transactions."
        });
    } finally {
        setLoadingTransactions(false);
    }
  };

  const handleOpenActionDialog = (type: 'Add' | 'Deduct' | 'Transfer') => {
    setActionType(type);
    setIsActionDialogOpen(true);
  };

  const handleWalletAction = async ({ amount, description }: { amount: number, description: string }) => {
    if (!actionType || !searchResult) return;

    const { driver, wallet } = searchResult;
    const driverId = driver.id;
    let newBalance = wallet.walletBalance;
    let transactionType: Transaction['type'];

    if (actionType === 'Add') {
        newBalance += amount;
        transactionType = 'charge';
    } else if (actionType === 'Deduct') {
        if (amount > wallet.walletBalance) {
            toast({
                variant: 'destructive',
                title: 'Insufficient Balance',
                description: `Cannot deduct ${amount.toFixed(2)} JOD from a balance of ${wallet.walletBalance.toFixed(2)} JOD.`,
            });
            return;
        }
        newBalance -= amount;
        transactionType = 'deduct';
    } else { // Transfer
         if (amount > wallet.walletBalance) {
            toast({
                variant: 'destructive',
                title: 'Insufficient Balance',
                description: `Cannot transfer ${amount.toFixed(2)} JOD from a balance of ${wallet.walletBalance.toFixed(2)} JOD.`,
            });
            return;
        }
        newBalance -= amount; // For now, transfer is treated as a deduction.
        transactionType = 'transfer';
    }
    
    try {
        // Update wallet balance
        const walletRef = ref(walletDb, `wallets/${driverId}`);
        await update(walletRef, {
            walletBalance: newBalance,
            updatedAt: serverTimestamp()
        });

        // Add transaction record
        const transactionsRef = ref(walletDb, `walletTransactions/${driverId}`);
        const newTransactionRef = push(transactionsRef);
        await set(newTransactionRef, {
            id: newTransactionRef.key,
            amount: transactionType === 'charge' ? amount : -amount,
            description,
            date: serverTimestamp(),
            type: transactionType,
            balanceAfter: newBalance,
        });

        toast({
            title: 'Success',
            description: `Wallet updated successfully. New balance: ${newBalance.toFixed(2)} JOD`,
        });

        // Update UI state
        setSearchResult(prevResult => prevResult ? {
            ...prevResult,
            wallet: {
                ...prevResult.wallet,
                walletBalance: newBalance
            }
        } : null);

        setIsActionDialogOpen(false);

    } catch (err: any) {
        console.error("Error performing wallet action:", err);
        toast({
            variant: "destructive",
            title: "Error",
            description: err.message || `Failed to ${actionType.toLowerCase()} funds.`,
        });
    }
  };

  const handleBulkAction = async (type: 'Add' | 'Deduct') => {
    if (!bulkPhoneNumbers || bulkAmount <= 0 || !bulkDescription) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please fill out all fields for the bulk operation.',
      });
      return;
    }
    setBulkLoading(true);

    const phoneNumbers = bulkPhoneNumbers.split(/[\n,]+/).map(p => p.trim()).filter(Boolean);
    if (phoneNumbers.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Phone Numbers',
        description: 'Please enter at least one valid phone number.',
      });
      setBulkLoading(false);
      return;
    }

    try {
      const driversRef = ref(db, 'users');
      const driversSnapshot = await get(driversRef);
      const driversData = driversSnapshot.exists() ? driversSnapshot.val() : {};

      const phoneToIdMap: { [phone: string]: string } = {};
      // Client-side lookup
      for (const driverId in driversData) {
        const driverPhone = driversData[driverId].phone;
        if (driverPhone) {
          phoneToIdMap[driverPhone] = driverId;
        }
      }

      let successCount = 0;
      let failureCount = 0;
      const amount = Number(bulkAmount);
      const transactionType = type === 'Add' ? 'charge' : 'deduct';
      
      const promises = phoneNumbers.map(async (phone) => {
        const driverId = phoneToIdMap[phone];
        if (!driverId) {
          failureCount++;
          console.warn(`No driver found for phone: ${phone}`);
          return;
        }

        const walletRef = ref(walletDb, `wallets/${driverId}`);
        const walletSnapshot = await get(walletRef);
        const currentBalance = walletSnapshot.exists() ? walletSnapshot.val().walletBalance : 0;
        let newBalance = currentBalance;
        let transactionAmount = amount;

        if (type === 'Add') {
          newBalance += amount;
        } else { // Deduct
          if (amount > currentBalance) {
            failureCount++;
            console.warn(`Insufficient balance for driver ${driverId} (phone: ${phone})`);
            return;
          }
          newBalance -= amount;
          transactionAmount = -amount;
        }

        const newTransactionRef = push(ref(walletDb, `walletTransactions/${driverId}`));

        const updates: { [key: string]: any } = {};
        updates[`/wallets/${driverId}/walletBalance`] = newBalance;
        updates[`/wallets/${driverId}/updatedAt`] = serverTimestamp();
        updates[`/walletTransactions/${driverId}/${newTransactionRef.key}`] = {
            id: newTransactionRef.key,
            amount: transactionAmount,
            description: bulkDescription,
            date: serverTimestamp(),
            type: transactionType,
            balanceAfter: newBalance,
        };
        
        try {
            await update(ref(walletDb), updates);
            successCount++;
        } catch (error) {
            failureCount++;
            console.error(`Failed to update wallet for driver ${driverId}:`, error);
        }
      });
      
      await Promise.all(promises);

      toast({
        title: 'Bulk Operation Complete',
        description: `Successfully updated ${successCount} wallets. Failed to update ${failureCount} wallets. Check console for details.`,
      });

    } catch (err: any) {
      console.error("Error performing bulk wallet action:", err);
      toast({
          variant: "destructive",
          title: "Bulk Action Error",
          description: err.message || `An unexpected error occurred.`,
      });
    } finally {
        setBulkLoading(false);
    }
  };


  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="max-w-xl mx-auto space-y-12">
        <div className="text-center">
            <h1 className="text-3xl font-bold mb-4">Driver Wallets</h1>
            <p className="text-muted-foreground mb-6">
            Enter a driver's phone number to find their wallet information.
            </p>
            <Button asChild variant="outline">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Home
                </Link>
            </Button>
        </div>
            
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
                            <p className="text-4xl font-bold">{searchResult.wallet.walletBalance.toFixed(2)} JOD</p>
                            {searchResult.wallet.updatedAt && (
                                <p className="text-xs text-muted-foreground mt-2">
                                    Last Updated: {new Date(searchResult.wallet.updatedAt).toLocaleString()}
                                </p>
                            )}
                        </CardContent>
                        <CardFooter className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                            <Button className="w-full" variant="outline" onClick={() => handleViewTransactions(searchResult.driver.id)}>
                                <Wallet className="mr-2 h-4 w-4" />
                                Transactions
                            </Button>
                            <Button className="w-full" variant="outline" onClick={() => handleOpenActionDialog('Add')}>
                                <PlusCircle className="mr-2 h-4 w-4 text-green-500" />
                                Add
                            </Button>
                            <Button className="w-full" variant="outline" onClick={() => handleOpenActionDialog('Deduct')}>
                                <MinusCircle className="mr-2 h-4 w-4 text-red-500" />
                                Deduct
                            </Button>
                            <Button className="w-full" variant="outline" onClick={() => handleOpenActionDialog('Transfer')}>
                                <Send className="mr-2 h-4 w-4" />
                                Transfer
                            </Button>
                        </CardFooter>
                    </Card>
                )}
            </div>
      </div>

        <Card className="mt-12">
            <CardHeader>
                <CardTitle>Bulk Wallet Operations</CardTitle>
                <CardDescription>Add or deduct funds from multiple wallets at once.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="bulk-phone-numbers">Driver Phone Numbers</Label>
                    <Textarea 
                        id="bulk-phone-numbers"
                        placeholder="Enter phone numbers, separated by commas or new lines"
                        value={bulkPhoneNumbers}
                        onChange={(e) => setBulkPhoneNumbers(e.target.value)}
                        rows={4}
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="bulk-amount">Amount (JOD)</Label>
                    <Input 
                        id="bulk-amount"
                        type="number"
                        placeholder="e.g., 10"
                        value={bulkAmount}
                        onChange={(e) => setBulkAmount(Number(e.target.value))}
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="bulk-description">Note / Description</Label>
                    <Textarea 
                        id="bulk-description"
                        placeholder="e.g., Weekly bonus"
                        value={bulkDescription}
                        onChange={(e) => setBulkDescription(e.target.value)}
                        rows={2}
                    />
                </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                <Button 
                    variant="outline" 
                    onClick={() => handleBulkAction('Add')} 
                    disabled={bulkLoading}
                >
                    {bulkLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <PlusCircle className="mr-2 h-4 w-4 text-green-500" />}
                    Add to All
                </Button>
                <Button 
                    variant="destructive"
                    onClick={() => handleBulkAction('Deduct')}
                    disabled={bulkLoading}
                >
                    {bulkLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <MinusCircle className="mr-2 h-4 w-4"/>}
                    Deduct from All
                </Button>
            </CardFooter>
        </Card>

        <Dialog open={isTransactionsOpen} onOpenChange={setIsTransactionsOpen}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Transaction History</DialogTitle>
                    <DialogDescription>
                        A list of recent transactions for {searchResult?.driver.fullName}.
                    </DialogDescription>
                </DialogHeader>
                <div className="max-h-96 overflow-y-auto">
                    {loadingTransactions ? (
                        <div className="flex justify-center items-center h-40">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : transactions.length > 0 ? (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="text-right">Balance After</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {transactions.map((tx) => (
                                    <TableRow key={tx.id}>
                                        <TableCell>{new Date(tx.date).toLocaleString()}</TableCell>
                                        <TableCell>
                                             <span className={`px-2 py-1 text-xs font-semibold rounded-full capitalize ${
                                                tx.type === 'trip_earning' ? 'bg-green-100 text-green-800' :
                                                tx.type === 'charge' ? 'bg-blue-100 text-blue-800' :
                                                tx.type === 'deduct' ? 'bg-red-100 text-red-800' :
                                                tx.type === 'transfer' ? 'bg-yellow-100 text-yellow-800' :
                                                tx.type === 'trip_fee' ? 'bg-orange-100 text-orange-800' :
                                                'bg-gray-100 text-gray-800'
                                            }`}>
                                                {tx.type.replace('_', ' ')}
                                            </span>
                                        </TableCell>
                                        <TableCell>{tx.description}</TableCell>
                                        <TableCell className={`text-right font-medium ${tx.amount > 0 ? 'text-green-600' : 'text-red-600'}`}>
                                           {tx.amount.toFixed(2)} JOD
                                        </TableCell>
                                        <TableCell className="text-right font-medium">
                                            {tx.balanceAfter?.toFixed(2) ?? 'N/A'} JOD
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    ) : (
                        <p className="text-center text-muted-foreground py-8">No transactions found.</p>
                    )}
                </div>
            </DialogContent>
        </Dialog>
        {actionType && (
            <WalletActionDialog 
                isOpen={isActionDialogOpen}
                onClose={() => setIsActionDialogOpen(false)}
                onSubmit={handleWalletAction}
                actionType={actionType}
                currentBalance={searchResult?.wallet.walletBalance || 0}
            />
        )}
    </div>
  );
}

    