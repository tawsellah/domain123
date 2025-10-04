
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
  enabled: boolean;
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
  enabled: false,
  isModal: true,
  showCloseButton: true,
  icon: 'RefreshCw',
  title: 'Update Available',
  bodyText: 'A new version of the app is available. Please update to get the latest features and bug fixes.',
  ctaText: 'Update Now',
  ctaLink: 'https://example.com/update',
  startDate: new Date().getTime(),
  endDate: null,
};

export default function AlertsPage() {
  const [driverConfig, setDriverConfig] = useState<PopupConfig | null>(null);
  const [customerConfig, setCustomerConfig] = useState<PopupConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('drivers');
  const { toast } = useToast();

  const activeConfig = activeTab === 'drivers' ? driverConfig : customerConfig;
  const setActiveConfig = activeTab === 'drivers' ? setDriverConfig : setCustomerConfig;

  useEffect(() => {
    const fetchConfig = async () => {
        setLoading(true);
        try {
            const driverAlertRef = ref(db, 'Alerts');
            const customerAlertRef = ref(customerDb, 'Alerts');

            const [driverSnapshot, customerSnapshot] = await Promise.all([get(driverAlertRef), get(customerAlertRef)]);

            const driverData = driverSnapshot.exists() ? driverSnapshot.val() : {};
            const customerData = customerSnapshot.exists() ? customerSnapshot.val() : {};

            setDriverConfig({ ...DEFAULT_CONFIG, ...driverData });
            setCustomerConfig({ ...DEFAULT_CONFIG, ...customerData });

        } catch (err) {
            console.error("Error fetching alert config:", err);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Failed to fetch alert configuration.',
            });
            setDriverConfig(DEFAULT_CONFIG);
            setCustomerConfig(DEFAULT_CONFIG);
        } finally {
            setLoading(false);
        }
    };
    fetchConfig();
  }, [toast]);

  const handleSave = async () => {
    if (!driverConfig || !customerConfig) return;
    setSaving(true);
    
    try {
      const driverAlertRef = ref(db, 'Alerts');
      const customerAlertRef = ref(customerDb, 'Alerts');

      await Promise.all([
          set(driverAlertRef, driverConfig),
          set(customerAlertRef, customerConfig)
      ]);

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

  const handleInputChange = (field: keyof PopupConfig, value: string | boolean | Date | null) => {
    let finalValue = value;
    if (value instanceof Date) {
        finalValue = value.getTime();
    } else if (value === null && (field === 'startDate' || field === 'endDate')) {
        finalValue = null;
    }
    setActiveConfig((prev) => (prev ? { ...prev, [field]: finalValue } : null));
  };
  
  const selectedStartDate = activeConfig?.startDate ? new Date(activeConfig.startDate) : null;
  const selectedEndDate = activeConfig?.endDate ? new Date(activeConfig.endDate) : null;

  if (loading || !driverConfig || !customerConfig) {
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
  
  const renderConfigForm = (config: PopupConfig | null, audience: 'drivers' | 'customers') => {
      if (!config) return null;
      
      const setConfig = audience === 'drivers' ? setDriverConfig : setCustomerConfig;
      const startDate = config.startDate ? new Date(config.startDate) : null;
      const endDate = config.endDate ? new Date(config.endDate) : null;
      
      const handleValueChange = (field: keyof PopupConfig, value: any) => {
          let finalValue = value;
          if (value instanceof Date) finalValue = value.getTime();
          else if (value === null && (field === 'startDate' || field === 'endDate')) finalValue = null;
          setConfig(prev => prev ? {...prev, [field]: finalValue} : null);
      }

      return (
          <div className="space-y-6">
                <div className="flex items-center justify-between rounded-lg border p-4">
                    <div>
                        <Label htmlFor={`${audience}-enabled-tab`} className="font-bold">Enable Popup for {audience === 'drivers' ? 'Drivers' : 'Customers'}</Label>
                        <p className="text-sm text-muted-foreground">Turn the popup on or off.</p>
                    </div>
                    <Switch
                        id={`${audience}-enabled-tab`}
                        checked={config.enabled}
                        onCheckedChange={(checked) => handleValueChange('enabled', checked)}
                    />
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label htmlFor="start-date">Start Date & Time</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                            <Button
                                variant={"outline"}
                                className={cn(
                                "w-full justify-start text-left font-normal",
                                !startDate && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {startDate ? format(startDate, "PPP") : <span>Pick a date</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={startDate ?? undefined}
                                onSelect={(date) => handleValueChange('startDate', date ?? null)}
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
                                !endDate && "text-muted-foreground"
                                )}
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {endDate ? format(endDate, "PPP") : <span>Pick a date</span>}
                            </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                            <Calendar
                                mode="single"
                                selected={endDate ?? undefined}
                                onSelect={(date) => handleValueChange('endDate', date ?? null)}
                                disabled={(date) =>
                                    startDate ? date < startDate : false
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
                    onChange={(e) => handleValueChange('title', e.target.value)}
                    placeholder="e.g., Update Available"
                />
                </div>
                
                <div className="space-y-2">
                <Label htmlFor="body-text">Body Text</Label>
                <Textarea
                    id="body-text"
                    value={config.bodyText}
                    onChange={(e) => handleValueChange('bodyText', e.target.value)}
                    placeholder="Describe the update..."
                    rows={4}
                />
                </div>
                
                <div className="space-y-2">
                <Label htmlFor="cta-text">CTA Button Text</Label>
                <Input
                    id="cta-text"
                    value={config.ctaText}
                    onChange={(e) => handleValueChange('ctaText', e.target.value)}
                    placeholder="e.g., Update Now"
                />
                </div>

                <div className="space-y-2">
                <Label htmlFor="cta-link">CTA Button Link</Label>
                <Input
                    id="cta-link"
                    type="url"
                    value={config.ctaLink}
                    onChange={(e) => handleValueChange('ctaLink', e.target.value)}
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
                        onCheckedChange={(checked) => handleValueChange('showCloseButton', checked)}
                    />
                </div>
          </div>
      )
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
            {saving ? 'Saving...' : 'Save All Configurations'}
          </Button>
        </div>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Popup Configuration</CardTitle>
            <CardDescription>Select an audience and customize their popup.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="drivers">Drivers</TabsTrigger>
                    <TabsTrigger value="customers">Customers</TabsTrigger>
                </TabsList>

                <TabsContent value="drivers" className="pt-4">
                    {renderConfigForm(driverConfig, 'drivers')}
                </TabsContent>
                <TabsContent value="customers" className="pt-4">
                    {renderConfigForm(customerConfig, 'customers')}
                </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Live Preview</CardTitle>
                <CardDescription>Preview for the <span className='font-bold capitalize'>{activeTab}</span> audience.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="relative w-full min-h-[400px] rounded-xl bg-muted p-6 flex items-center justify-center">
                    {activeConfig && activeConfig.enabled ? (
                        <div className="w-full max-w-sm bg-background rounded-lg shadow-2xl p-6 text-center">
                            {activeConfig.showCloseButton && (
                                <button className="absolute top-2 right-2 text-muted-foreground">&times;</button>
                            )}
                            <div className="flex justify-center mb-4">
                                <RefreshCw className="w-12 h-12 text-primary" />
                            </div>
                            <h2 className="text-xl font-bold mb-2">{activeConfig.title}</h2>
                            <p className="text-sm text-muted-foreground mb-6 whitespace-pre-wrap">{activeConfig.bodyText}</p>
                            <Button asChild className="w-full">
                                <a href={activeConfig.ctaLink} target="_blank" rel="noopener noreferrer">{activeConfig.ctaText}</a>
                            </Button>
                        </div>
                    ) : (
                        <div className="text-center text-muted-foreground">
                            <Eye className="w-12 h-12 mx-auto mb-4" />
                            <p>Popup is currently disabled for {activeTab}.</p>
                            <p className="text-xs">Enable it in the configuration tab to see a preview.</p>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
