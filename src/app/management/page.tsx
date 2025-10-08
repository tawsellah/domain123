
'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft, Save, Loader2, FileDown } from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { customerDb } from '@/lib/firebase-customers';
import { codesDb } from '@/lib/firebase-codes';
import { ref, get, set, push, serverTimestamp } from 'firebase/database';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import * as XLSX from 'xlsx';

type AppInfo = {
    appName: string;
    packageName: string;
    versionCode: string;
    versionName: string;
    splashScreenType: 'url' | 'html';
    splashScreenContent: string;
    splashScreenDuration: number;
};

const DEFAULT_INFO: AppInfo = {
    appName: 'Tawsellah',
    packageName: 'com.tawsellah.app',
    versionCode: '1',
    versionName: '1.0.0',
    splashScreenType: 'url',
    splashScreenContent: '',
    splashScreenDuration: 3000,
};


export default function Management() {
  const [driverAppInfo, setDriverAppInfo] = useState<AppInfo | null>(null);
  const [customerAppInfo, setCustomerAppInfo] = useState<AppInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const [numberOfCodes, setNumberOfCodes] = useState(10);
  const [codeAmount, setCodeAmount] = useState(1);
  const [generatingCodes, setGeneratingCodes] = useState(false);


  useEffect(() => {
    const fetchInfo = async () => {
        setLoading(true);
        try {
            const driverKeys: (keyof AppInfo)[] = ['appName', 'packageName', 'versionCode', 'versionName', 'splashScreenType', 'splashScreenContent', 'splashScreenDuration'];
            const customerKeys: (keyof AppInfo)[] = ['appName', 'packageName', 'versionCode', 'versionName', 'splashScreenType', 'splashScreenContent', 'splashScreenDuration'];
            
            const driverPaths = driverKeys.map(p => ref(db, p));
            const customerPaths = customerKeys.map(p => ref(customerDb, p));
            
            const [driverSnapshots, customerSnapshots] = await Promise.all([
                Promise.all(driverPaths.map(p => get(p))),
                Promise.all(customerPaths.map(p => get(p)))
            ]);

            const driverData: AppInfo = {
                appName: driverSnapshots[0].val() ?? DEFAULT_INFO.appName,
                packageName: driverSnapshots[1].val() ?? DEFAULT_INFO.packageName,
                versionCode: driverSnapshots[2].val() ?? DEFAULT_INFO.versionCode,
                versionName: driverSnapshots[3].val() ?? DEFAULT_INFO.versionName,
                splashScreenType: driverSnapshots[4].val() ?? DEFAULT_INFO.splashScreenType,
                splashScreenContent: driverSnapshots[5].val() ?? DEFAULT_INFO.splashScreenContent,
                splashScreenDuration: driverSnapshots[6].val() ?? DEFAULT_INFO.splashScreenDuration,
            };

             const customerData: AppInfo = {
                appName: customerSnapshots[0].val() ?? DEFAULT_INFO.appName,
                packageName: customerSnapshots[1].val() ?? DEFAULT_INFO.packageName,
                versionCode: customerSnapshots[2].val() ?? DEFAULT_INFO.versionCode,
                versionName: customerSnapshots[3].val() ?? DEFAULT_INFO.versionName,
                splashScreenType: customerSnapshots[4].val() ?? DEFAULT_INFO.splashScreenType,
                splashScreenContent: customerSnapshots[5].val() ?? DEFAULT_INFO.splashScreenContent,
                splashScreenDuration: customerSnapshots[6].val() ?? DEFAULT_INFO.splashScreenDuration,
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

  const handleDriverInputChange = (field: keyof AppInfo, value: string | number) => {
    setDriverAppInfo(prev => prev ? { ...prev, [field]: value } : null);
  };
  
  const handleCustomerInputChange = (field: keyof AppInfo, value: string | number) => {
    setCustomerAppInfo(prev => prev ? { ...prev, [field]: value } : null);
  };
  
  const handleGenerateCodes = async () => {
    if (numberOfCodes <= 0 || codeAmount <= 0) {
        toast({
            variant: 'destructive',
            title: 'Invalid Input',
            description: 'Number of codes and amount must be greater than zero.'
        });
        return;
    }
    setGeneratingCodes(true);

    try {
        const codesRef = ref(codesDb, 'topUpCodes');
        const generatedCodes = [];

        for (let i = 0; i < numberOfCodes; i++) {
            const newCodeRef = push(codesRef);
            const code = Math.random().toString(36).substring(2, 10).toUpperCase();
            
            const newCodeData = {
                amount: codeAmount,
                code: code,
                createdAt: serverTimestamp(),
                status: 'unused',
                driverId: null,
                usedAt: null,
            };
            
            await set(newCodeRef, newCodeData);
            generatedCodes.push({ Code: code, Amount: codeAmount });
        }

        toast({
            title: 'Success!',
            description: `${numberOfCodes} codes have been generated successfully.`
        });
        
        // Export to Excel
        const worksheet = XLSX.utils.json_to_sheet(generatedCodes);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Top-up Codes");
        XLSX.writeFile(workbook, `TopUpCodes_${new Date().toISOString()}.xlsx`);


    } catch (error: any) {
        console.error("Error generating codes:", error);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Failed to generate codes.'
        });
    } finally {
        setGeneratingCodes(false);
    }
  };

  const renderInfoCard = (
      title: string,
      description: string,
      appInfo: AppInfo,
      handler: (field: keyof AppInfo, value: any) => void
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

  const renderSplashScreenCard = (
    title: string,
    appInfo: AppInfo,
    handler: (field: keyof AppInfo, value: string | number) => void
  ) => {
      return (
        <Card>
            <CardHeader>
                <CardTitle>{title} Splash Screen</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
                 <div className="space-y-2">
                    <Label>Splash Screen Type</Label>
                    <RadioGroup 
                        value={appInfo.splashScreenType} 
                        onValueChange={(value: 'url' | 'html') => handler('splashScreenType', value)}
                        className="flex gap-4"
                    >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="url" id={`${title}-type-url`} />
                            <Label htmlFor={`${title}-type-url`}>URL</Label>
                        </div>
                         <div className="flex items-center space-x-2">
                            <RadioGroupItem value="html" id={`${title}-type-html`} />
                            <Label htmlFor={`${title}-type-html`}>HTML</Label>
                        </div>
                    </RadioGroup>
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`${title}-splash-content`}>Splash Screen Content</Label>
                    <Textarea 
                        id={`${title}-splash-content`}
                        value={appInfo.splashScreenContent} 
                        onChange={e => handler('splashScreenContent', e.target.value)} 
                        placeholder={appInfo.splashScreenType === 'url' ? 'https://example.com/splash.png' : '<div>...</div>'}
                        rows={4}
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor={`${title}-splash-duration`}>Splash Screen Duration (ms)</Label>
                    <Input 
                        id={`${title}-splash-duration`}
                        type="number"
                        value={appInfo.splashScreenDuration} 
                        onChange={e => handler('splashScreenDuration', parseInt(e.target.value, 10))} 
                        placeholder="e.g., 3000"
                    />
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
        <div className="grid md:grid-cols-2 gap-8">
            {driverAppInfo && renderSplashScreenCard(
                "Driver App",
                driverAppInfo,
                handleDriverInputChange
            )}
            {customerAppInfo && renderSplashScreenCard(
                "Customer App",
                customerAppInfo,
                handleCustomerInputChange
            )}
        </div>
        <Card>
            <CardHeader>
                <CardTitle>Top-up Code Generation</CardTitle>
                <CardDescription>Generate bulk top-up codes and export them to Excel.</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="number-of-codes">Number of Codes</Label>
                    <Input 
                        id="number-of-codes" 
                        type="number"
                        value={numberOfCodes}
                        onChange={(e) => setNumberOfCodes(Number(e.target.value))}
                        placeholder="e.g., 100"
                    />
                </div>
                <div className="space-y-2">
                    <Label htmlFor="code-amount">Amount (Value) per Code</Label>
                     <Input 
                        id="code-amount" 
                        type="number"
                        value={codeAmount}
                        onChange={(e) => setCodeAmount(Number(e.target.value))}
                        placeholder="e.g., 5"
                    />
                </div>
            </CardContent>
            <CardContent>
                <Button onClick={handleGenerateCodes} disabled={generatingCodes} className="w-full">
                    {generatingCodes ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileDown className="mr-2 h-4 w-4" />}
                    {generatingCodes ? 'Generating...' : 'Generate Codes & Export'}
                </Button>
            </CardContent>
        </Card>
      </div>

    </div>
  );
}
