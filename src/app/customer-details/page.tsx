
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { customerDb } from '@/lib/firebase-customers';
import { ref, get } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { User, Phone, Mail, Search, Hash, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

type Customer = {
  id: string;
  fullName?: string;
  phoneNumber?: string;
  email?: string;
  tripsCount?: number;
  // profilePhotoUrl might not exist in the new structure, will use fallback
};

const CustomerCard = ({ customer }: { customer: Customer }) => (
  <Link href={`/customer-details/${customer.id}`} className="block">
    <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 h-full">
      <CardHeader className="bg-muted/30">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border-2 border-primary">
            {/* Assuming no profile photo for now, can be added later */}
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
          <span>{customer.phoneNumber || 'N/A'}</span>
        </div>
        <div className="flex items-center gap-3">
          <Hash className="w-5 h-5 text-muted-foreground" />
          <span>{customer.tripsCount || 0} Trips</span>
        </div>
      </CardContent>
    </Card>
  </Link>
);

const CustomerList = ({ customers }: { customers: Customer[] }) => {
  if (customers.length === 0) {
    return <p className="text-center text-muted-foreground text-lg">No customers found.</p>;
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
    const fetchCustomersAndTrips = async () => {
      try {
        const usersRef = ref(customerDb, 'users');
        const historyTripsRef = ref(customerDb, 'historytrips');

        const [userSnapshot, tripsSnapshot] = await Promise.all([
          get(usersRef),
          get(historyTripsRef)
        ]);
        
        let customersList: Customer[] = [];
        if (userSnapshot.exists()) {
          const usersData = userSnapshot.val();
          customersList = Object.keys(usersData).map(key => ({
            id: key,
            ...usersData[key]
          }));
        } else {
            console.log("No data at 'users' path.");
        }

        if (tripsSnapshot.exists()) {
            const tripsData = tripsSnapshot.val();
            customersList = customersList.map(customer => {
                const customerTrips = tripsData[customer.id];
                const tripsCount = customerTrips ? Object.keys(customerTrips).length : 0;
                return { ...customer, tripsCount };
            });
        }
        
        setAllCustomers(customersList);

      } catch (err: any) {
        console.error("Error fetching customers: ", err);
        setError(err.message || "An unknown error occurred.");
      } finally {
        setLoading(false);
      }
    };

    fetchCustomersAndTrips();
  }, []);

  const filteredCustomers = allCustomers.filter(customer => 
    customer.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    customer.phoneNumber?.includes(searchTerm)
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
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-center flex-grow">Customer Details</h1>
        <Button asChild variant="outline">
            <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
            </Link>
        </Button>
      </div>

      <div className="mb-8 max-w-md mx-auto">
          <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
              type="text"
              placeholder="Search by phone number or name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-full border-2"
          />
          </div>
      </div>

      {searchTerm ? (
        filteredCustomers.length > 0 ? (
          <CustomerList customers={filteredCustomers} />
        ) : (
          <p className="text-center text-muted-foreground text-lg">No search results found.</p>
        )
      ) : (
        <p className="text-center text-muted-foreground text-lg pt-8">
          Enter a name or phone number to search for customers.
        </p>
      )}
    </div>
  );
}
