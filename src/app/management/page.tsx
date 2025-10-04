
'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { customerDb } from '@/lib/firebase-customers';
import { ref, get, set } from 'firebase/database';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';

type AppInfo = {
    appName: string;
    packageName: string;
    versionCode: string;
    versionName: string;
    splashScreen: string;
};

const DEFAULT_INFO: AppInfo = {
    appName: 'Tawsellah',
    packageName: 'com.tawsellah.app',
    versionCode: '1',
    versionName: '1.0.0',
    splashScreen: '',
};


export default function Management() {
  const [driverAppInfo, setDriverAppInfo] = useState<AppInfo | null>(null);
  const [customerAppInfo, setCustomerAppInfo] = useState<AppInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchInfo = async () => {
        setLoading(true);
        try {
            const driverPaths = ['appName', 'packageName', 'versionCode', 'versionName', 'splashScreen'].map(p => ref(db, p));
            const customerPaths = ['appName', 'packageName', 'versionCode', 'versionName', 'splashScreen'].map(p => ref(customerDb, p));
            
            const [driverSnapshots, customerSnapshots] = await Promise.all([
                Promise.all(driverPaths.map(p => get(p))),
                Promise.all(customerPaths.map(p => get(p)))
            ]);

            const driverData: AppInfo = {
                appName: driverSnapshots[0].val() || DEFAULT_INFO.appName,
                packageName: driverSnapshots[1].val() || DEFAULT_INFO.packageName,
                versionCode: driverSnapshots[2].val() || DEFAULT_INFO.versionCode,
                versionName: driverSnapshots[3].val() || DEFAULT_INFO.versionName,
                splashScreen: driverSnapshots[4].val() || DEFAULT_INFO.splashScreen,
            };

             const customerData: AppInfo = {
                appName: customerSnapshots[0].val() || DEFAULT_INFO.appName,
                packageName: customerSnapshots[1].val() || DEFAULT_INFO.packageName,
                versionCode: customerSnapshots[2].val() || DEFAULT_INFO.versionCode,
                versionName: customerSnapshots[3].val() || DEFAULT_INFO.versionName,
                splashScreen: customerSnapshots[4].val() || DEFAULT_INFO.splashScreen,
            };

            setDriverAppInfo(driverData);
            setCustomerAppInfo(customerData);

        } catch (err) {
            console.error("Error fetching app info:", err);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to fetch app information.',
            });
            setDriverAppInfo(DEFAULT_INFO);
            setCustomerAppInfo(DEFAULT_INFO);
        } finally {
            setLoading(false);
        }
    };
    fetchInfo();
  }, [toast]);


  const handleSave = async () => {
    if (!driverAppInfo || !customerAppInfo) return;
    setSaving(true);
    try {
        const driverPromises = Object.entries(driverAppInfo).map(([key, value]) => {
            return set(ref(db, key), value);
        });
        
        const customerPromises = Object.entries(customerAppInfo).map(([key, value]) => {
            return set(ref(customerDb, key), value);
        });
        
        await Promise.all([...driverPromises, ...customerPromises]);

        toast({
            title: 'Success',
            description: 'App information saved successfully.',
        });
    } catch (err: any) {
        console.error("Error saving app info:", err);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: err.message || 'Failed to save app information.',
        });
    } finally {
        setSaving(false);
    }
  };

  const handleDriverInputChange = (field: keyof AppInfo, value: string) => {
    setDriverAppInfo(prev => prev ? { ...prev, [field]: value } : null);
  };
  
  const handleCustomerInputChange = (field: keyof AppInfo, value: string) => {
    setCustomerAppInfo(prev => prev ? { ...prev, [field]: value } : null);
  };
  
  const renderInfoCard = (
      title: string,
      description: string,
      appInfo: AppInfo,
      handler: (field: keyof AppInfo, value: string) => void
  ) => {
      return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor={`${title}-app-name`}>App Name</Label>
                    <Input id={`${title}-app-name`} value={appInfo.appName} onChange={e => handler('appName', e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${title}-package-name`}>Package Name</Label>
                    <Input id={`${title}-package-name`} value={appInfo.packageName} onChange={e => handler('packageName', e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${title}-version-code`}>Version Code</Label>
                    <Input id={`${title}-version-code`} value={appInfo.versionCode} onChange={e => handler('versionCode', e.target.value)} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${title}-version-name`}>Version Name</Label>
                    <Input id={`${title}-version-name`} value={appInfo.versionName} onChange={e => handler('versionName', e.target.value)} />
                </div>
            </CardContent>
        </Card>
      )
  }

  if (loading || !driverAppInfo || !customerAppInfo) {
      return (
          <div className="container mx-auto p-4 md:p-8">
              <div className="flex justify-between items-center mb-8">
                <Skeleton className="h-10 w-48" />
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-28" />
                    <Skeleton className="h-10 w-24" />
                </div>
            </div>
            <div className="space-y-8">
             <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-40" />
                    <Skeleton className="h-4 w-64 mt-2" />
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </CardContent>
             </Card>
             <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-40" />
                    <Skeleton className="h-4 w-64 mt-2" />
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-6">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </CardContent>
             </Card>
             </div>
          </div>
      )
  }

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">App Management</h1>
        <div className="flex gap-2">
            <Button asChild variant="outline">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Home
                </Link>
            </Button>
            <Button onClick={handleSave} disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Saving...' : 'Save All'}
            </Button>
        </div>
      </div>
        
      <div className="space-y-8">
        {driverAppInfo && renderInfoCard(
            "Driver App Information",
            "Edit the information for the driver mobile app.",
            driverAppInfo,
            handleDriverInputChange
        )}
         {customerAppInfo && renderInfoCard(
            "Customer App Information",
            "Edit the information for the customer mobile app.",
            customerAppInfo,
            handleCustomerInputChange
        )}
        <Card>
            <CardHeader>
                <CardTitle>Splash Screen</CardTitle>
                <CardDescription>Set a URL or HTML code for the splash screen of each app.</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="driver-splash-screen">Driver App Splash Screen</Label>
                    <Textarea 
                        id="driver-splash-screen" 
                        value={driverAppInfo.splashScreen} 
                        onChange={e => handleDriverInputChange('splashScreen', e.target.value)} 
                        placeholder="Enter URL or HTML code"
                        rows={4}
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="customer-splash-screen">Customer App Splash Screen</Label>
                    <Textarea 
                        id="customer-splash-screen" 
                        value={customerAppInfo.splashScreen} 
                        onChange={e => handleCustomerInputChange('splashScreen', e.target.value)} 
                        placeholder="Enter URL or HTML code"
                        rows={4}
                    />
                </div>
            </CardContent>
        </Card>
      </div>

    </div>
  );
}
