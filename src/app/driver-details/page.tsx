
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { User, Phone, Mail, Car, Star, Wallet, Hash, ShieldCheck, Search, Clock, ShieldAlert, ArrowLeft } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

type Driver = {
  id: string;
  fullName?: string;
  phone?: string;
  email?: string;
  vehicleType?: string;
  vehicleColor?: string;
  vehiclePlateNumber?: string;
  licenseNumber?: string;
  licenseExpiry?: string;
  tripsCount?: number;
  rating?: number;
  walletBalance?: number;
  idPhotoUrl?: string;
  status?: 'active' | 'pending' | 'inactive';
};

const MOCK_DRIVERS: Driver[] = [
    { id: '1', fullName: 'John Doe', phone: '555-0101', email: 'john@example.com', status: 'active', rating: 4.8, walletBalance: 120.50, idPhotoUrl: 'https://picsum.photos/seed/driver1/200/200', tripsCount: 25, vehicleType: 'Sedan', vehicleColor: 'Blue', vehiclePlateNumber: 'ABC-123', licenseNumber: 'D123', licenseExpiry: '2025-12-31' },
    { id: '2', fullName: 'Jane Smith', phone: '555-0102', email: 'jane@example.com', status: 'pending', rating: 0, walletBalance: 0, idPhotoUrl: 'https://picsum.photos/seed/driver2/200/200', tripsCount: 0, vehicleType: 'SUV', vehicleColor: 'Red', vehiclePlateNumber: 'XYZ-789', licenseNumber: 'D456', licenseExpiry: '2026-06-30' },
    { id: '3', fullName: 'Sam Wilson', phone: '555-0103', email: 'sam@example.com', status: 'inactive', rating: 3.2, walletBalance: -15.00, idPhotoUrl: 'https://picsum.photos/seed/driver3/200/200', tripsCount: 150, vehicleType: 'Hatchback', vehicleColor: 'Silver', vehiclePlateNumber: 'QWE-456', licenseNumber: 'D789', licenseExpiry: '2024-08-15' },
    { id: '4', fullName: 'Alice Johnson', phone: '555-0104', email: 'alice@example.com', status: 'active', rating: 4.9, walletBalance: 300, idPhotoUrl: 'https://picsum.photos/seed/driver4/200/200', tripsCount: 300, vehicleType: 'Minivan', vehicleColor: 'White', vehiclePlateNumber: 'RTY-101', licenseNumber: 'D101', licenseExpiry: '2027-02-28' },
];


type DriverCardProps = {
  driver: Driver;
  onApprove?: (driverId: string) => void;
};


const DriverCard = ({ driver, onApprove }: DriverCardProps) => (
  <Card className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300 flex flex-col">
    <Link href={`/driver-details/${driver.id}`} className="flex flex-col flex-grow">
      <CardHeader className="bg-muted/30">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 border-2 border-primary">
            <AvatarImage src={driver.idPhotoUrl} alt={driver.fullName} />
            <AvatarFallback><User /></AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-xl">{driver.fullName || 'N/A'}</CardTitle>
            <CardDescription className="flex items-center gap-2 pt-1">
              <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" /> {driver.rating?.toFixed(1) || 'N/A'}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-4 text-sm flex-grow">
        <div className="flex items-center gap-3">
          <Mail className="w-5 h-5 text-muted-foreground" />
          <span>{driver.email || 'N/A'}</span>
        </div>
         <div className="flex items-center gap-3">
          <Phone className="w-5 h-5 text-muted-foreground" />
          <span>{driver.phone || 'N/A'}</span>
        </div>
         <div className="flex items-center gap-3">
          <Car className="w-5 h-5 text-muted-foreground" />
          <span>{`${driver.vehicleType || ''} ${driver.vehicleColor || ''} (${driver.vehiclePlateNumber || 'N/A'})`}</span>
        </div>
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-muted-foreground" />
           <span>Lic: {driver.licenseNumber || 'N/A'} (Exp: {driver.licenseExpiry || 'N/A'})</span>
        </div>
         <div className="flex items-center gap-3">
          <Hash className="w-5 h-5 text-muted-foreground" />
          <span>{driver.tripsCount || 0} Trips</span>
        </div>
         <div className="flex items-center gap-3">
          <Wallet className="w-5 h-5 text-muted-foreground" />
          <span>{driver.walletBalance?.toFixed(2) || '0.00'} JOD</span>
        </div>
          {driver.status && (
              <div className="flex items-center gap-3">
                  {driver.status === 'active' && <ShieldCheck className="w-5 h-5 text-green-500" />}
                  {driver.status === 'pending' && <Clock className="w-5 h-5 text-amber-500" />}
                  {driver.status === 'inactive' && <ShieldAlert className="w-5 h-5 text-red-500" />}
                  <span className={`font-bold capitalize ${
                      driver.status === 'active' ? 'text-green-600' : 
                      driver.status === 'pending' ? 'text-amber-600' : 'text-red-600'
                  }`}>
                      {driver.status === 'inactive' ? 'Suspended' : driver.status}
                  </span>
              </div>
          )}
      </CardContent>
    </Link>
    {onApprove && driver.status === 'pending' && (
      <CardFooter className="p-4 bg-muted/30 border-t">
        <Button onClick={(e) => {
            e.stopPropagation();
            onApprove(driver.id);
        }} className="w-full">
          Approve
        </Button>
      </CardFooter>
    )}
  </Card>
);

const DriverList = ({ drivers, onApprove }: { drivers: Driver[], onApprove?: (driverId: string) => void }) => {
  if (drivers.length === 0) {
    return <p className="text-center text-muted-foreground text-lg">No drivers found.</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
      {drivers.map(driver => (
        <DriverCard key={driver.id} driver={driver} onApprove={onApprove} />
      ))}
    </div>
  );
};


export default function DriverDetails() {
  const [allDrivers, setAllDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  const fetchDrivers = async () => {
    setLoading(true);
    // Mock data fetching
    setTimeout(() => {
        setAllDrivers(MOCK_DRIVERS);
        setLoading(false);
    }, 1000);
  };


  useEffect(() => {
    fetchDrivers();
  }, []);
  
  const handleApproveDriver = async (driverId: string) => {
    toast({
        title: 'Driver Approved (Demo)',
        description: `Driver ${driverId} would be approved here.`,
    });
    setAllDrivers(prevDrivers => 
      prevDrivers.map(driver => 
        driver.id === driverId ? { ...driver, status: 'active' } : driver
      ).filter(d => d.status !== 'pending')
    );
  };

  const filteredDrivers = allDrivers.filter(driver => 
    driver.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    driver.phone?.includes(searchTerm)
  );

  const activeDrivers = filteredDrivers.filter(driver => driver.status === 'active');
  const waitingListDrivers = filteredDrivers.filter(driver => driver.status === 'pending');
  const suspendedDrivers = filteredDrivers.filter(driver => driver.status === 'inactive');


  if (loading) {
    return (
      <div className="container mx-auto p-4">
        <h1 className="text-3xl font-bold mb-6">Driver Details</h1>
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
              <CardContent className="space-y-3">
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
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-center flex-grow">Driver Details</h1>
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
      <Tabs defaultValue="active-drivers" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="active-drivers">Active Drivers ({activeDrivers.length})</TabsTrigger>
          <TabsTrigger value="waiting-list">Waiting List ({waitingListDrivers.length})</TabsTrigger>
          <TabsTrigger value="suspended-drivers">Suspended ({suspendedDrivers.length})</TabsTrigger>
        </TabsList>
        <TabsContent value="active-drivers" className="mt-8">
            {activeDrivers.length === 0 ? (
                <p className="text-center text-muted-foreground text-lg py-8">No active drivers match your search.</p>
            ) : (
                <DriverList drivers={activeDrivers} />
            )}
        </TabsContent>
        <TabsContent value="waiting-list" className="mt-8">
             {waitingListDrivers.length === 0 ? (
                 <p className="text-center text-muted-foreground text-lg py-8">No drivers on the waiting list match your search.</p>
            ) : (
                <DriverList drivers={waitingListDrivers} onApprove={handleApproveDriver} />
            )}
        </TabsContent>
        <TabsContent value="suspended-drivers" className="mt-8">
             {suspendedDrivers.length === 0 ? (
                 <p className="text-center text-muted-foreground text-lg py-8">No suspended drivers match your search.</p>
            ) : (
                <DriverList drivers={suspendedDrivers} />
            )}
        </TabsContent>
      </Tabs>
       ) : (
        <p className="text-center text-muted-foreground text-lg pt-8">
          Enter a name or phone number to search for drivers.
        </p>
      )}
    </div>
  );
}
