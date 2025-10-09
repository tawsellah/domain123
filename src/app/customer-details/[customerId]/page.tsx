
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { customerDb } from '@/lib/firebase-customers';
import { ref, get, update } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { User, Mail, Phone, Calendar, ArrowLeft, Hash, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { EditCustomerForm, type CustomerFormData } from '@/components/EditCustomerForm';

type Customer = {
  id: string;
  fullName?: string;
  email?: string;
  phoneNumber?: string;
  createdAt?: number;
  gender?: string;
};

type Trip = {
  id: string;
  arrivalCityValue?: string;
  departureCityValue?: string;
  bookedAt?: number;
  driverId?: string;
  driverNameSnapshot?: string;
  paymentType?: string;
  status?: string;
  tripDateTime?: string;
  tripPrice?: number;
  tripReferenceNumber?: number;
};

const DetailItem = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number | undefined | null }) => (
    <div className="flex items-start gap-4">
        <div className="text-muted-foreground mt-1">{icon}</div>
        <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="font-medium">{value || 'N/A'}</p>
        </div>
    </div>
);

export default function CustomerDetailPage({ params }: { params: { customerId: string } }) {
    const [customer, setCustomer] = useState<Customer | null>(null);
    const [trips, setTrips] = useState<Trip[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const router = useRouter();
    const { toast } = useToast();
    const customerId = params.customerId as string;

    const fetchCustomerDetails = async () => {
        if (!customerId) return;
        setLoading(true);
        try {
            const customerRef = ref(customerDb, `users/${customerId}`);
            const tripsRef = ref(customerDb, `historytrips/${customerId}`);

            const [customerSnapshot, tripsSnapshot] = await Promise.all([
                get(customerRef),
                get(tripsRef)
            ]);

            if (customerSnapshot.exists()) {
                setCustomer({ id: customerSnapshot.key, ...customerSnapshot.val() });
            } else {
                setError('Customer not found.');
            }

            if (tripsSnapshot.exists()) {
                const tripsData = tripsSnapshot.val();
                const tripsList: Trip[] = Object.keys(tripsData).map(key => ({
                    id: key,
                    ...tripsData[key]
                })).sort((a, b) => (b.bookedAt ?? 0) - (a.bookedAt ?? 0));
                setTrips(tripsList);
            }

        } catch (err: any) {
            setError(err.message || 'Failed to fetch customer details.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCustomerDetails();
    }, [customerId]);

    const handleUpdateCustomer = async (data: CustomerFormData) => {
        if (!customerId) return;
        try {
            const customerRef = ref(customerDb, `users/${customerId}`);
            await update(customerRef, data);
            
            toast({
                title: 'Success',
                description: 'Customer details updated successfully.',
            });
            setIsEditDialogOpen(false);
            await fetchCustomerDetails(); // Refetch data to show updates
        } catch (err: any) {
            console.error(err);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: err.message || 'Failed to update customer details.',
            });
        }
    };


    if (loading) {
        return (
            <div className="container mx-auto p-4 md:p-8">
                <div className="h-10 w-24 bg-muted rounded mb-6"></div>
                <Card className="animate-pulse">
                    <CardHeader>
                        <div className="flex items-center gap-6">
                            <div className="w-24 h-24 bg-muted rounded-full"></div>
                            <div className="space-y-3">
                                <div className="h-8 w-56 bg-muted rounded"></div>
                                <div className="h-5 w-48 bg-muted rounded"></div>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="mt-6">
                         <div className="h-6 w-40 bg-muted rounded mb-4"></div>
                         <div className="h-40 w-full bg-muted rounded"></div>
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    if (error) {
        return (
            <div className="container mx-auto p-4 text-center">
                <Button asChild variant="ghost" className="mb-4">
                    <Link href="/">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
                    </Link>
                </Button>
                <h1 className="text-3xl font-bold mb-8 text-destructive">Error</h1>
                <p className="text-destructive-foreground bg-destructive p-4 rounded-md">{error}</p>
            </div>
        );
    }

    if (!customer) {
        return (
             <div className="container mx-auto p-4 text-center">
                 <Button asChild variant="ghost" className="mb-4">
                    <Link href="/">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
                    </Link>
                </Button>
                <p>Customer data not found.</p>
            </div>
        );
    }

    return (
        <div className="bg-muted/40 min-h-screen">
            <div className="container mx-auto p-4 md:p-8">
                <Button asChild variant="ghost" className="mb-6">
                    <Link href="/">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Home
                    </Link>
                </Button>

                <Card className="overflow-hidden shadow-xl mb-8">
                    <CardHeader className="bg-background border-b p-6">
                        <div className="flex flex-col md:flex-row items-start gap-6 text-center md:text-left">
                             <Avatar className="h-24 w-24 border-4 border-primary shadow-md">
                                <AvatarFallback><User size={48}/></AvatarFallback>
                            </Avatar>
                            <div className="flex-grow">
                                <CardTitle className="text-3xl font-bold">{customer.fullName}</CardTitle>
                                <CardDescription className="text-lg text-muted-foreground">{customer.email}</CardDescription>
                            </div>
                            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="lg">
                                        <Pencil className="mr-2 h-4 w-4" /> Edit
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-[425px]">
                                    <DialogHeader>
                                        <DialogTitle>Edit Customer Details</DialogTitle>
                                    </DialogHeader>
                                    {customer && <EditCustomerForm customer={customer} onSubmit={handleUpdateCustomer} />}
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
                        <DetailItem icon={<User />} label="Full Name" value={customer.fullName} />
                        <DetailItem icon={<Mail />} label="Email" value={customer.email} />
                        <DetailItem icon={<Phone />} label="Phone Number" value={customer.phoneNumber} />
                        <DetailItem icon={<User />} label="Gender" value={customer.gender} />
                        <DetailItem icon={<Calendar />} label="Created At" value={customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : 'N/A'} />
                    </CardContent>
                </Card>

                <Card className="overflow-hidden shadow-xl">
                    <CardHeader>
                        <CardTitle>Trip History</CardTitle>
                        <CardDescription>A list of all trips taken by the customer.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {trips.length > 0 ? (
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Trip Ref #</TableHead>
                                        <TableHead>From</TableHead>
                                        <TableHead>To</TableHead>
                                        <TableHead>Trip Date</TableHead>
                                        <TableHead>Price</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Driver</TableHead>
                                        <TableHead>Payment Method</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {trips.map((trip) => (
                                        <TableRow key={trip.id}>
                                             <TableCell>
                                                {trip.tripReferenceNumber ? (
                                                <Link href={`/?tripRef=${trip.tripReferenceNumber}`} className="text-primary hover:underline">
                                                    {trip.tripReferenceNumber}
                                                </Link>
                                                ) : 'N/A'}
                                            </TableCell>
                                            <TableCell>{trip.departureCityValue}</TableCell>
                                            <TableCell>{trip.arrivalCityValue}</TableCell>
                                            <TableCell>{trip.tripDateTime ? new Date(trip.tripDateTime).toLocaleString() : 'N/A'}</TableCell>
                                            <TableCell>{trip.tripPrice ? `${trip.tripPrice.toFixed(2)} JOD` : 'N/A'}</TableCell>
                                            <TableCell>
                                                <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                                                    trip.status === 'booked' ? 'bg-green-100 text-green-800' :
                                                    trip.status === 'system-cancelled' ? 'bg-red-100 text-red-800' :
                                                    trip.status === 'user-cancelled' ? 'bg-yellow-100 text-yellow-800' :
                                                    'bg-gray-100 text-gray-800'
                                                }`}>
                                                    {trip.status}
                                                </span>
                                            </TableCell>
                                            <TableCell>
                                                {trip.driverId ? (
                                                <Link href={`/driver-details/${trip.driverId}`} className="text-primary hover:underline">
                                                    {trip.driverNameSnapshot}
                                                </Link>
                                                ) : (
                                                    trip.driverNameSnapshot || 'N/A'
                                                )}
                                            </TableCell>
                                            <TableCell>{trip.paymentType}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        ) : (
                            <p className="text-center text-muted-foreground py-8">No recorded trips for this customer.</p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
