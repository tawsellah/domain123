
'use client';

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, User, Phone, Car, Calendar, Clock, MapPin, Hash, Sofa, XCircle, CheckCircle, Ban, ArrowRight } from "lucide-react";
import { Logo } from "@/components/logo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { tripsDb } from "@/lib/firebase-trips";
import { db } from "@/lib/firebase";
import { customerDb } from "@/lib/firebase-customers";
import { walletDb } from "@/lib/firebase-wallets";
import { pricingDb } from "@/lib/firebase-pricing";
import { ref, get, update, remove, set, push, serverTimestamp } from "firebase/database";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { AssignTripDialog } from "@/components/AssignTripDialog";
import { CancelTripDialog, type CancelTripFormData } from "@/components/CancelTripDialog";


type Passenger = {
    bookedAt: number;
    fees: number;
    fullName: string;
    gender: string;
    paymentType: string;
    phone: string;
    selectedStop: string;
    userId: string;
};

type OfferedSeatsConfig = {
    back_left: boolean | Passenger;
    back_middle: boolean | Passenger;
    back_right: boolean | Passenger;
    front_passenger: boolean | Passenger;
};

type Trip = {
    id: string;
    tripReferenceNumber: number;
    driverId: string;
    startPoint: string;
    destination: string;
    meetingPoint: string;
    dateTime: string;
    expectedArrivalTime: string;
    pricePerPassenger: number;
    status: string;
    offeredSeatsConfig: OfferedSeatsConfig;
    driver?: { fullName: string; phone: string, vehicleType?: string; };
    passengers?: ({ seat: string } & Passenger)[];
};

const DetailItem = ({ icon, label, value, href }: { icon: React.ReactNode, label: string, value: string | number | undefined | null, href?: string }) => {
    const content = href ? <Link href={href} className="text-primary hover:underline">{value}</Link> : <p className="font-medium">{value || 'N/A'}</p>;
    return (
        <div className="flex items-start gap-4">
            <div className="text-muted-foreground mt-1">{icon}</div>
            <div>
                <p className="text-sm text-muted-foreground">{label}</p>
                {content}
            </div>
        </div>
    );
};

const TripResultCard = ({ trip, onActionComplete }: { trip: Trip; onActionComplete: () => void; }) => {
    const { toast } = useToast();
    const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
    const [isCancelTripDialogOpen, setIsCancelTripDialogOpen] = useState(false);
    const [selectedPassenger, setSelectedPassenger] = useState<{ seat: string, passenger: Passenger } | null>(null);

    const handleCancelBooking = async (seat: string) => {
        try {
            const passenger = trip.passengers?.find(p => p.seat === seat);
            if (!passenger) {
                throw new Error("Passenger not found for the selected seat.");
            }

            // --- Commission Refund Logic for single passenger ---
            let commissionToRefund = 0;
            const allTransactionsSnapshot = await get(ref(walletDb, `walletTransactions/${trip.driverId}`));
            if (allTransactionsSnapshot.exists()) {
                const transactions = allTransactionsSnapshot.val();
                for (const txId in transactions) {
                    const tx = transactions[txId];
                    if (tx.tripId === trip.id && tx.type === 'trip_fee') {
                        const originalCommission = Math.abs(tx.amount);
                        const numSeats = Object.keys(trip.offeredSeatsConfig).length || 4;
                        if (numSeats > 0) {
                             commissionToRefund = originalCommission / numSeats;
                        }
                        break; 
                    }
                }
            }
            
            if (commissionToRefund > 0) {
                 const walletRef = ref(walletDb, `wallets/${trip.driverId}`);
                 const walletSnapshot = await get(walletRef);
                 const currentBalance = walletSnapshot.exists() ? walletSnapshot.val().walletBalance : 0;
                 const newBalance = currentBalance + commissionToRefund;
                 
                 await update(walletRef, { 
                     walletBalance: newBalance,
                     updatedAt: serverTimestamp()
                 });

                 const newTransactionRef = push(ref(walletDb, `walletTransactions/${trip.driverId}`));
                 await set(newTransactionRef, {
                     id: newTransactionRef.key,
                     amount: commissionToRefund,
                     date: serverTimestamp(),
                     description: `Commission refund for canceled passenger on trip #${trip.tripReferenceNumber}`,
                     type: 'charge', 
                     tripId: trip.id,
                     balanceAfter: newBalance,
                 });
                 
                 toast({
                    title: "Passenger Commission Refunded",
                    description: `Refunded ${commissionToRefund.toFixed(2)} JOD to driver's wallet for the canceled booking.`
                 });
            } else {
                 toast({
                    variant: 'destructive',
                    title: 'Refund Warning',
                    description: 'Could not calculate or find original commission to refund for this passenger.',
                });
            }

            const tripRef = ref(tripsDb, `currentTrips/${trip.id}/offeredSeatsConfig/${seat}`);
            await set(tripRef, true);
            toast({ title: "Success", description: "Booking has been cancelled." });
            onActionComplete();
        } catch (error: any) {
            console.error("Failed to cancel booking:", error);
            toast({ variant: "destructive", title: "Error", description: error.message || "Could not cancel booking." });
        }
    };

    const handleTripStatusChange = async (newStatus: 'completed' | 'cancelled', cancellationData?: CancelTripFormData) => {
        try {
            const currentTripRef = ref(tripsDb, `currentTrips/${trip.id}`);
            
            const tripSnapshot = await get(currentTripRef);
            if (tripSnapshot.exists()) {
                const tripData = tripSnapshot.val();
                
                if (newStatus === 'cancelled' && cancellationData?.cancellationType === 'with_compensation') {
                    // --- Commission Refund Logic ---
                    const allTransactionsSnapshot = await get(ref(walletDb, `walletTransactions/${trip.driverId}`));
                    
                    let originalCommission = 0;
                    let alreadyRefunded = 0;

                    if (allTransactionsSnapshot.exists()) {
                        const transactions = allTransactionsSnapshot.val();
                        // Find the original commission and sum previous refunds
                        for (const txId in transactions) {
                            const tx = transactions[txId];
                            if (tx.tripId === trip.id) {
                                if (tx.type === 'trip_fee') {
                                    originalCommission = Math.abs(tx.amount);
                                } else if (tx.type === 'charge' && tx.description?.includes('Commission refund')) {
                                    alreadyRefunded += tx.amount;
                                }
                            }
                        }
                    }
                    
                    const commissionToRefund = originalCommission - alreadyRefunded;

                    if (commissionToRefund > 0) {
                        const walletRef = ref(walletDb, `wallets/${trip.driverId}`);
                        const walletSnapshot = await get(walletRef);
                        const currentBalance = walletSnapshot.exists() ? walletSnapshot.val().walletBalance : 0;
                        const newBalance = currentBalance + commissionToRefund;

                        await update(walletRef, { 
                            walletBalance: newBalance,
                            updatedAt: serverTimestamp()
                        });

                        const newTransactionRef = push(ref(walletDb, `walletTransactions/${trip.driverId}`));
                        await set(newTransactionRef, {
                            id: newTransactionRef.key,
                            amount: commissionToRefund,
                            date: serverTimestamp(),
                            description: `Commission refund for cancelled trip #${trip.tripReferenceNumber}`,
                            type: 'charge', // 'charge' credits the wallet
                            tripId: trip.id,
                            balanceAfter: newBalance,
                        });

                        toast({
                            title: "Commission Refunded",
                            description: `Refunded remaining ${commissionToRefund.toFixed(2)} JOD to driver's wallet.`
                        });
                    } else if (originalCommission > 0) {
                         toast({
                            title: 'Refund Complete',
                            description: 'The full commission for this trip has already been refunded.',
                        });
                    }
                     else {
                        console.warn(`Could not find original commission transaction for trip ${trip.id} to refund.`);
                        toast({
                            variant: 'destructive',
                            title: 'Refund Warning',
                            description: 'Could not find the original commission transaction to refund.',
                        });
                    }
                    tripData.cancellationReason = cancellationData.reason;
                    tripData.cancellationType = cancellationData.cancellationType;
                } else if (newStatus === 'cancelled') {
                     tripData.cancellationType = cancellationData?.cancellationType;
                     if(cancellationData?.reason) {
                        tripData.cancellationReason = cancellationData.reason;
                     }
                }

                tripData.status = newStatus;

                const updates: { [key: string]: any } = {};
                updates[`/currentTrips/${trip.id}`] = null; // Remove from current
                updates[`/finishedTrips/${trip.id}`] = tripData; // Add to finished

                await update(ref(tripsDb), updates);

                toast({ title: "Success", description: `Trip has been marked as ${newStatus}.` });
                onActionComplete();
            } else {
                 toast({ variant: "destructive", title: "Error", description: "Trip not found in current trips." });
            }
        } catch (error: any) {
            console.error(`Failed to mark trip as ${newStatus}:`, error);
            toast({ variant: "destructive", title: "Error", description: `Could not mark trip as ${newStatus}.` });
        } finally {
            setIsCancelTripDialogOpen(false);
        }
    };
    
    const handleOpenAssignDialog = (pax: { seat: string } & Passenger) => {
        setSelectedPassenger({ seat: pax.seat, passenger: pax });
        setIsAssignDialogOpen(true);
    };

    const handleAssignTrip = async ({ newTripRefNumber }: { newTripRefNumber: string }) => {
        if (!selectedPassenger) return;

        try {
            // --- Commission Refund Logic for single passenger ---
            let commissionToRefund = 0;
            const allTransactionsSnapshot = await get(ref(walletDb, `walletTransactions/${trip.driverId}`));
             if (allTransactionsSnapshot.exists()) {
                const transactions = allTransactionsSnapshot.val();
                for (const txId in transactions) {
                    const tx = transactions[txId];
                    if (tx.tripId === trip.id && tx.type === 'trip_fee') {
                        const originalCommission = Math.abs(tx.amount);
                        const numSeats = Object.keys(trip.offeredSeatsConfig).length || 4;
                         if (numSeats > 0) {
                             commissionToRefund = originalCommission / numSeats;
                        }
                        break; 
                    }
                }
            }
            
            if (commissionToRefund > 0) {
                 const walletRef = ref(walletDb, `wallets/${trip.driverId}`);
                 const walletSnapshot = await get(walletRef);
                 const currentBalance = walletSnapshot.exists() ? walletSnapshot.val().walletBalance : 0;
                 const newBalance = currentBalance + commissionToRefund;
                 
                 await update(walletRef, { 
                     walletBalance: newBalance,
                     updatedAt: serverTimestamp()
                 });

                 const newTransactionRef = push(ref(walletDb, `walletTransactions/${trip.driverId}`));
                 await set(newTransactionRef, {
                     id: newTransactionRef.key,
                     amount: commissionToRefund,
                     date: serverTimestamp(),
                     description: `Commission refund for transferred passenger on trip #${trip.tripReferenceNumber}`,
                     type: 'charge', 
                     tripId: trip.id,
                     balanceAfter: newBalance,
                 });
                 
                 toast({
                    title: "Passenger Commission Refunded",
                    description: `Refunded ${commissionToRefund.toFixed(2)} JOD to driver's wallet for the transferred booking.`
                 });
            } else {
                 toast({
                    variant: 'destructive',
                    title: 'Refund Warning',
                    description: 'Could not calculate or find original commission to refund for this passenger.',
                });
            }

            // TODO: Implement the logic to assign the passenger to the new trip.
            // This is a placeholder for now.
            console.log(`Assigning passenger ${selectedPassenger?.passenger.fullName} to trip ${newTripRefNumber}`);
            toast({
                title: "Feature in progress",
                description: `Would assign passenger to trip #${newTripRefNumber}. Full logic not yet implemented.`,
            });
            setIsAssignDialogOpen(false);
            
        } catch (error: any) {
            console.error("Failed to assign trip:", error);
            toast({ variant: "destructive", title: "Error", description: error.message || "Could not assign trip." });
        }
    };

    return (
    <Card className="shadow-lg">
        <CardHeader>
            <CardTitle className="flex items-center justify-between">
                <span>Trip Details</span>
                 <span className={`px-3 py-1 text-sm font-semibold rounded-full capitalize ${
                    trip.status === 'completed' ? 'bg-green-100 text-green-800' :
                    trip.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                    trip.status === 'upcoming' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-800'
                }`}>
                    {trip.status}
                </span>
            </CardTitle>
            <CardDescription>Reference #{trip.tripReferenceNumber}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
            <div>
                 <h3 className="text-lg font-semibold mb-4 border-b pb-2">Trip Information</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <DetailItem icon={<MapPin />} label="From" value={trip.startPoint} />
                    <DetailItem icon={<MapPin />} label="To" value={trip.destination} />
                    <DetailItem icon={<MapPin />} label="Meeting Point" value={trip.meetingPoint} />
                    <DetailItem icon={<Calendar />} label="Departure Time" value={new Date(trip.dateTime).toLocaleString()} />
                    <DetailItem icon={<Clock />} label="Expected Arrival" value={trip.expectedArrivalTime} />
                    <DetailItem icon={<Hash />} label="Price per Seat" value={`${trip.pricePerPassenger} JOD`} />
                 </div>
            </div>

             <div>
                 <h3 className="text-lg font-semibold mb-4 border-b pb-2">Driver Details</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <DetailItem icon={<User />} label="Driver Name" value={trip.driver?.fullName} href={`/driver-details/${trip.driverId}`} />
                    <DetailItem icon={<Phone />} label="Driver Phone" value={trip.driver?.phone} />
                 </div>
            </div>

            <div>
                <h3 className="text-lg font-semibold mb-4 border-b pb-2">Passengers & Seats</h3>
                <div className="space-y-4">
                    {trip.passengers && trip.passengers.length > 0 ? (
                        trip.passengers.map(pax => (
                             <Card key={pax.userId} className="bg-muted/30">
                                <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 flex-grow">
                                        <DetailItem icon={<Sofa/>} label="Seat" value={pax.seat.replace(/_/g, ' ')} />
                                        <DetailItem icon={<User/>} label="Name" value={pax.fullName} href={`/customer-details/${pax.userId}`}/>
                                        <DetailItem icon={<Phone/>} label="Phone" value={pax.phone} />
                                    </div>
                                    {trip.status === 'upcoming' && (
                                    <div className="flex gap-2">
                                        <AlertDialog>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="outline" size="sm" className="bg-red-100 text-red-700 hover:bg-red-200">
                                                    <XCircle className="mr-2 h-4 w-4" />
                                                    Cancel Booking
                                                </Button>
                                            </AlertDialogTrigger>
                                            <AlertDialogContent>
                                                <AlertDialogHeader>
                                                    <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                    <AlertDialogDescription>
                                                        This will cancel the booking for {pax.fullName} on the {pax.seat.replace(/_/g, ' ')} seat. This action cannot be undone.
                                                    </AlertDialogDescription>
                                                </AlertDialogHeader>
                                                <AlertDialogFooter>
                                                    <AlertDialogCancel>Back</AlertDialogCancel>
                                                    <AlertDialogAction onClick={() => handleCancelBooking(pax.seat)} className="bg-destructive hover:bg-destructive/90">
                                                        Confirm Cancellation
                                                    </AlertDialogAction>
                                                </AlertDialogFooter>
                                            </AlertDialogContent>
                                        </AlertDialog>
                                        <Button variant="outline" size="sm" onClick={() => handleOpenAssignDialog(pax)}>
                                            <ArrowRight className="mr-2 h-4 w-4" />
                                            Assign to Trip
                                        </Button>
                                    </div>
                                    )}
                                </CardContent>
                             </Card>
                        ))
                    ) : (
                        <p className="text-muted-foreground">No passengers on this trip.</p>
                    )}
                    <div className="pt-4">
                        <p className="font-medium text-sm mb-2">Available Seats:</p>
                        <div className="flex gap-2 flex-wrap">
                            {Object.entries(trip.offeredSeatsConfig).map(([seat, status]) => (
                                status === true && (
                                    <span key={seat} className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full capitalize">
                                        {seat.replace(/_/g, ' ')}
                                    </span>
                                )
                            ))}
                            {Object.values(trip.offeredSeatsConfig).every(s => s !== true) && <p className="text-xs text-muted-foreground">No available seats.</p>}
                        </div>
                    </div>
                </div>
            </div>
        </CardContent>
         {trip.status === 'upcoming' && (
            <CardFooter className="bg-muted/20 p-4 border-t flex justify-end gap-2">
                 <Button variant="destructive" onClick={() => setIsCancelTripDialogOpen(true)}>
                    <Ban className="mr-2 h-4 w-4" />
                    Cancel Trip
                </Button>
                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="secondary" className="bg-green-100 text-green-800 hover:bg-green-200">
                            <CheckCircle className="mr-2 h-4 w-4" />
                            Finish Trip
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                            <AlertDialogDescription>This will mark the trip as completed. This action moves the trip to 'finishedTrips' and cannot be undone.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Back</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleTripStatusChange('completed')} className="bg-primary hover:bg-primary/90">
                                Confirm Completion
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardFooter>
        )}
        {selectedPassenger && (
            <AssignTripDialog
                isOpen={isAssignDialogOpen}
                onClose={() => setIsAssignDialogOpen(false)}
                onSubmit={handleAssignTrip}
                passengerName={selectedPassenger.passenger.fullName}
            />
        )}
        <CancelTripDialog
            isOpen={isCancelTripDialogOpen}
            onClose={() => setIsCancelTripDialogOpen(false)}
            onSubmit={(data) => handleTripStatusChange('cancelled', data)}
        />
    </Card>
)};

export default function Home() {
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [tripResults, setTripResults] = useState<Trip[] | null>(null);
    const [notFound, setNotFound] = useState(false);
    const { toast } = useToast();

    const handleSearch = async () => {
        if (!searchTerm.trim()) {
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Please enter a trip number or phone number to search.',
            });
            return;
        }

        setLoading(true);
        setTripResults(null);
        setNotFound(false);

        try {
            const [
                currentTripsSnap,
                finishedTripsSnap,
                driversSnap,
            ] = await Promise.all([
                get(ref(tripsDb, 'currentTrips')),
                get(ref(tripsDb, 'finishedTrips')),
                get(ref(db, 'users')),
            ]);
            
            const allTrips = { ...currentTripsSnap.val(), ...finishedTripsSnap.val() };
            const driversData = driversSnap.val() || {};

            const foundTrips: Trip[] = [];
            
            // Client-side filtering
            for (const tripId in allTrips) {
                const trip = allTrips[tripId];
                let tripMatched = false;
                
                // Search by trip reference number
                if (trip.tripReferenceNumber?.toString() === searchTerm) {
                    tripMatched = true;
                }

                // Search by passenger phone number
                if (!tripMatched && trip.offeredSeatsConfig) {
                    for (const seat in trip.offeredSeatsConfig) {
                        const passenger = trip.offeredSeatsConfig[seat];
                        if (typeof passenger === 'object' && passenger.phone === searchTerm) {
                            tripMatched = true;
                            break;
                        }
                    }
                }
                
                if (tripMatched) {
                    const driver = driversData[trip.driverId];
                    const processedTrip: Trip = {
                        ...trip,
                        id: tripId,
                        driver: {
                            fullName: driver?.fullName || "N/A",
                            phone: driver?.phone || "N/A",
                            vehicleType: driver?.vehicleType
                        },
                        passengers: []
                    };
                    
                    const passengers: ({ seat: string } & Passenger)[] = [];
                    if (trip.offeredSeatsConfig) {
                        for (const seat in trip.offeredSeatsConfig) {
                            const passenger = trip.offeredSeatsConfig[seat as keyof OfferedSeatsConfig];
                            if (typeof passenger === 'object') {
                                passengers.push({ seat, ...passenger });
                            }
                        }
                    }
                    processedTrip.passengers = passengers;
                    foundTrips.push(processedTrip);
                }
            }

            if (foundTrips.length > 0) {
                setTripResults(foundTrips);
            } else {
                setNotFound(true);
            }

        } catch (error: any) {
            console.error("Search error:", error);
            toast({
                variant: 'destructive',
                title: 'Search Failed',
                description: error.message || "An unexpected error occurred.",
            });
        } finally {
            setLoading(false);
        }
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
            <Button onClick={handleSearch} disabled={loading} className="absolute right-2 top-1/2 -translate-y-1/2 h-auto px-8 py-3 rounded-full text-base font-medium shadow-sm hover:shadow-md transition-shadow">
              {loading ? "Searching..." : "Search"}
            </Button>
          </div>
        </div>

        <div className="max-w-4xl mx-auto mt-12 space-y-8">
            {loading && (
                 <Card>
                    <CardHeader><Skeleton className="h-8 w-1/2" /></CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-6 w-2/3" />
                    </CardContent>
                </Card>
            )}
            {notFound && (
                <p className="text-center text-muted-foreground py-8">No trip found matching your search term.</p>
            )}
            {tripResults && tripResults.map(trip => (
                <TripResultCard key={trip.id} trip={trip} onActionComplete={handleSearch} />
            ))}
        </div>
      </main>
    </div>
  );
}
