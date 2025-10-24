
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
    const [startPoints, setStartPoints] = useState<string[]>(['Amman', 'Irbid', 'Zarqa']);
    const [destinations, setDestinations] = useState<string[]>(['Amman', 'Irbid', 'Zarqa']);
    const [loadingLocations, setLoadingLocations] = useState(false);
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState<any[]>([]);
    const [summaryData, setSummaryData] = useState<SummaryData | null>(null);
    const { toast } = useToast();

    useEffect(() => {
        // Mock loading locations
        setLoadingLocations(true);
        setTimeout(() => setLoadingLocations(false), 500);
    }, []);

    const handleFilterChange = (key: keyof FilterState, value: any) => {
        setFilters(prev => ({ ...prev, [key]: value }));
    };

    const handleApplyFilters = async () => {
        setLoading(true);
        setResults([]);
        setSummaryData(null);
        
        setTimeout(() => {
            const mockResults = [
                { id: 'trip1', tripReferenceNumber: 1001, startPoint: 'Amman', destination: 'Irbid', status: 'completed', passengers: [{}, {}], driverId: 'driver1' },
                { id: 'trip2', tripReferenceNumber: 1002, startPoint: 'Amman', destination: 'Irbid', status: 'cancelled', passengers: [{}], driverId: 'driver2' },
            ];
            const mockSummary: SummaryData = {
                totalTrips: 2,
                completedTrips: 1,
                cancelledTrips: 1,
                totalBookings: 3,
                uniqueDrivers: 2,
                walletCharges: 500.75,
                walletDeductions: 120.50,
            };

            setResults(mockResults);
            setSummaryData(mockSummary);
            setLoading(false);
            toast({ title: 'Success (Demo)', description: `Found ${mockResults.length} matching records.` });
        }, 1500);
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
        
        // This part would work with real data.
        const worksheet = XLSX.utils.json_to_sheet(results);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, 'Statistics Report');
        XLSX.writeFile(workbook, 'Tawsellah_Statistics_Report_Demo.xlsx');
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
