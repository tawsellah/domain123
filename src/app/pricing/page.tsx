
'use client';

import { useState, useEffect } from 'react';
import { pricingDb } from '@/lib/firebase-pricing';
import { ref, get, set } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Save, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import Link from 'next/link';

type CommissionTier = {
  commissionFixed: number;
  commissionFixedEnabled: boolean;
  commissionPercentage: number;
  commissionPercentageEnabled: boolean;
};

type PricingConfig = {
  [vehicleType: string]: CommissionTier;
};

const DEFAULT_PRICING: PricingConfig = {
  Sedan: {
    commissionFixed: 1,
    commissionFixedEnabled: true,
    commissionPercentage: 15,
    commissionPercentageEnabled: true,
  },
};

export default function PricingPage() {
  const [pricing, setPricing] = useState<PricingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchPricing = async () => {
      setLoading(true);
      try {
        const pricingRef = ref(pricingDb, 'pricing/default');
        const snapshot = await get(pricingRef);
        if (snapshot.exists()) {
          const data = snapshot.val();
          // Check if data matches the new structure, otherwise use default
          const firstKey = Object.keys(data)[0];
          if (firstKey && 'commissionFixed' in data[firstKey] && 'commissionPercentage' in data[firstKey]) {
            // Ensure boolean enabled flags exist
            const sanitizedData = Object.keys(data).reduce((acc, key) => {
              acc[key] = {
                ...data[key],
                commissionFixedEnabled: data[key].commissionFixedEnabled !== false, // default to true
                commissionPercentageEnabled: data[key].commissionPercentageEnabled !== false, // default to true
              };
              return acc;
            }, {} as PricingConfig);
            setPricing(sanitizedData);
          } else {
             setPricing(DEFAULT_PRICING);
          }
        } else {
          // If no config exists, use a default one
          setPricing(DEFAULT_PRICING);
        }
      } catch (error) {
        console.error('Error fetching pricing:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to fetch pricing configuration.',
        });
      } finally {
        setLoading(false);
      }
    };
    fetchPricing();
  }, [toast]);

  const handleSave = async () => {
    if (!pricing) return;
    setSaving(true);
    try {
      const pricingRef = ref(pricingDb, 'pricing/default');
      await set(pricingRef, pricing);
      toast({
        title: 'Success',
        description: 'Pricing configuration saved successfully.',
      });
    } catch (error) {
      console.error('Error saving pricing:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save pricing configuration.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (vehicle: string, field: keyof Omit<CommissionTier, 'commissionFixedEnabled' | 'commissionPercentageEnabled'>, value: any) => {
    setPricing((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        [vehicle]: {
          ...prev[vehicle],
          [field]: Number(value),
        },
      };
    });
  };

  const handleSwitchChange = (vehicle: string, field: 'commissionFixedEnabled' | 'commissionPercentageEnabled', checked: boolean) => {
     setPricing((prev) => {
      if (!prev) return null;
      return {
        ...prev,
        [vehicle]: {
          ...prev[vehicle],
          [field]: checked,
        },
      };
    });
  }
  
  if (loading) {
    return <div className="container mx-auto p-8"><Skeleton className="h-64 w-full" /></div>;
  }

  if (!pricing) {
    return <div className="container mx-auto p-8">No pricing configuration found.</div>;
  }

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
            <h1 className="text-3xl font-bold">Commission Management</h1>
            <p className="text-muted-foreground">Commission = Fixed Value + Percentage Value</p>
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

      <div className="space-y-8">
        {Object.keys(pricing).map((vehicle) => {
          const tier = pricing[vehicle];
          return (
            <Card key={vehicle}>
              <CardHeader>
                <CardTitle>{vehicle} Commission</CardTitle>
                <CardDescription>Set the commission parameters for {vehicle} vehicles.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor={`fixed-${vehicle}`}>Fixed Commission (JOD)</Label>
                        <Switch
                            id={`fixed-switch-${vehicle}`}
                            checked={tier.commissionFixedEnabled}
                            onCheckedChange={(checked) => handleSwitchChange(vehicle, 'commissionFixedEnabled', checked)}
                        />
                    </div>
                    <Input
                      id={`fixed-${vehicle}`}
                      type="number"
                      value={tier.commissionFixed}
                      onChange={(e) => handleInputChange(vehicle, 'commissionFixed', e.target.value)}
                      placeholder="e.g., 1"
                      disabled={!tier.commissionFixedEnabled}
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                        <Label htmlFor={`percentage-${vehicle}`}>Percentage Commission (%)</Label>
                         <Switch
                            id={`percentage-switch-${vehicle}`}
                            checked={tier.commissionPercentageEnabled}
                            onCheckedChange={(checked) => handleSwitchChange(vehicle, 'commissionPercentageEnabled', checked)}
                        />
                    </div>
                    <Input
                      id={`percentage-${vehicle}`}
                      type="number"
                      value={tier.commissionPercentage}
                      onChange={(e) => handleInputChange(vehicle, 'commissionPercentage', e.target.value)}
                      placeholder="e.g., 15"
                      disabled={!tier.commissionPercentageEnabled}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

    