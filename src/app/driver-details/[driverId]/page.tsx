
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { walletDb } from '@/lib/firebase-wallets';
import { ref, get, update } from 'firebase/database';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { User, Phone, Mail, Car, Star, Wallet, Hash, ShieldCheck, Calendar, ArrowLeft, BadgeCheck, Clock, ShieldAlert, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Image from 'next/image';
import { EditDriverForm, DriverFormData } from '@/components/EditDriverForm';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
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
  status?: string;
  createdAt?: number;
  idNumber?: string;
  secondaryPhone?: string;
  vehicleYear?: string;
  paymentMethods?: {
      cash: boolean;
      click: boolean;
      clickCode: string;
  }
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

export default function DriverDetailPage() {
    const [driver, setDriver] = useState<Driver | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const driverId = params.driverId as string;

    const fetchDriver = async () => {
        if (!driverId) return;
        setLoading(true);
        try {
            const driverRef = ref(db, `users/${driverId}`);
            const walletRef = ref(walletDb, `wallets/${driverId}`);

            const [driverSnapshot, walletSnapshot] = await Promise.all([get(driverRef), get(walletRef)]);
            
            if (driverSnapshot.exists()) {
                const driverData = driverSnapshot.val();
                const walletData = walletSnapshot.exists() ? walletSnapshot.val() : { walletBalance: 0 };
                
                setDriver({ 
                    id: driverSnapshot.key, 
                    ...driverData,
                    walletBalance: walletData.walletBalance
                });
            } else {
                setError('Driver not found.');
            }
        } catch (err: any) {
            setError(err.message || 'Failed to fetch driver details.');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDriver();
    }, [driverId]);

    const handleUpdateDriver = async (data: DriverFormData) => {
        if (!driverId) return;
        try {
            const { walletBalance, ...driverData } = data;

            const driverRef = ref(db, `users/${driverId}`);
            const walletRef = ref(walletDb, `wallets/${driverId}`);

            const updatePromises = [];
            updatePromises.push(update(driverRef, driverData));
            
            if(walletBalance !== undefined) {
                updatePromises.push(update(walletRef, { walletBalance }));
            }

            await Promise.all(updatePromises);
            
            toast({
                title: 'Success',
                description: 'Driver details updated successfully.',
            });
            setIsEditDialogOpen(false);
            await fetchDriver(); // Refetch data to show updates
        } catch (err: any) {
            console.error(err);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: err.message || 'Failed to update driver details.',
            });
        }
    };


    if (loading) {
        return (
            <div className="container mx-auto p-4 md:p-8">
                <div className="flex items-center mb-6">
                    <div className="h-10 w-24 bg-muted rounded"></div>
                </div>
                <Card className="animate-pulse">
                    <CardHeader>
                        <div className="flex flex-col md:flex-row items-center gap-6">
                            <div className="w-32 h-32 bg-muted rounded-full"></div>
                            <div className="space-y-3">
                                <div className="h-8 w-64 bg-muted rounded"></div>
                                <div className="h-5 w-48 bg-muted rounded"></div>
                                <div className="h-5 w-32 bg-muted rounded"></div>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[...Array(9)].map((_, i) => (
                            <div key={i} className="space-y-2">
                                <div className="h-4 w-24 bg-muted rounded"></div>
                                <div className="h-5 w-40 bg-muted rounded"></div>
                            </div>
                        ))}
                    </CardContent>
                </Card>
            </div>
        );
    }
    
    if (error) {
        return (
            <div className="container mx-auto p-4 text-center">
                <Button onClick={() => router.back()} variant="ghost" className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to list
                </Button>
                <h1 className="text-3xl font-bold mb-8 text-destructive">Error</h1>
                <p className="text-destructive-foreground bg-destructive p-4 rounded-md">{error}</p>
            </div>
        );
    }

    if (!driver) {
        return (
             <div className="container mx-auto p-4 text-center">
                 <Button onClick={() => router.back()} variant="ghost" className="mb-4">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to list
                </Button>
                <p>No driver data found.</p>
            </div>
        );
    }

    const getStatusIcon = () => {
        switch (driver.status) {
            case 'active':
                return <BadgeCheck className="text-green-500" />;
            case 'pending':
                return <Clock className="text-amber-500" />;
            default:
                return <ShieldAlert className="text-red-500" />;
        }
    }


    return (
        <div className="bg-muted/40 min-h-screen">
            <div className="container mx-auto p-4 md:p-8">
                <Button onClick={() => router.back()} variant="ghost" className="mb-6">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back to List
                </Button>

                <Card className="overflow-hidden shadow-xl">
                    <CardHeader className="bg-background border-b p-6">
                        <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
                            <Avatar className="h-32 w-32 border-4 border-primary shadow-md">
                                <AvatarImage src={driver.idPhotoUrl} alt={driver.fullName} />
                                <AvatarFallback><User size={64}/></AvatarFallback>
                            </Avatar>
                            <div className="flex-grow">
                                <CardTitle className="text-3xl font-bold">{driver.fullName}</CardTitle>
                                <CardDescription className="text-lg text-muted-foreground">{driver.email}</CardDescription>
                                <div className="flex items-center justify-center md:justify-start gap-4 mt-2">
                                     <div className="flex items-center gap-1 text-yellow-500">
                                        <Star className="w-5 h-5 fill-current" />
                                        <span className="font-bold text-lg">{driver.rating?.toFixed(1) || 'N/A'}</span>
                                    </div>
                                    <div className="flex items-center gap-2 font-medium capitalize">
                                        {getStatusIcon()}
                                        <span>{driver.status}</span>
                                    </div>
                                </div>
                            </div>
                             <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="lg">
                                        <Pencil className="mr-2 h-4 w-4" /> Edit
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-[600px]">
                                    <DialogHeader>
                                        <DialogTitle>Edit Driver Details</DialogTitle>
                                    </DialogHeader>
                                    {driver && <EditDriverForm driver={driver} onSubmit={handleUpdateDriver} />}
                                </DialogContent>
                            </Dialog>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 md:p-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-6">
                            <h3 className="text-xl font-semibold col-span-full border-b pb-2 mb-2">Personal Information</h3>
                            <DetailItem icon={<User />} label="Full Name" value={driver.fullName} />
                            <DetailItem icon={<Mail />} label="Email" value={driver.email} />
                            <DetailItem icon={<Phone />} label="Primary Phone" value={driver.phone} />
                             <DetailItem icon={<Phone />} label="Secondary Phone" value={driver.secondaryPhone} />
                            <DetailItem icon={<Hash />} label="ID Number" value={driver.idNumber} />
                            <DetailItem icon={<Calendar />} label="Created At" value={driver.createdAt ? new Date(driver.createdAt).toLocaleDateString() : 'N/A'} />
                            
                             <h3 className="text-xl font-semibold col-span-full border-b pb-2 mb-2 mt-4">Vehicle Information</h3>
                            <DetailItem icon={<Car />} label="Vehicle Type" value={driver.vehicleType} />
                             <DetailItem icon={<Car />} label="Vehicle Color" value={driver.vehicleColor} />
                             <DetailItem icon={<Car />} label="Vehicle Year" value={driver.vehicleYear} />
                            <DetailItem icon={<Hash />} label="Plate Number" value={driver.vehiclePlateNumber} />
                            
                             <h3 className="text-xl font-semibold col-span-full border-b pb-2 mb-2 mt-4">License Information</h3>
                            <DetailItem icon={<ShieldCheck />} label="License Number" value={driver.licenseNumber} />
                            <DetailItem icon={<Calendar />} label="License Expiry" value={driver.licenseExpiry} />
                            
                             <h3 className="text-xl font-semibold col-span-full border-b pb-2 mb-2 mt-4">Financial & Trip Information</h3>
                             <DetailItem icon={<Wallet />} label="Wallet Balance" value={`${driver.walletBalance?.toFixed(2) || '0.00'} JOD`} />
                             <DetailItem icon={<Hash />} label="Trip Count" value={driver.tripsCount || 0} />
                        </div>
                        
                        {driver.idPhotoUrl && (
                             <div className="mt-8">
                                <h3 className="text-xl font-semibold border-b pb-2 mb-4">ID Photo</h3>
                                <div className="relative w-full max-w-sm h-64 rounded-lg overflow-hidden border-2 border-dashed">
                                     <Image src={driver.idPhotoUrl} alt="ID Photo" layout="fill" objectFit="contain" />
                                </div>
                            </div>
                        )}
                        
                        {driver.paymentMethods && (
                            <div className="mt-8">
                                <h3 className="text-xl font-semibold border-b pb-2 mb-4">Payment Methods</h3>
                                <div className="flex gap-4">
                                   {driver.paymentMethods.cash && <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800">Cash</span>}
                                   {driver.paymentMethods.click && <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">Click</span>}
                                </div>
                                {driver.paymentMethods.click && <DetailItem icon={<Hash/>} label="Click Code" value={driver.paymentMethods.clickCode}/>}
                            </div>
                        )}

                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
