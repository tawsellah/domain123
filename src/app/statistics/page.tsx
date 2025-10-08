
'use client';

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, SlidersHorizontal, X, FileDown, BookOpen, Ban, CheckCircle, Car, Wallet, ArrowUpCircle, ArrowDownCircle } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Label } from "@/components/ui/label";
import { DateRange } from "react-day-picker";
import { tripsDb } from "@/lib/firebase-trips";
import { db } from "@/lib/firebase";
import { customerDb } from "@/lib/firebase-customers";
import { walletDb } from "@/lib/firebase-wallets";
import { ref, get } from "firebase/database";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { DatePickerWithRangeFilter } from "@/components/DatePickerWithRangeFilter";
import * as XLSX from 'xlsx';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";


type FilterState = {
    dateRange?: DateRange;
    startPoint?: string;
    destination?: string;
    meetingPoint?: string;
    
    pricePerPassengerMin?: number;
    pricePerPassengerMax?: number;
    
    availableSeatsMin?: number;
    availableSeatsMax?: number;

    paymentMethod?: string;
    bookedSeat?: string;

    vehicleType?: string;
    vehicleColor?: string;
    vehicleYearMin?: number;
    vehicleYearMax?: number;

    ratingMin?: number;
    ratingMax?: number;

    tripsCountMin?: number;
    tripsCountMax?: number;

    licenseExpiry?: string;

    walletBalanceMin?: number;
    walletBalanceMax?: number;

    gender?: string;

    statusCompleted?: boolean;
    statusCancelled?: boolean;
    statusTransferred?: boolean;

    timeMin?: string;
    timeMax?: string;
};

type SummaryData = {
    totalTrips: number;
    cancelledTrips: number;
    completedTrips: number;
    totalBookings: number;
    uniqueDrivers: number;
    walletCharges: number;
    walletDeductions: number;
};

const StatCard = ({ title, value, icon, description }: { title: string, value: string | number, icon: React.ReactNode, description: string }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            {icon}
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            <p className="text-xs text-muted-foreground">{description}</p>
        </CardContent>
    </Card>
);

export default function Statistics() {
    const [filters, setFilters] = useState<FilterState>({});
    const [startPoints, setStartPoints] = useState<string[]>([]);
    const [destinations, setDestinations] = useState<string[]>([]);
    const [loadingLocations, setLoadingLocations] = useState(true);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<any[]>([]);
    const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
    const { toast } = useToast();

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
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch locations.'});
        } finally {
            setLoadingLocations(false);
        }
        };

        fetchLocations();
    }, [toast]);

    const handleFilterChange = (key: keyof FilterState, value: any) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const handleApplyFilters = async () => {
        setLoading(true);
        setResults([]);
        setSummaryData(null);
        try {
            const [driversSnap, customersSnap, walletsSnap, walletTransactionsSnap, currentTripsSnap, finishedTripsSnap] = await Promise.all([
                get(ref(db, 'users')),
                get(ref(customerDb, 'users')),
                get(ref(walletDb, 'wallets')),
                get(ref(walletDb, 'walletTransactions')),
                get(ref(tripsDb, 'currentTrips')),
                get(ref(tripsDb, 'finishedTrips')),
            ]);

            const drivers = driversSnap.exists() ? driversSnap.val() : {};
            const customers = customersSnap.exists() ? customersSnap.val() : {};
            const wallets = walletsSnap.exists() ? walletsSnap.val() : {};
            const walletTransactions = walletTransactionsSnap.exists() ? walletTransactionsSnap.val() : {};
            const allTrips = { 
                ...(currentTripsSnap.exists() ? currentTripsSnap.val() : {}),
                ...(finishedTripsSnap.exists() ? finishedTripsSnap.val() : {})
            };

            const enrichedTrips = Object.entries(allTrips).map(([tripId, trip]: [string, any]) => {
                const driver = drivers[trip.driverId] || {};
                const wallet = wallets[trip.driverId] || { walletBalance: 0 };
                const passengers = Object.values(trip.offeredSeatsConfig || {})
                    .filter((p): p is object => typeof p === 'object' && p !== null)
                    .map((p: any) => ({
                        ...p,
                        details: customers[p.userId] || {}
                    }));
                
                return {
                    ...trip,
                    id: tripId,
                    driver: { ...driver, walletBalance: wallet.walletBalance },
                    passengers,
                };
            });

            const filteredResults = enrichedTrips.filter(trip => {
                const tripDate = new Date(trip.dateTime);
                // DATE & TIME
                if (filters.dateRange?.from && tripDate < filters.dateRange.from) return false;
                if (filters.dateRange?.to && tripDate > filters.dateRange.to) return false;
                
                const tripTime = `${tripDate.getHours().toString().padStart(2, '0')}:${tripDate.getMinutes().toString().padStart(2, '0')}`;
                if (filters.timeMin && tripTime < filters.timeMin) return false;
                if (filters.timeMax && tripTime > filters.timeMax) return false;

                // TRIP FILTERS
                if (filters.startPoint && trip.startPoint !== filters.startPoint) return false;
                if (filters.destination && trip.destination !== filters.destination) return false;
                if (filters.meetingPoint && !trip.meetingPoint?.toLowerCase().includes(filters.meetingPoint.toLowerCase())) return false;
                if (filters.pricePerPassengerMin !== undefined && trip.pricePerPassenger < filters.pricePerPassengerMin) return false;
                if (filters.pricePerPassengerMax !== undefined && trip.pricePerPassenger > filters.pricePerPassengerMax) return false;
                
                if (filters.availableSeatsMin !== undefined || filters.availableSeatsMax !== undefined) {
                    const available = Object.values(trip.offeredSeatsConfig).filter(s => s === true).length;
                    if(filters.availableSeatsMin !== undefined && available < filters.availableSeatsMin) return false;
                    if(filters.availableSeatsMax !== undefined && available > filters.availableSeatsMax) return false;
                }
                
                // DRIVER FILTERS
                if (filters.vehicleType && !trip.driver.vehicleType?.toLowerCase().includes(filters.vehicleType.toLowerCase())) return false;
                if (filters.vehicleColor && !trip.driver.vehicleColor?.toLowerCase().includes(filters.vehicleColor.toLowerCase())) return false;
                if (filters.vehicleYearMin !== undefined && trip.driver.vehicleYear < filters.vehicleYearMin) return false;
                if (filters.vehicleYearMax !== undefined && trip.driver.vehicleYear > filters.vehicleYearMax) return false;
                if (filters.ratingMin !== undefined && trip.driver.rating < filters.ratingMin) return false;
                if (filters.ratingMax !== undefined && trip.driver.rating > filters.ratingMax) return false;
                if (filters.tripsCountMin !== undefined && trip.driver.tripsCount < filters.tripsCountMin) return false;
                if (filters.tripsCountMax !== undefined && trip.driver.tripsCount > filters.tripsCountMax) return false;
                if (filters.licenseExpiry && trip.driver.licenseExpiry && new Date(trip.driver.licenseExpiry) < new Date(filters.licenseExpiry)) return false;
                if (filters.walletBalanceMin !== undefined && trip.driver.walletBalance < filters.walletBalanceMin) return false;
                if (filters.walletBalanceMax !== undefined && trip.driver.walletBalance > filters.walletBalanceMax) return false;

                // PASSENGER & STATUS FILTERS (can match ANY passenger)
                let passengerMatch = true;
                if (filters.paymentMethod || filters.gender) {
                    passengerMatch = trip.passengers.some((p: any) => {
                         if (filters.paymentMethod && p.paymentType !== filters.paymentMethod) return false;
                         if (filters.gender && p.gender !== filters.gender) return false;
                         return true;
                    });
                }
                if (!passengerMatch) return false;
                
                if (filters.bookedSeat && !trip.passengers.some((p:any) => p.seat === filters.bookedSeat)) return false;


                // TRIP STATUS
                const statusFilters = [];
                if (filters.statusCompleted) statusFilters.push('completed');
                if (filters.statusCancelled) statusFilters.push('cancelled', 'system-cancelled');
                if (filters.statusTransferred) statusFilters.push('transferred'); // Assuming 'transferred' is a status
                
                if (statusFilters.length > 0 && !statusFilters.includes(trip.status)) {
                    return false;
                }

                return true;
            });
            
            setResults(filteredResults);

            // --- CALCULATE SUMMARY DATA ---
            if (filteredResults.length > 0) {
                const uniqueDriverIds = new Set<string>();
                let totalBookings = 0;
                let walletCharges = 0;
                let walletDeductions = 0;

                filteredResults.forEach(trip => {
                    uniqueDriverIds.add(trip.driverId);
                    totalBookings += trip.passengers.length;
                });
                
                const driverIdArray = Array.from(uniqueDriverIds);

                driverIdArray.forEach(driverId => {
                    const transactions = walletTransactions[driverId] || {};
                    for (const txId in transactions) {
                        const tx = transactions[txId];
                        const txDate = new Date(tx.date);

                        if (filters.dateRange?.from && txDate < filters.dateRange.from) continue;
                        if (filters.dateRange?.to && txDate > filters.dateRange.to) continue;

                        if (tx.type === 'charge') {
                            walletCharges += tx.amount;
                        } else if (tx.type === 'deduct') {
                            walletDeductions += Math.abs(tx.amount);
                        }
                    }
                });

                setSummaryData({
                    totalTrips: filteredResults.length,
                    cancelledTrips: filteredResults.filter(t => t.status === 'cancelled' || t.status === 'system-cancelled').length,
                    completedTrips: filteredResults.filter(t => t.status === 'completed').length,
                    totalBookings: totalBookings,
                    uniqueDrivers: uniqueDriverIds.size,
                    walletCharges,
                    walletDeductions,
                });
            }
            
            toast({ title: 'Success', description: `Found ${filteredResults.length} matching records.` });

        } catch (error: any) {
             console.error("Failed to apply filters:", error);
             toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to fetch and filter data.'});
        } finally {
            setLoading(false);
        }
    };

    const handleResetFilters = () => {
        setFilters({});
        setResults([]);
        setSummaryData(null);
    };

    const handleExport = () => {
        if (results.length === 0) {
            toast({
                variant: 'destructive',
                title: 'No data to export',
                description: 'Please apply filters to get data first.',
            });
            return;
        }

        const flattenedData = results.flatMap(trip => {
            const baseTripData = {
                'Trip ID': trip.id,
                'Trip Ref Number': trip.tripReferenceNumber,
                'Start Point': trip.startPoint,
                'Destination': trip.destination,
                'Meeting Point': trip.meetingPoint,
                'Departure Time': new Date(trip.dateTime).toLocaleString(),
                'Arrival Time': trip.expectedArrivalTime,
                'Price Per Passenger (JOD)': trip.pricePerPassenger,
                'Trip Status': trip.status,
                'Cancellation Reason': trip.cancellationReason || 'N/A',
                'Driver ID': trip.driverId,
                'Driver Name': trip.driver?.fullName,
                'Driver Phone': trip.driver?.phone,
                'Driver Rating': trip.driver?.rating,
                'Driver Trips Count': trip.driver?.tripsCount,
                'Driver Wallet Balance (JOD)': trip.driver?.walletBalance,
                'Vehicle Type': trip.driver?.vehicleType,
                'Vehicle Color': trip.driver?.vehicleColor,
                'Vehicle Year': trip.driver?.vehicleYear,
                'Vehicle Plate': trip.driver?.vehiclePlateNumber,
            };

            if (trip.passengers.length === 0) {
                return [{
                    ...baseTripData,
                    'Passenger ID': 'N/A',
                    'Passenger Name': 'N/A',
                    'Passenger Phone': 'N/A',
                    'Passenger Gender': 'N\\A',
                    'Booked Seat': 'N/A',
                    'Payment Method': 'N/A',
                }];
            }

            return trip.passengers.map((p: any) => ({
                ...baseTripData,
                'Passenger ID': p.userId,
                'Passenger Name': p.fullName,
                'Passenger Phone': p.phone,
                'Passenger Gender': p.gender,
                'Booked Seat': p.selectedStop,
                'Payment Method': p.paymentType,
            }));
        });
        
        const worksheet = XLSX.utils.json_to_sheet(flattenedData);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Statistics Report');

        // Set column widths
        const columnWidths = Object.keys(flattenedData[0] || {}).map(key => ({
            wch: key.length > 20 ? key.length : 20 // min width of 20 chars
        }));
        worksheet['!cols'] = columnWidths;

        XLSX.writeFile(workbook, 'Tawsellah_Statistics_Report.xlsx');
         toast({ title: 'Exporting...', description: 'Your report is being downloaded.'});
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
                <Accordion type="single" collapsible className="w-full" defaultValue="filters">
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
                                    <DatePickerWithRangeFilter onDateChange={(date) => handleFilterChange('dateRange', date)} />
                                </div>
                                <div className="space-y-2">
                                    <Label>Time Range</Label>
                                    <div className="flex items-center gap-2">
                                        <Input type="time" onChange={e => handleFilterChange('timeMin', e.target.value)} />
                                        <Input type="time" onChange={e => handleFilterChange('timeMax', e.target.value)} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="start-point">Start Point</Label>
                                    <Select onValueChange={(value) => handleFilterChange('startPoint', value)} disabled={loadingLocations}>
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
                                    <Select onValueChange={(value) => handleFilterChange('destination', value)} disabled={loadingLocations}>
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
                                    <Input id="meeting-point" placeholder="e.g., Tabarbour" onChange={e => handleFilterChange('meetingPoint', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="passenger-price">Price per Passenger (Range)</Label>
                                    <div className="flex items-center gap-2">
                                        <Input id="passenger-price-min" type="number" placeholder="Min" onChange={e => handleFilterChange('pricePerPassengerMin', Number(e.target.value) || undefined)} />
                                        <Input id="passenger-price-max" type="number" placeholder="Max" onChange={e => handleFilterChange('pricePerPassengerMax', Number(e.target.value) || undefined)} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="available-seats">Available Seats (Range)</Label>
                                    <div className="flex items-center gap-2">
                                        <Input id="available-seats-min" type="number" placeholder="Min" onChange={e => handleFilterChange('availableSeatsMin', Number(e.target.value) || undefined)} />
                                        <Input id="available-seats-max" type="number" placeholder="Max" onChange={e => handleFilterChange('availableSeatsMax', Number(e.target.value) || undefined)} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="payment-method">Payment Method</Label>
                                    <Select onValueChange={(value) => handleFilterChange('paymentMethod', value)}>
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
                                    <Select onValueChange={(value) => handleFilterChange('bookedSeat', value)}>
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
                                    <Input id="vehicle-type" placeholder="e.g., Sedan" onChange={e => handleFilterChange('vehicleType', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="vehicle-color">Vehicle Color</Label>
                                    <Input id="vehicle-color" placeholder="e.g., Red" onChange={e => handleFilterChange('vehicleColor', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="vehicle-year">Vehicle Year (Range)</Label>
                                    <div className="flex items-center gap-2">
                                        <Input id="vehicle-year-min" type="number" placeholder="Min" onChange={e => handleFilterChange('vehicleYearMin', Number(e.target.value) || undefined)} />
                                        <Input id="vehicle-year-max" type="number" placeholder="Max" onChange={e => handleFilterChange('vehicleYearMax', Number(e.target.value) || undefined)} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="rating">Rating (Range)</Label>
                                    <div className="flex items-center gap-2">
                                        <Input id="rating-min" type="number" step="0.1" placeholder="Min" onChange={e => handleFilterChange('ratingMin', Number(e.target.value) || undefined)} />
                                        <Input id="rating-max" type="number" step="0.1" placeholder="Max" onChange={e => handleFilterChange('ratingMax', Number(e.target.value) || undefined)} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="trips-count">Number of Trips (Range)</Label>
                                    <div className="flex items-center gap-2">
                                        <Input id="trips-count-min" type="number" placeholder="Min" onChange={e => handleFilterChange('tripsCountMin', Number(e.target.value) || undefined)} />
                                        <Input id="trips-count-max" type="number" placeholder="Max" onChange={e => handleFilterChange('tripsCountMax', Number(e.target.value) || undefined)} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="license-expiry">License Expiry Before</Label>
                                    <Input id="license-expiry" type="date" onChange={e => handleFilterChange('licenseExpiry', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="wallet-balance">Wallet Balance (Range)</Label>
                                    <div className="flex items-center gap-2">
                                        <Input id="wallet-balance-min" type="number" placeholder="Min" onChange={e => handleFilterChange('walletBalanceMin', Number(e.target.value) || undefined)} />
                                        <Input id="wallet-balance-max" type="number" placeholder="Max" onChange={e => handleFilterChange('walletBalanceMax', Number(e.target.value) || undefined)} />
                                    </div>
                                </div>

                                {/* Passenger Filters */}
                                <div className="space-y-2">
                                    <Label htmlFor="gender">Gender</Label>
                                    <Select onValueChange={(value) => handleFilterChange('gender', value)}>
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
                                            <Checkbox id="completed-trips" onCheckedChange={(checked) => handleFilterChange('statusCompleted', checked)} />
                                            <Label htmlFor="completed-trips">Completed</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox id="cancelled-trips" onCheckedChange={(checked) => handleFilterChange('statusCancelled', checked)} />
                                            <Label htmlFor="cancelled-trips">Cancelled</Label>
                                        </div>
                                        <div className="flex items-center space-x-2">
                                            <Checkbox id="transferred-trips" onCheckedChange={(checked) => handleFilterChange('statusTransferred', checked)} />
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
                                <Button onClick={handleApplyFilters} disabled={loading}>
                                    {loading ? 'Applying...' : 'Apply Filters'}
                                </Button>
                            </div>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>
            
            {loading && (
                 <div className="space-y-4">
                    <Skeleton className="h-32 w-full" />
                    <Skeleton className="h-32 w-full" />
                </div>
            )}

            {!loading && summaryData && (
                <div className="mb-8">
                     <h2 className="text-2xl font-bold mb-4">Summary</h2>
                     <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <StatCard title="Total Trips" value={summaryData.totalTrips} icon={<BookOpen className="h-4 w-4 text-muted-foreground" />} description="Total trips in selected range." />
                        <StatCard title="Completed Trips" value={summaryData.completedTrips} icon={<CheckCircle className="h-4 w-4 text-muted-foreground" />} description="Successfully completed trips." />
                        <StatCard title="Cancelled Trips" value={summaryData.cancelledTrips} icon={<Ban className="h-4 w-4 text-muted-foreground" />} description="Cancelled by system or admin." />
                        <StatCard title="Total Bookings" value={summaryData.totalBookings} icon={<BookOpen className="h-4 w-4 text-muted-foreground" />} description="Total passenger bookings." />
                        <StatCard title="Unique Drivers" value={summaryData.uniqueDrivers} icon={<Car className="h-4 w-4 text-muted-foreground" />} description="Distinct drivers who created trips." />
                         <StatCard title="Total Charges" value={`${summaryData.walletCharges.toFixed(2)} JOD`} icon={<ArrowUpCircle className="h-4 w-4 text-muted-foreground" />} description="Total wallet charges (top-ups)." />
                        <StatCard title="Total Deductions" value={`${summaryData.walletDeductions.toFixed(2)} JOD`} icon={<ArrowDownCircle className="h-4 w-4 text-muted-foreground" />} description="Total wallet deductions." />
                     </div>
                </div>
            )}

            {!loading && results.length === 0 && !summaryData &&(
                 <div className="text-center py-16 bg-muted/20 rounded-lg">
                    <h2 className="text-xl font-medium text-muted-foreground">Select filters to view statistics</h2>
                    <p className="text-sm text-muted-foreground">Data will be displayed here once you apply filters.</p>
                </div>
            )}
            
            {!loading && results.length > 0 && (
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold">Results ({results.length})</h2>
                        <Button variant="outline" onClick={handleExport}>
                            <FileDown className="mr-2 h-4 w-4" />
                            Export to Excel
                        </Button>
                    </div>
                    <pre className="p-4 bg-muted rounded-lg max-h-[600px] overflow-auto text-xs">
                        {JSON.stringify(results, null, 2)}
                    </pre>
                </div>
            )}
             {!loading && results.length === 0 && summaryData && (
                <p className="text-center text-muted-foreground mt-8">No detailed trip records match the criteria, but summary data is available.</p>
            )}

        </div>
    );
}
