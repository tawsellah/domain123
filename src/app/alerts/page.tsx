
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Save, Eye, RefreshCw, Calendar as CalendarIcon, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { db } from '@/lib/firebase';
import { customerDb } from '@/lib/firebase-customers';
import { ref, get, set } from 'firebase/database';
import Link from 'next/link';

type PopupConfig = {
  driversEnabled: boolean;
  customersEnabled: boolean;
  isModal: boolean;
  showCloseButton: boolean;
  icon: string;
  title: string;
  bodyText: string;
  ctaText: string;
  ctaLink: string;
  startDate: number | null;
  endDate: number | null;
};

const DEFAULT_CONFIG: PopupConfig = {
  driversEnabled: false,
  customersEnabled: false,
  isModal: true,
  showCloseButton: true,
  icon: 'RefreshCw',
  title: 'Update Available',
  bodyText: 'A new version of the app is available. Please update to get the latest features and bug fixes. Version: 2.0.0',
  ctaText: 'Update Now',
  ctaLink: 'https://example.com/update',
  startDate: new Date().getTime(),
  endDate: null,
};

export default function AlertsPage() {
  const [config, setConfig] = useState<PopupConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('both');
  const { toast } = useToast();

  useEffect(() => {
    const fetchConfig = async () => {
        setLoading(true);
        try {
            const driverAlertRef = ref(db, 'Alerts');
            const customerAlertRef = ref(customerDb, 'Alerts');

            const [driverSnapshot, customerSnapshot] = await Promise.all([get(driverAlertRef), get(customerAlertRef)]);

            const driverData = driverSnapshot.exists() ? driverSnapshot.val() : {};
            const customerData = customerSnapshot.exists() ? customerSnapshot.val() : {};

            const mergedConfig = {
                ...DEFAULT_CONFIG,
                ...driverData, // Driver data is the base
                ...customerData, // Customer settings overwrite if they differ (e.g., title, if saved separately later)
                driversEnabled: driverData.enabled ?? false,
                customersEnabled: customerData.enabled ?? false,
            };
            setConfig(mergedConfig);

        } catch (err) {
            console.error("Error fetching alert config:", err);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to fetch alert configuration.',
            });
            setConfig(DEFAULT_CONFIG);
        } finally {
            setLoading(false);
        }
    };
    fetchConfig();
  }, [toast]);

  const handleSave = async () => {
    if (!config) return;
    setSaving(true);
    
    try {
      const { driversEnabled, customersEnabled, ...sharedConfig } = config;
      const promises: Promise<void>[] = [];

      if (driversEnabled) {
          const driverAlertRef = ref(db, 'Alerts');
          const driverPayload = { ...sharedConfig, enabled: true };
          promises.push(set(driverAlertRef, driverPayload));
      } else {
          // If disabled, we can either remove the node or set enabled to false
          const driverAlertRef = ref(db, 'Alerts');
          promises.push(set(driverAlertRef, { ...sharedConfig, enabled: false }));
      }

      if (customersEnabled) {
          const customerAlertRef = ref(customerDb, 'Alerts');
          const customerPayload = { ...sharedConfig, enabled: true };
          promises.push(set(customerAlertRef, customerPayload));
      } else {
          const customerAlertRef = ref(customerDb, 'Alerts');
          promises.push(set(customerAlertRef, { ...sharedConfig, enabled: false }));
      }
      
      await Promise.all(promises);

      toast({
        title: 'Success',
        description: 'Popup configurations saved successfully.',
      });

    } catch (err: any) {
        console.error("Error saving alert config:", err);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: err.message || 'Failed to save configuration.',
        });
    } finally {
        setSaving(false);
    }
  };

  const handleInputChange = (field: keyof Omit<PopupConfig, 'driversEnabled' | 'customersEnabled'>, value: string | boolean | Date | null) => {
    let finalValue = value;
    if (value instanceof Date) {
        finalValue = value.getTime();
    } else if (value === null && (field === 'startDate' || field === 'endDate')) {
        finalValue = null;
    }
    setConfig((prev) => (prev ? { ...prev, [field]: finalValue } : null));
  };
  
  const handleEnabledChange = (audience: 'drivers' | 'customers', checked: boolean) => {
    const field = audience === 'drivers' ? 'driversEnabled' : 'customersEnabled';
    setConfig((prev) => (prev ? { ...prev, [field]: checked } : null));
  }

  const selectedStartDate = config?.startDate ? new Date(config.startDate) : null;
  const selectedEndDate = config?.endDate ? new Date(config.endDate) : null;

  if (loading || !config) {
    return (
        <div className="container mx-auto p-8 space-y-8">
            <div className="flex items-center justify-between">
                <Skeleton className="h-10 w-64" />
                <Skeleton className="h-10 w-24" />
            </div>
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-full mt-2" />
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Popup Alert Management</h1>
          <p className="text-muted-foreground">Control the update notification popup for your users.</p>
        </div>
        <div className="flex gap-2">
            <Button asChild variant="outline">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Home
                </Link>
            </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Saving...' : 'Save Configuration'}
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Popup Configuration</CardTitle>
            <CardDescription>Customize the content and behavior of the popup.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="drivers">Drivers</TabsTrigger>
                    <TabsTrigger value="customers">Customers</TabsTrigger>
                    <TabsTrigger value="both">Both</TabsTrigger>
                </TabsList>

                <TabsContent value="drivers" className="pt-4">
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                            <Label htmlFor="drivers-enabled-tab" className="font-bold">Enable Popup for Drivers</Label>
                            <p className="text-sm text-muted-foreground">Turn the popup on or off for drivers.</p>
                        </div>
                        <Switch
                            id="drivers-enabled-tab"
                            checked={config.driversEnabled}
                            onCheckedChange={(checked) => handleEnabledChange('drivers', checked)}
                        />
                    </div>
                </TabsContent>
                <TabsContent value="customers" className="pt-4">
                     <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                            <Label htmlFor="customers-enabled-tab" className="font-bold">Enable Popup for Customers</Label>
                            <p className="text-sm text-muted-foreground">Turn the popup on or off for customers.</p>
                        </div>
                        <Switch
                            id="customers-enabled-tab"
                            checked={config.customersEnabled}
                            onCheckedChange={(checked) => handleEnabledChange('customers', checked)}
                        />
                    </div>
                </TabsContent>
                 <TabsContent value="both" className="pt-4 space-y-4">
                    <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                            <Label htmlFor="drivers-enabled-both" className="font-bold">Enable Popup for Drivers</Label>
                        </div>
                        <Switch
                            id="drivers-enabled-both"
                            checked={config.driversEnabled}
                            onCheckedChange={(checked) => handleEnabledChange('drivers', checked)}
                        />
                    </div>
                     <div className="flex items-center justify-between rounded-lg border p-4">
                        <div>
                            <Label htmlFor="customers-enabled-both" className="font-bold">Enable Popup for Customers</Label>
                        </div>
                        <Switch
                            id="customers-enabled-both"
                            checked={config.customersEnabled}
                            onCheckedChange={(checked) => handleEnabledChange('customers', checked)}
                        />
                    </div>
                </TabsContent>
            </Tabs>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                    <Label htmlFor="start-date">Start Date & Time</Label>
                    <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn(
                            "w-full justify-start text-left font-normal",
                            !selectedStartDate && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {selectedStartDate ? format(selectedStartDate, "PPP") : <span>Pick a date</span>}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                        <Calendar
                            mode="single"
                            selected={selectedStartDate ?? undefined}
                            onSelect={(date) => handleInputChange('startDate', date ?? null)}
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="end-date">End Date & Time</Label>
                     <Popover>
                        <PopoverTrigger asChild>
                        <Button
                            variant={"outline"}
                            className={cn(
                            "w-full justify-start text-left font-normal",
                            !selectedEndDate && "text-muted-foreground"
                            )}
                        >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {selectedEndDate ? format(selectedEndDate, "PPP") : <span>Pick a date</span>}
                        </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                        <Calendar
                            mode="single"
                            selected={selectedEndDate ?? undefined}
                            onSelect={(date) => handleInputChange('endDate', date ?? null)}
                            disabled={(date) =>
                                selectedStartDate ? date < selectedStartDate : false
                            }
                            initialFocus
                        />
                        </PopoverContent>
                    </Popover>
                </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={config.title}
                onChange={(e) => handleInputChange('title', e.target.value)}
                placeholder="e.g., Update Available"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="body-text">Body Text</Label>
              <Textarea
                id="body-text"
                value={config.bodyText}
                onChange={(e) => handleInputChange('bodyText', e.target.value)}
                placeholder="Describe the update..."
                rows={4}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="cta-text">CTA Button Text</Label>
              <Input
                id="cta-text"
                value={config.ctaText}
                onChange={(e) => handleInputChange('ctaText', e.target.value)}
                placeholder="e.g., Update Now"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cta-link">CTA Button Link</Label>
              <Input
                id="cta-link"
                type="url"
                value={config.ctaLink}
                onChange={(e) => handleInputChange('ctaLink', e.target.value)}
                placeholder="https://"
              />
            </div>

             <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                    <Label htmlFor="show-close-button">Show Close Button</Label>
                    <p className="text-sm text-muted-foreground">Allow users to dismiss the popup.</p>
                </div>
                <Switch
                    id="show-close-button"
                    checked={config.showCloseButton}
                    onCheckedChange={(checked) => handleInputChange('showCloseButton', checked)}
                />
            </div>
            
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Live Preview</CardTitle>
                <CardDescription>This is how the popup will appear to users.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="relative w-full min-h-[400px] rounded-xl bg-muted p-6 flex items-center justify-center">
                    <div className="w-full max-w-sm bg-background rounded-lg shadow-2xl p-6 text-center">
                        {config.showCloseButton && (
                            <button className="absolute top-2 right-2 text-muted-foreground">&times;</button>
                        )}
                        <div className="flex justify-center mb-4">
                            <RefreshCw className="w-12 h-12 text-primary" />
                        </div>
                        <h2 className="text-xl font-bold mb-2">{config.title}</h2>
                        <p className="text-sm text-muted-foreground mb-6 whitespace-pre-wrap">{config.bodyText}</p>
                        <Button className="w-full">{config.ctaText}</Button>
                    </div>
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}

    