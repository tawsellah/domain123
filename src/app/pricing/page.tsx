
'use client';

import { useState, useEffect } from 'react';
import { pricingDb } from '@/lib/firebase-pricing';
import { ref, get, set, push, remove } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trash2, PlusCircle, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

type Fee = {
  id: string;
  name: string;
  type: 'fixed' | 'percentage';
  value: number;
};

type VehicleTier = {
  baseFare: number;
  distanceRate: number;
  durationRate: number;
  fees: Fee[];
};

type PricingConfig = {
  [vehicleType: string]: VehicleTier;
};

const DEFAULT_PRICING: PricingConfig = {
  Sedan: {
    baseFare: 5,
    distanceRate: 1.5,
    durationRate: 0.5,
    fees: [],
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
          setPricing(snapshot.val());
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

  const handleInputChange = (vehicle: string, field: keyof VehicleTier, value: any) => {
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

  const handleFeeChange = (vehicle: string, feeId: string, field: keyof Fee, value: any) => {
    setPricing((prev) => {
      if (!prev) return null;
      const vehicleTier = prev[vehicle];
      const updatedFees = (vehicleTier.fees || []).map((fee) => {
        if (fee.id === feeId) {
          return { ...fee, [field]: field === 'type' || field === 'name' ? value : Number(value) };
        }
        return fee;
      });
      return {
        ...prev,
        [vehicle]: {
          ...vehicleTier,
          fees: updatedFees,
        },
      };
    });
  };

  const addFee = (vehicle: string) => {
    setPricing((prev) => {
      if (!prev) return null;
      const newFee: Fee = {
        id: `new_${Date.now()}`,
        name: 'New Fee',
        type: 'fixed',
        value: 0,
      };
      const vehicleTier = prev[vehicle];
      return {
        ...prev,
        [vehicle]: {
          ...vehicleTier,
          fees: [...(vehicleTier.fees || []), newFee],
        },
      };
    });
  };

  const removeFee = (vehicle: string, feeId: string) => {
    setPricing((prev) => {
      if (!prev) return null;
      const vehicleTier = prev[vehicle];
      return {
        ...prev,
        [vehicle]: {
          ...vehicleTier,
          fees: (vehicleTier.fees || []).filter((fee) => fee.id !== feeId),
        },
      };
    });
  };

  if (loading) {
    return <div className="container mx-auto p-8"><Skeleton className="h-96 w-full" /></div>;
  }

  if (!pricing) {
    return <div className="container mx-auto p-8">No pricing configuration found.</div>;
  }

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
            <h1 className="text-3xl font-bold">Pricing Management</h1>
            <p className="text-muted-foreground">Define and manage your trip pricing rules.</p>
        </div>
        <Button onClick={handleSave} disabled={saving}>
            <Save className="mr-2 h-4 w-4" />
            {saving ? 'Saving...' : 'Save Configuration'}
        </Button>
      </div>

      <div className="space-y-8">
        {Object.keys(pricing).map((vehicle) => {
          const tier = pricing[vehicle];
          return (
            <Card key={vehicle}>
              <CardHeader>
                <CardTitle>{vehicle} Pricing</CardTitle>
                <CardDescription>Set the pricing parameters for {vehicle} vehicles.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="text-sm font-medium">Base Fare ($)</label>
                    <Input
                      type="number"
                      value={tier.baseFare}
                      onChange={(e) => handleInputChange(vehicle, 'baseFare', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Distance Rate ($/km)</label>
                    <Input
                      type="number"
                      value={tier.distanceRate}
                      onChange={(e) => handleInputChange(vehicle, 'distanceRate', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Duration Rate ($/min)</label>
                    <Input
                      type="number"
                      value={tier.durationRate}
                      onChange={(e) => handleInputChange(vehicle, 'durationRate', e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <h4 className="text-lg font-semibold mb-2">Additional Fees</h4>
                  <div className="space-y-4">
                    {(tier.fees || []).map((fee, index) => (
                      <div key={fee.id || index} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border rounded-lg items-end">
                        <div className="md:col-span-1">
                            <label className="text-sm font-medium">Fee Name</label>
                            <Input
                                type="text"
                                placeholder="e.g., Airport Surcharge"
                                value={fee.name}
                                onChange={(e) => handleFeeChange(vehicle, fee.id, 'name', e.target.value)}
                            />
                        </div>
                         <div className="md:col-span-1">
                            <label className="text-sm font-medium">Fee Type</label>
                            <Select
                                value={fee.type}
                                onValueChange={(value) => handleFeeChange(vehicle, fee.id, 'type', value)}
                            >
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="fixed">Fixed ($)</SelectItem>
                                <SelectItem value="percentage">Percentage (%)</SelectItem>
                            </SelectContent>
                            </Select>
                        </div>
                         <div className="md:col-span-1">
                           <label className="text-sm font-medium">Value</label>
                           <Input
                                type="number"
                                placeholder={fee.type === 'fixed' ? '$ Amount' : '% Value'}
                                value={fee.value}
                                onChange={(e) => handleFeeChange(vehicle, fee.id, 'value', e.target.value)}
                            />
                        </div>
                        
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeFee(vehicle, fee.id)}
                          className='self-center justify-self-end'
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    <Button variant="outline" onClick={() => addFee(vehicle)} className="mt-4">
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Fee
                    </Button>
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
