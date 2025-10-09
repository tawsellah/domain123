

'use client';

import { useState, useEffect } from "react";
import { useSearchParams } from 'next/navigation';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, User, Phone, Car, Calendar, Clock, MapPin, Hash, Sofa, XCircle, CheckCircle, Ban, ArrowRight, BookOpen } from "lucide-react";
import { Logo } from "@/components/logo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { tripsDb } from "@/lib/firebase-trips";
import { db } from "@/lib/firebase";
import { customerDb } from "@/lib/firebase-customers";
import { walletDb } from "@/lib/firebase-wallets";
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
import { AssignTripDialog, type AssignTripFormData } from "@/components/AssignTripDialog";
import { CancelTripDialog, type CancelTripFormData } from "@/components/CancelTripDialog";
import { CancelBookingDialog, type CancelBookingFormData } from "@/components/CancelBookingDialog";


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

type TripHistoryEntry = {
    timestamp: number;
    action: string;
    note: string;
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
    history?: { [key: string]: TripHistoryEntry };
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
    const [suggestedTrips, setSuggestedTrips] = useState<Trip[]>([]);
    const [isCancelTripDialogOpen, setIsCancelTripDialogOpen] = useState(false);
    const [isCancelBookingDialogOpen, setIsCancelBookingDialogOpen] = useState(false);
    const [selectedPassenger, setSelectedPassenger] = useState<{ seat: string, passenger: Passenger } | null>(null);

    const addHistoryEntry = async (action: string, note: string) => {
        const historyRef = ref(tripsDb, `currentTrips/${trip.id}/history`);
        const newHistoryEntryRef = push(historyRef);
        await set(newHistoryEntryRef, {
            timestamp: serverTimestamp(),
            action,
            note,
        });
    };

    const handleCancelBooking = async ({ note }: CancelBookingFormData) => {
        if (!selectedPassenger) return;
        const { seat } = selectedPassenger;
        try {
            await addHistoryEntry('Passenger Booking Cancelled', `Seat: ${seat.replace(/_/g, ' ')} - Note: ${note}`);
            const tripRef = ref(tripsDb, `currentTrips/${trip.id}/offeredSeatsConfig/${seat}`);
            await set(tripRef, true);
            toast({ title: "Success", description: "Booking has been cancelled." });
            onActionComplete();
        } catch (error: any) {
            console.error("Failed to cancel booking:", error);
            toast({ variant: "destructive", title: "Error", description: error.message || "Could not cancel booking." });
        } finally {
            setIsCancelBookingDialogOpen(false);
        }
    };

    const handleTripStatusChange = async (newStatus: 'completed' | 'cancelled', cancellationData?: CancelTripFormData) => {
        try {
            const currentTripRef = ref(tripsDb, `currentTrips/${trip.id}`);
            
            const tripSnapshot = await get(currentTripRef);
            if (tripSnapshot.exists()) {
                const tripData = tripSnapshot.val();

                const historyRef = ref(tripsDb, `currentTrips/${trip.id}/history`);
                const newHistoryEntryRef = push(historyRef);
                
                 if (newStatus === 'cancelled') {
                    tripData.cancellationType = cancellationData?.cancellationType;
                    const reason = cancellationData?.reason || 'Cancelled without a specified reason.';
                    tripData.cancellationReason = reason;

                    await set(newHistoryEntryRef, {
                        timestamp: serverTimestamp(),
                        action: `Trip Cancelled (${cancellationData?.cancellationType})`,
                        note: reason,
                    });

                    if (cancellationData?.cancellationType === 'with_compensation') {
                        const allTransactionsSnapshot = await get(ref(walletDb, `walletTransactions/${trip.driverId}`));
                        let originalCommission = 0;
                        let alreadyRefunded = 0;

                        if (allTransactionsSnapshot.exists()) {
                            const transactions = allTransactionsSnapshot.val();
                            for (const txId in transactions) {
                                const tx = transactions[txId];
                                if (tx.tripId === trip.id) {
                                    if (tx.type === 'trip_fee') {
                                        originalCommission = Math.abs(tx.amount);
                                    } else if (tx.type === 'charge' && tx.description?.includes('refund')) {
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
                                type: 'charge',
                                tripId: trip.id,
                                balanceAfter: newBalance,
                            });
                            toast({
                                title: "Commission Refunded",
                                description: `Refunded remaining ${commissionToRefund.toFixed(2)} JOD to driver's wallet.`
                            });
                        }
                    }
                } else if (newStatus === 'completed') {
                    await set(newHistoryEntryRef, {
                        timestamp: serverTimestamp(),
                        action: 'Trip Completed',
                        note: 'Trip marked as completed by operator.',
                    });

                    const availableSeats = Object.values(tripData.offeredSeatsConfig).filter(s => s === true).length;
                    
                    if (availableSeats > 0) {
                        const allTransactionsSnapshot = await get(ref(walletDb, `walletTransactions/${trip.driverId}`));
                        let originalCommission = 0;
                        
                        if (allTransactionsSnapshot.exists()) {
                            const transactions = allTransactionsSnapshot.val();
                            for (const txId in transactions) {
                                const tx = transactions[txId];
                                if (tx.tripId === trip.id && tx.type === 'trip_fee') {
                                    originalCommission = Math.abs(tx.amount);
                                    break;
                                }
                            }
                        }

                        if (originalCommission > 0) {
                            const totalSeats = Object.keys(tripData.offeredSeatsConfig).length || 4;
                            const refundForUnbooked = (originalCommission / totalSeats) * availableSeats;
                            
                            if (refundForUnbooked > 0) {
                                const walletRef = ref(walletDb, `wallets/${trip.driverId}`);
                                const walletSnapshot = await get(walletRef);
                                const currentBalance = walletSnapshot.exists() ? walletSnapshot.val().walletBalance : 0;
                                const newBalance = currentBalance + refundForUnbooked;
                                
                                await update(walletRef, {
                                    walletBalance: newBalance,
                                    updatedAt: serverTimestamp()
                                });

                                const newTransactionRef = push(ref(walletDb, `walletTransactions/${trip.driverId}`));
                                await set(newTransactionRef, {
                                    id: newTransactionRef.key,
                                    amount: refundForUnbooked,
                                    date: serverTimestamp(),
                                    description: `Refund for ${availableSeats} unbooked seat(s) on trip #${trip.tripReferenceNumber}`,
                                    type: 'charge',
                                    tripId: trip.id,
                                    balanceAfter: newBalance,
                                });
                                toast({
                                    title: "Unbooked Seats Refunded",
                                    description: `Refunded ${refundForUnbooked.toFixed(2)} JOD for ${availableSeats} unbooked seat(s).`
                                });
                            }
                        }
                    }
                }

                tripData.status = newStatus;
                if (!tripData.history) tripData.history = {};
                const newHistoryEntry = await get(newHistoryEntryRef).then(snap => snap.val());
                if(newHistoryEntry) {
                    tripData.history[newHistoryEntryRef.key] = newHistoryEntry;
                }

                const updates: { [key: string]: any } = {};
                updates[`/currentTrips/${trip.id}`] = null;
                updates[`/finishedTrips/${trip.id}`] = tripData;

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
    
    const handleOpenAssignDialog = async (pax: { seat: string } & Passenger) => {
        setSelectedPassenger({ seat: pax.seat, passenger: pax });
        
        try {
            const currentTripsSnap = await get(ref(tripsDb, 'currentTrips'));
            if (!currentTripsSnap.exists()) {
                setSuggestedTrips([]);
                setIsAssignDialogOpen(true);
                return;
            }

            const allCurrentTrips = currentTripsSnap.val();
            const originalTripDate = new Date(trip.dateTime).toDateString();

            const matchingTrips = Object.entries(allCurrentTrips)
                .map(([id, t]: [string, any]) => ({ id, ...t }))
                .filter((t: Trip) => {
                    const hasSeats = Object.values(t.offeredSeatsConfig || {}).some(s => s === true);
                    const isSameDay = new Date(t.dateTime).toDateString() === originalTripDate;
                    
                    return t.id !== trip.id &&
                           t.status === 'upcoming' &&
                           t.startPoint === trip.startPoint &&
                           t.destination === trip.destination &&
                           isSameDay &&
                           hasSeats;
                });
                
            setSuggestedTrips(matchingTrips);

        } catch (error) {
            console.error("Failed to fetch suggested trips:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not fetch suggested trips.' });
            setSuggestedTrips([]);
        } finally {
            setIsAssignDialogOpen(true);
        }
    };

     const handleOpenCancelBookingDialog = (pax: { seat: string } & Passenger) => {
        setSelectedPassenger({ seat: pax.seat, passenger: pax });
        setIsCancelBookingDialogOpen(true);
    };

    const handleAssignTrip = async ({ newTripRefNumber, note }: AssignTripFormData) => {
        if (!selectedPassenger) return;

        try {
            await addHistoryEntry('Passenger Transferred', `From Seat: ${selectedPassenger.seat.replace(/_/g, ' ')} to Trip #${newTripRefNumber} - Note: ${note}`);
            await set(ref(tripsDb, `currentTrips/${trip.id}/offeredSeatsConfig/${selectedPassenger.seat}`), true);

            toast({
                title: "Passenger Transfer Initiated",
                description: `Booking for ${selectedPassenger.passenger.fullName} has been cancelled. Please book them on trip #${newTripRefNumber} manually.`,
            });
            onActionComplete();
        } catch (error: any) {
            console.error("Failed to assign trip:", error);
            toast({ variant: "destructive", title: "Error", description: error.message || "Could not assign trip." });
        } finally {
            setIsAssignDialogOpen(false);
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
                                        <Button variant="outline" size="sm" className="bg-red-100 text-red-700 hover:bg-red-200" onClick={() => handleOpenCancelBookingDialog(pax)}>
                                            <XCircle className="mr-2 h-4 w-4" />
                                            Cancel Booking
                                        </Button>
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

            {trip.history && (
            <div>
                <h3 className="text-lg font-semibold mb-4 border-b pb-2">Trip History</h3>
                <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                {Object.values(trip.history).sort((a,b) => b.timestamp - a.timestamp).map((entry, index) => (
                    <div key={index} className="flex items-start gap-4 text-sm">
                    <BookOpen className="w-4 h-4 text-muted-foreground mt-1" />
                    <div>
                        <p className="font-semibold">{entry.action}</p>
                        <p className="text-muted-foreground">{entry.note}</p>
                        <p className="text-xs text-muted-foreground/80">{new Date(entry.timestamp).toLocaleString()}</p>
                    </div>
                    </div>
                ))}
                </div>
            </div>
            )}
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
                suggestedTrips={suggestedTrips}
            />
        )}
         {selectedPassenger && (
            <CancelBookingDialog
                isOpen={isCancelBookingDialogOpen}
                onClose={() => setIsCancelBookingDialogOpen(false)}
                onSubmit={handleCancelBooking}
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
    const searchParams = useSearchParams();
    const tripRefParam = searchParams.get('tripRef');
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [tripResults, setTripResults] = useState<Trip[] | null>(null);
    const [notFound, setNotFound] = useState(false);
    const { toast } = useToast();
    
    useEffect(() => {
        if (tripRefParam) {
            setSearchTerm(tripRefParam);
            handleSearch(tripRefParam);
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
                if (trip.tripReferenceNumber?.toString() === currentSearchTerm) {
                    tripMatched = true;
                }

                // Search by passenger phone number
                if (!tripMatched && trip.offeredSeatsConfig) {
                    for (const seat in trip.offeredSeatsConfig) {
                        const passenger = trip.offeredSeatsConfig[seat];
                        if (typeof passenger === 'object' && passenger.phone === currentSearchTerm) {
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
            <Button onClick={() => handleSearch()} disabled={loading} className="absolute right-2 top-1/2 -translate-y-1/2 h-auto px-8 py-3 rounded-full text-base font-medium shadow-sm hover:shadow-md transition-shadow">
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
                <TripResultCard key={trip.id} trip={trip} onActionComplete={() => handleSearch(searchTerm)} />
            ))}
        </div>
      </main>
    </div>
  );
}


    