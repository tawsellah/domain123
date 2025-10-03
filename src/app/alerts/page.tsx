'use client';

import { useState, useEffect } from 'react';
import { alertsDb } from '@/lib/firebase-alerts';
import { ref, get, set } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Save, Eye, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

type PopupConfig = {
  enabled: boolean;
  isModal: boolean;
  showCloseButton: boolean;
  icon: string; // For now, just a string name from lucide-react
  title: string;
  bodyText: string;
  ctaText: string;
  ctaLink: string;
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
        const configRef = ref(alertsDb, 'popup/config');
        const snapshot = await get(configRef);
        if (snapshot.exists()) {
          setConfig(snapshot.val());
        } else {
          setConfig(DEFAULT_CONFIG);
        }
      } catch (error) {
        console.error('Error fetching popup config:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to fetch popup configuration.',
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
      const configRef = ref(alertsDb, 'popup/config');
      await set(configRef, config);
      toast({
        title: 'Success',
        description: 'Popup configuration saved successfully.',
      });
    } catch (error) {
      console.error('Error saving config:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save popup configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof PopupConfig, value: string | boolean) => {
    setConfig((prev) => (prev ? { ...prev, [field]: value } : null));
  };
  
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
