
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

type Rule = {
  id: string;
  variable: 'distance' | 'duration';
  operator: 'greater_than' | 'less_than';
  value: number;
  rate: number;
};

type VehicleTier = {
  baseFare: number;
  distanceRate: number;
  durationRate: number;
  rules: Rule[];
};

type PricingConfig = {
  [vehicleType: string]: VehicleTier;
};

const DEFAULT_PRICING: PricingConfig = {
  Sedan: {
    baseFare: 5,
    distanceRate: 1.5,
    durationRate: 0.5,
    rules: [],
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

  const handleRuleChange = (vehicle: string, ruleId: string, field: keyof Rule, value: any) => {
    setPricing((prev) => {
      if (!prev) return null;
      const vehicleTier = prev[vehicle];
      const updatedRules = vehicleTier.rules.map((rule) => {
        if (rule.id === ruleId) {
          return { ...rule, [field]: field === 'variable' || field === 'operator' ? value : Number(value) };
        }
        return rule;
      });
      return {
        ...prev,
        [vehicle]: {
          ...vehicleTier,
          rules: updatedRules,
        },
      };
    });
  };

  const addRule = (vehicle: string) => {
    setPricing((prev) => {
      if (!prev) return null;
      const newRule: Rule = {
        id: `new_${Date.now()}`,
        variable: 'distance',
        operator: 'greater_than',
        value: 0,
        rate: 0,
      };
      const vehicleTier = prev[vehicle];
      return {
        ...prev,
        [vehicle]: {
          ...vehicleTier,
          rules: [...(vehicleTier.rules || []), newRule],
        },
      };
    });
  };

  const removeRule = (vehicle: string, ruleId: string) => {
    setPricing((prev) => {
      if (!prev) return null;
      const vehicleTier = prev[vehicle];
      return {
        ...prev,
        [vehicle]: {
          ...vehicleTier,
          rules: vehicleTier.rules.filter((rule) => rule.id !== ruleId),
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
                  <h4 className="text-lg font-semibold mb-2">Dynamic Rules</h4>
                  <div className="space-y-4">
                    {(tier.rules || []).map((rule, index) => (
                      <div key={rule.id || index} className="grid grid-cols-1 md:grid-cols-6 gap-2 p-4 border rounded-lg">
                        <span className="flex items-center text-sm font-medium md:col-span-1">If</span>
                        <Select
                            value={rule.variable}
                            onValueChange={(value) => handleRuleChange(vehicle, rule.id, 'variable', value)}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="distance">Distance</SelectItem>
                            <SelectItem value="duration">Duration</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select
                           value={rule.operator}
                           onValueChange={(value) => handleRuleChange(vehicle, rule.id, 'operator', value)}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="greater_than">is greater than</SelectItem>
                            <SelectItem value="less_than">is less than</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          placeholder={rule.variable === 'distance' ? 'km' : 'min'}
                          value={rule.value}
                          onChange={(e) => handleRuleChange(vehicle, rule.id, 'value', e.target.value)}
                        />
                         <div className='flex items-center col-span-2 md:col-span-1'>
                            <Input
                            type="number"
                            placeholder="Rate"
                            value={rule.rate}
                            onChange={(e) => handleRuleChange(vehicle, rule.id, 'rate', e.target.value)}
                            />
                             <span className='text-sm text-muted-foreground ml-2'>/ {rule.variable === 'distance' ? 'km' : 'min'}</span>
                         </div>
                        
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => removeRule(vehicle, rule.id)}
                          className='md:col-start-6'
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                    <Button variant="outline" onClick={() => addRule(vehicle)}>
                      <PlusCircle className="mr-2 h-4 w-4" /> Add Rule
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
