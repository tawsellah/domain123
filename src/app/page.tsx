
'use client';

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, User, Phone, Car, Calendar, Clock, MapPin, Hash, Sofa } from "lucide-react";
import { Logo } from "@/components/logo";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { tripsDb } from "@/lib/firebase-trips";
import { db } from "@/lib/firebase";
import { customerDb } from "@/lib/firebase-customers";
import { ref, get } from "firebase/database";
import Link from "next/link";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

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
    driver?: { fullName: string; phone: string };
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

export default function Home() {
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(false);
    const [tripResult, setTripResult] = useState<Trip | null>(null);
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
        setTripResult(null);
        setNotFound(false);

        try {
            const [
                currentTripsSnap,
                finishedTripsSnap,
                driversSnap,
                customersSnap
            ] = await Promise.all([
                get(ref(tripsDb, 'currentTrips')),
                get(ref(tripsDb, 'finishedTrips')),
                get(ref(db, 'users')),
                get(ref(customerDb, 'users')),
            ]);
            
            const allTrips = { ...currentTripsSnap.val(), ...finishedTripsSnap.val() };
            const driversData = driversSnap.val() || {};
            const customersData = customersSnap.val() || {};

            let foundTrip: (Omit<Trip, 'id'> & {id: string}) | null = null;
            
            for (const tripId in allTrips) {
                const trip = allTrips[tripId];
                
                // Search by trip reference number
                if (trip.tripReferenceNumber?.toString() === searchTerm) {
                    foundTrip = { ...trip, id: tripId };
                    break;
                }

                // Search by passenger phone number
                if (trip.offeredSeatsConfig) {
                    for (const seat in trip.offeredSeatsConfig) {
                        const passenger = trip.offeredSeatsConfig[seat];
                        if (typeof passenger === 'object' && passenger.phone === searchTerm) {
                            foundTrip = { ...trip, id: tripId };
                            break;
                        }
                    }
                }
                if (foundTrip) break;
            }

            if (foundTrip) {
                const driver = driversData[foundTrip.driverId];
                foundTrip.driver = {
                    fullName: driver?.fullName || "N/A",
                    phone: driver?.phone || "N/A"
                };

                const passengers: ({ seat: string } & Passenger)[] = [];
                for (const seat in foundTrip.offeredSeatsConfig) {
                    const passenger = foundTrip.offeredSeatsConfig[seat as keyof OfferedSeatsConfig];
                    if (typeof passenger === 'object') {
                        passengers.push({ seat, ...passenger });
                    }
                }
                foundTrip.passengers = passengers;

                setTripResult(foundTrip as Trip);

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

        <div className="max-w-4xl mx-auto mt-12">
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
            {tripResult && (
                <Card className="shadow-lg">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                            <span>Trip Details</span>
                             <span className={`px-3 py-1 text-sm font-semibold rounded-full capitalize ${
                                tripResult.status === 'completed' ? 'bg-green-100 text-green-800' :
                                tripResult.status === 'cancelled' ? 'bg-red-100 text-red-800' :
                                tripResult.status === 'upcoming' ? 'bg-blue-100 text-blue-800' :
                                'bg-gray-100 text-gray-800'
                            }`}>
                                {tripResult.status}
                            </span>
                        </CardTitle>
                        <CardDescription>Reference #{tripResult.tripReferenceNumber}</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-8">
                        <div>
                             <h3 className="text-lg font-semibold mb-4 border-b pb-2">Trip Information</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <DetailItem icon={<MapPin />} label="From" value={tripResult.startPoint} />
                                <DetailItem icon={<MapPin />} label="To" value={tripResult.destination} />
                                <DetailItem icon={<MapPin />} label="Meeting Point" value={tripResult.meetingPoint} />
                                <DetailItem icon={<Calendar />} label="Departure Time" value={new Date(tripResult.dateTime).toLocaleString()} />
                                <DetailItem icon={<Clock />} label="Expected Arrival" value={tripResult.expectedArrivalTime} />
                                <DetailItem icon={<Hash />} label="Price per Seat" value={`${tripResult.pricePerPassenger} JOD`} />
                             </div>
                        </div>

                         <div>
                             <h3 className="text-lg font-semibold mb-4 border-b pb-2">Driver Details</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <DetailItem icon={<User />} label="Driver Name" value={tripResult.driver?.fullName} href={`/driver-details/${tripResult.driverId}`} />
                                <DetailItem icon={<Phone />} label="Driver Phone" value={tripResult.driver?.phone} />
                             </div>
                        </div>

                        <div>
                            <h3 className="text-lg font-semibold mb-4 border-b pb-2">Passengers & Seats</h3>
                            <div className="space-y-4">
                                {tripResult.passengers && tripResult.passengers.length > 0 ? (
                                    tripResult.passengers.map(pax => (
                                         <Card key={pax.userId} className="bg-muted/30">
                                            <CardContent className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                                                <DetailItem icon={<Sofa/>} label="Seat" value={pax.seat.replace('_', ' ')} />
                                                <DetailItem icon={<User/>} label="Name" value={pax.fullName} href={`/customer-details/${pax.userId}`}/>
                                                <DetailItem icon={<Phone/>} label="Phone" value={pax.phone} />
                                            </CardContent>
                                         </Card>
                                    ))
                                ) : (
                                    <p className="text-muted-foreground">No passengers on this trip.</p>
                                )}
                                <div className="pt-4">
                                    <p className="font-medium text-sm mb-2">Available Seats:</p>
                                    <div className="flex gap-2">
                                        {Object.entries(tripResult.offeredSeatsConfig).map(([seat, status]) => (
                                            status === true && (
                                                <span key={seat} className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full capitalize">
                                                    {seat.replace('_', ' ')}
                                                </span>
                                            )
                                        ))}
                                        {Object.values(tripResult.offeredSeatsConfig).every(s => s !== true) && <p className="text-xs text-muted-foreground">No available seats.</p>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
      </main>
    </div>
  );
}
