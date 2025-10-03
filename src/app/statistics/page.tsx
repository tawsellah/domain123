
'use client';

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, SlidersHorizontal, X } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Label } from "@/components/ui/label";
import { DatePickerWithRange } from "@/components/DatePickerWithRange";
import { tripsDb } from "@/lib/firebase-trips";
import { ref, get } from "firebase/database";


export default function Statistics() {
  const [filters, setFilters] = useState({});
  const [startPoints, setStartPoints] = useState<string[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [loadingLocations, setLoadingLocations] = useState(true);

  useEffect(() => {
    const fetchLocations = async () => {
      setLoadingLocations(true);
      try {
        const [currentTripsSnap, finishedTripsSnap] = await Promise.all([
          get(ref(tripsDb, 'currentTrips')),
          get(ref(tripsDb, 'finishedTrips')),
        ]);

        const allTrips = { 
            ...(currentTripsSnap.exists() ? currentTripsSnap.val() : {}),
            ...(finishedTripsSnap.exists() ? finishedTripsSnap.val() : {})
        };

        const uniqueStartPoints = new Set<string>();
        const uniqueDestinations = new Set<string>();

        for (const tripId in allTrips) {
          const trip = allTrips[tripId];
          if (trip.startPoint) uniqueStartPoints.add(trip.startPoint);
          if (trip.destination) uniqueDestinations.add(trip.destination);
        }

        setStartPoints(Array.from(uniqueStartPoints).sort());
        setDestinations(Array.from(uniqueDestinations).sort());

      } catch (error) {
        console.error("Failed to fetch trip locations:", error);
      } finally {
        setLoadingLocations(false);
      }
    };

    fetchLocations();
  }, []);

  const handleResetFilters = () => {
    setFilters({});
    // You might need to reset individual input states if they are not controlled by the `filters` state directly.
  };

  return (
    <div className="container mx-auto p-4 md:p-8">
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold">Statistics &amp; Reporting</h1>
            <Button asChild variant="outline">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Home
                </Link>
            </Button>
        </div>

        <div className="mb-8">
            <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="filters">
                    <AccordionTrigger>
                        <div className="flex items-center gap-2 text-lg">
                            <SlidersHorizontal className="h-5 w-5" />
                            <span>Filters</span>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className="p-4 bg-muted/50 rounded-b-lg">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                            {/* Trip Filters */}
                            <div className="space-y-2">
                                <Label>Date Range</Label>
                                <DatePickerWithRange />
                            </div>
                           <div className="space-y-2">
                                <Label htmlFor="start-point">Start Point</Label>
                                <Select disabled={loadingLocations}>
                                    <SelectTrigger id="start-point">
                                        <SelectValue placeholder={loadingLocations ? "Loading..." : "Select start point"} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {startPoints.map(point => (
                                            <SelectItem key={point} value={point}>{point}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="destination">Destination</Label>
                                 <Select disabled={loadingLocations}>
                                    <SelectTrigger id="destination">
                                        <SelectValue placeholder={loadingLocations ? "Loading..." : "Select destination"} />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {destinations.map(point => (
                                            <SelectItem key={point} value={point}>{point}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="meeting-point">Meeting Point</Label>
                                <Input id="meeting-point" placeholder="e.g., Tabarbour" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="passenger-price">Price per Passenger</Label>
                                <Input id="passenger-price" type="number" placeholder="e.g., 3" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="available-seats">Available Seats</Label>
                                <Input id="available-seats" type="number" placeholder="e.g., 2" />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="payment-method">Payment Method</Label>
                                <Select>
                                    <SelectTrigger id="payment-method">
                                        <SelectValue placeholder="Select method" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">Cash</SelectItem>
                                        <SelectItem value="wallet">Wallet</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="booked-seat">Booked Seat</Label>
                                <Select>
                                    <SelectTrigger id="booked-seat">
                                        <SelectValue placeholder="Select seat" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="front_passenger">Front Passenger</SelectItem>
                                        <SelectItem value="back_left">Back Left</SelectItem>
                                        <SelectItem value="back_middle">Back Middle</SelectItem>
                                        <SelectItem value="back_right">Back Right</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                           
                            {/* Driver Filters */}
                             <div className="space-y-2">
                                <Label htmlFor="vehicle-type">Vehicle Type</Label>
                                <Input id="vehicle-type" placeholder="e.g., Sedan" />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="vehicle-color">Vehicle Color</Label>
                                <Input id="vehicle-color" placeholder="e.g., Red" />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="vehicle-year">Vehicle Year</Label>
                                <Input id="vehicle-year" type="number" placeholder="e.g., 2020" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="rating">Rating</Label>
                                <Select>
                                    <SelectTrigger id="rating">
                                        <SelectValue placeholder="Select minimum rating" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="5">5 Stars</SelectItem>
                                        <SelectItem value="4">4 Stars & up</SelectItem>
                                        <SelectItem value="3">3 Stars & up</SelectItem>
                                        <SelectItem value="2">2 Stars & up</SelectItem>
                                        <SelectItem value="1">1 Star & up</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="trips-count">Number of Trips</Label>
                                <Input id="trips-count" type="number" placeholder="e.g., 50" />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="license-expiry">License Expiry Before</Label>
                                <Input id="license-expiry" type="date" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="wallet-balance">Wallet Balance (Range)</Label>
                                <div className="flex items-center gap-2">
                                    <Input id="wallet-balance-min" type="number" placeholder="Min" />
                                    <Input id="wallet-balance-max" type="number" placeholder="Max" />
                                </div>
                            </div>

                             {/* Passenger Filters */}
                             <div className="space-y-2">
                                <Label htmlFor="gender">Gender</Label>
                                <Select>
                                    <SelectTrigger id="gender">
                                        <SelectValue placeholder="Select gender" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="male">Male</SelectItem>
                                        <SelectItem value="female">Female</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Trip Status Filters */}
                            <div className="space-y-2">
                                <Label>Trip Status</Label>
                                <div className="flex items-center gap-4">
                                     <div className="flex items-center space-x-2">
                                        <Input type="checkbox" id="completed-trips" />
                                        <Label htmlFor="completed-trips">Completed</Label>
                                    </div>
                                     <div className="flex items-center space-x-2">
                                        <Input type="checkbox" id="cancelled-trips" />
                                        <Label htmlFor="cancelled-trips">Cancelled</Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <Input type="checkbox" id="transferred-trips" />
                                        <Label htmlFor="transferred-trips">Transferred</Label>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 mt-6 pt-4 border-t">
                            <Button variant="ghost" onClick={handleResetFilters}>
                                <X className="mr-2 h-4 w-4" />
                                Reset Filters
                            </Button>
                            <Button>Apply Filters</Button>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
        </div>

      <div className="text-center py-16 bg-muted/20 rounded-lg">
        <h2 className="text-xl font-medium text-muted-foreground">Select filters to view statistics</h2>
        <p className="text-sm text-muted-foreground">Data will be displayed here once you apply filters.</p>
      </div>
    </div>
  );
}
