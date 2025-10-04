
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

type AppInfo = {
    appName: string;
    packageName: string;
    versionCode: string;
    versionName: string;
};

const DEFAULT_INFO: AppInfo = {
    appName: 'Tawsellah',
    packageName: 'com.tawsellah.app',
    versionCode: '1',
    versionName: '1.0.0',
};


export default function Management() {
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchInfo = async () => {
        setLoading(true);
        try {
            // We'll assume for now that driver and customer app info are the same
            // and read from the driver DB as the source of truth.
            const appInfoRef = ref(db, 'appInfo');
            const snapshot = await get(appInfoRef);
            if (snapshot.exists()) {
                setAppInfo(snapshot.val());
            } else {
                setAppInfo(DEFAULT_INFO);
            }
        } catch (err) {
            console.error("Error fetching app info:", err);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to fetch app information.',
            });
            setAppInfo(DEFAULT_INFO);
        } finally {
            setLoading(false);
        }
    };
    fetchInfo();
  }, [toast]);


  const handleSave = async () => {
    if (!appInfo) return;
    setSaving(true);
    try {
        const driverAppInfoRef = ref(db, 'appInfo');
        const customerAppInfoRef = ref(customerDb, 'appInfo');
        
        // Save to both databases
        await Promise.all([
            set(driverAppInfoRef, appInfo),
            set(customerAppInfoRef, appInfo)
        ]);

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

  const handleInputChange = (field: keyof AppInfo, value: string) => {
    setAppInfo(prev => prev ? { ...prev, [field]: value } : null);
  };
  
  if (loading || !appInfo) {
      return (
          <div className="container mx-auto p-4 md:p-8">
              <div className="flex justify-between items-center mb-8">
                <Skeleton className="h-10 w-48" />
                <div className="flex gap-2">
                    <Skeleton className="h-10 w-28" />
                    <Skeleton className="h-10 w-24" />
                </div>
            </div>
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
                {saving ? 'Saving...' : 'Save'}
            </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
            <CardTitle>About App</CardTitle>
            <CardDescription>
                Edit the information for the driver and customer mobile apps.
            </CardDescription>
        </CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="app-name">App Name</Label>
                <Input id="app-name" value={appInfo.appName} onChange={e => handleInputChange('appName', e.target.value)} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="package-name">Package Name</Label>
                <Input id="package-name" value={appInfo.packageName} onChange={e => handleInputChange('packageName', e.target.value)} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="version-code">Version Code</Label>
                <Input id="version-code" value={appInfo.versionCode} onChange={e => handleInputChange('versionCode', e.target.value)} />
            </div>
             <div className="space-y-2">
                <Label htmlFor="version-name">Version Name</Label>
                <Input id="version-name" value={appInfo.versionName} onChange={e => handleInputChange('versionName', e.target.value)} />
            </div>
        </CardContent>
      </Card>

    </div>
  );
}
