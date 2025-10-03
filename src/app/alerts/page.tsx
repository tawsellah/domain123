
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Save, Eye, RefreshCw, Calendar as CalendarIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { db } from '@/lib/firebase';
import { customerDb } from '@/lib/firebase-customers';
import { ref, get, set } from 'firebase/database';

type PopupConfig = {
  enabled: boolean;
  isModal: boolean;
  showCloseButton: boolean;
  icon: string;
  title: string;
  bodyText: string;
  ctaText: string;
  ctaLink: string;
  targetAudience: 'drivers' | 'customers' | 'both';
  startDate: number | null; // Storing as timestamp
  endDate: number | null; // Storing as timestamp
};

const DEFAULT_CONFIG: PopupConfig = {
  enabled: false,
  isModal: true,
  showCloseButton: true,
  icon: 'RefreshCw',
  title: 'Update Available',
  bodyText: 'A new version of the app is available. Please update to get the latest features and bug fixes. Version: 2.0.0',
  ctaText: 'Update Now',
  ctaLink: 'https://example.com/update',
  targetAudience: 'both',
  startDate: new Date().getTime(),
  endDate: null,
};

export default function AlertsPage() {
  const [config, setConfig] = useState<PopupConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchConfig = async () => {
        setLoading(true);
        try {
            // Fetch from one source of truth, e.g., the driver DB
            const alertRef = ref(db, 'Alerts');
            const snapshot = await get(alertRef);
            if (snapshot.exists()) {
                setConfig(snapshot.val());
            } else {
                setConfig(DEFAULT_CONFIG);
            }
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
      const driverAlertRef = ref(db, 'Alerts');
      const customerAlertRef = ref(customerDb, 'Alerts');
      
      const audience = config.targetAudience;

      // Create a promise array to hold all database operations
      const promises: Promise<void>[] = [];
      
      if (audience === 'drivers' || audience === 'both') {
          promises.push(set(driverAlertRef, config));
      }
      if (audience === 'customers' || audience === 'both') {
          promises.push(set(customerAlertRef, config));
      }

      // If audience is neither, maybe clear them? For now, we just save based on selection.
      if (audience === 'drivers') {
          promises.push(set(customerAlertRef, null)); // Or set enabled to false
      } else if (audience === 'customers') {
          promises.push(set(driverAlertRef, null)); // Or set enabled to false
      }

      await Promise.all(promises);

      toast({
        title: 'Success',
        description: 'Popup configuration saved successfully.',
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
    setConfig((prev) => (prev ? { ...prev, [field]: finalValue } : null));
  };

  const handleAudienceChange = (value: string) => {
    setConfig((prev) => (prev ? { ...prev, targetAudience: value as PopupConfig['targetAudience'] } : null));
  };
  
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
            <div className="space-y-2">
                <Label>Target Audience</Label>
                 <Tabs value={config.targetAudience} onValueChange={handleAudienceChange} className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="drivers">Drivers</TabsTrigger>
                        <TabsTrigger value="customers">Customers</TabsTrigger>
                        <TabsTrigger value="both">Both</TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-4">
                <div>
                    <Label htmlFor="popup-enabled" className="font-bold">Enable Popup</Label>
                    <p className="text-sm text-muted-foreground">Turn the popup on or off for all users.</p>
                </div>
                <Switch
                    id="popup-enabled"
                    checked={config.enabled}
                    onCheckedChange={(checked) => handleInputChange('enabled', checked)}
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

        {/* Preview Card */}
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
