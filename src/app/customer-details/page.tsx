
'use client';

import { useState, useEffect } from 'react';
import { customerDb } from '@/lib/firebase-customers';
import { ref, get } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { User, Phone, Mail, Search, Wallet, Hash } from 'lucide-react';
import { Input } from '@/components/ui/input';

type Customer = {
  id: string;
  fullName?: string;
  phone?: string;
  email?: string;
  walletBalance?: number;
  tripsCount?: number;
  profilePhotoUrl?: string; // Assuming a profile photo URL might exist
};

const CustomerCard = ({ customer }: { customer: Customer }) => (
  <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
    <CardHeader className="bg-muted/30">
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16 border-2 border-primary">
          <AvatarImage src={customer.profilePhotoUrl} alt={customer.fullName} />
          <AvatarFallback><User /></AvatarFallback>
        </Avatar>
        <div>
          <CardTitle className="text-xl">{customer.fullName || 'N/A'}</CardTitle>
          <CardDescription className="text-sm text-muted-foreground">{customer.email || 'N/A'}</CardDescription>
        </div>
      </div>
    </CardHeader>
    <CardContent className="p-6 space-y-4 text-sm">
      <div className="flex items-center gap-3">
        <Phone className="w-5 h-5 text-muted-foreground" />
        <span>{customer.phone || 'N/A'}</span>
      </div>
      <div className="flex items-center gap-3">
        <Hash className="w-5 h-5 text-muted-foreground" />
        <span>{customer.tripsCount || 0} Trips</span>
      </div>
      <div className="flex items-center gap-3">
        <Wallet className="w-5 h-5 text-muted-foreground" />
        <span>${customer.walletBalance?.toFixed(2) || '0.00'}</span>
      </div>
    </CardContent>
  </Card>
);

const CustomerList = ({ customers }: { customers: Customer[] }) => {
  if (customers.length === 0) {
    return <p className="text-center text-muted-foreground text-lg">لم يتم العثور على عملاء.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {customers.map(customer => (
        <CustomerCard key={customer.id} customer={customer} />
      ))}
    </div>
  );
};

export default function CustomerDetailsPage() {
  const [allCustomers, setAllCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        // Assuming customers are stored under a 'customers' or 'users' path
        const customersRef = ref(customerDb, 'customers'); 
        const snapshot = await get(customersRef);
        
        if (snapshot.exists()) {
          const customersData = snapshot.val();
          const customersList = Object.keys(customersData).map(key => ({
            id: key,
            ...customersData[key]
          }));
          setAllCustomers(customersList);
        } else {
          // If 'customers' path doesn't exist, try 'users' path
          const usersRef = ref(customerDb, 'users');
          const userSnapshot = await get(usersRef);
          if (userSnapshot.exists()) {
            const usersData = userSnapshot.val();
            const usersList = Object.keys(usersData).map(key => ({
              id: key,
              ...usersData[key]
            }));
            setAllCustomers(usersList);
          } else {
            setAllCustomers([]);
            console.log("No data at 'customers' or 'users' path.");
          }
        }

      } catch (err: any) {
        console.error("Error fetching customers: ", err);
        setError(err.message || "An unknown error occurred.");
      } finally {
        setLoading(false);
      }
    };

    fetchCustomers();
  }, []);

  const filteredCustomers = allCustomers.filter(customer => 
    customer.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    customer.phone?.includes(searchTerm)
  );

  if (loading) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-8 text-center">Customer Details</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-muted rounded-full"></div>
                  <div className="space-y-2">
                    <div className="h-6 w-40 bg-muted rounded"></div>
                    <div className="h-4 w-32 bg-muted rounded"></div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 pt-6">
                 <div className="h-4 w-full bg-muted rounded"></div>
                 <div className="h-4 w-full bg-muted rounded"></div>
                 <div className="h-4 w-full bg-muted rounded"></div>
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
      <h1 className="text-3xl font-bold mb-8 text-center">Customer Details</h1>
      
      <div className="mb-8 max-w-md mx-auto">
          <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
              type="text"
              placeholder="ابحث بواسطة رقم الهاتف أو الاسم..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-full border-2"
          />
          </div>
      </div>

      {filteredCustomers.length === 0 && searchTerm ? (
          <p className="text-center text-muted-foreground text-lg">لم يتم العثور على نتائج للبحث.</p>
      ) : filteredCustomers.length === 0 ? (
          <p className="text-center text-muted-foreground text-lg">لا يوجد عملاء حاليا.</p>
      ) : (
          <CustomerList customers={filteredCustomers} />
      )}
    </div>
  );
}
