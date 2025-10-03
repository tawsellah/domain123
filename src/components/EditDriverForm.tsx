
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from './ui/checkbox';

const driverFormSchema = z.object({
  fullName: z.string().min(1, 'Full name is required'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(1, 'Phone number is required'),
  secondaryPhone: z.string().optional(),
  idNumber: z.string().optional(),
  status: z.enum(['active', 'pending', 'inactive']),
  
  vehicleType: z.string().optional(),
  vehicleColor: z.string().optional(),
  vehicleYear: z.string().optional(),
  vehiclePlateNumber: z.string().optional(),

  licenseNumber: z.string().optional(),
  licenseExpiry: z.string().optional(),
  
  tripsCount: z.coerce.number().optional(),
  rating: z.coerce.number().optional(),
  walletBalance: z.coerce.number().optional(),

  idPhotoUrl: z.string().url('Invalid URL').optional(),
  'paymentMethods.cash': z.boolean().optional(),
  'paymentMethods.click': z.boolean().optional(),
  'paymentMethods.clickCode': z.string().optional(),
});

export type DriverFormData = z.infer<typeof driverFormSchema>;

type Driver = {
    id: string;
    fullName?: string;
    phone?: string;
    email?: string;
    vehicleType?: string;
    vehicleColor?: string;
    vehiclePlateNumber?: string;
    licenseNumber?: string;
    licenseExpiry?: string;
    tripsCount?: number;
    rating?: number;
    walletBalance?: number;
    idPhotoUrl?: string;
    status?: string;
    createdAt?: number;
    idNumber?: string;
    secondaryPhone?: string;
    vehicleYear?: string;
    paymentMethods?: {
        cash: boolean;
        click: boolean;
        clickCode: string;
    }
  };
  

interface EditDriverFormProps {
  driver: Driver;
  onSubmit: (data: DriverFormData) => void;
}

export function EditDriverForm({ driver, onSubmit }: EditDriverFormProps) {
  const form = useForm<DriverFormData>({
    resolver: zodResolver(driverFormSchema),
    defaultValues: {
      fullName: driver.fullName || '',
      email: driver.email || '',
      phone: driver.phone || '',
      secondaryPhone: driver.secondaryPhone || '',
      idNumber: driver.idNumber || '',
      status: (driver.status as 'active' | 'pending' | 'inactive') || 'pending',
      vehicleType: driver.vehicleType || '',
      vehicleColor: driver.vehicleColor || '',
      vehicleYear: driver.vehicleYear || '',
      vehiclePlateNumber: driver.vehiclePlateNumber || '',
      licenseNumber: driver.licenseNumber || '',
      licenseExpiry: driver.licenseExpiry || '',
      tripsCount: driver.tripsCount || 0,
      rating: driver.rating || 0,
      walletBalance: driver.walletBalance || 0,
      idPhotoUrl: driver.idPhotoUrl || '',
      'paymentMethods.cash': driver.paymentMethods?.cash || false,
      'paymentMethods.click': driver.paymentMethods?.click || false,
      'paymentMethods.clickCode': driver.paymentMethods?.clickCode || '',
    },
  });

  const { formState } = form;

  const handleFormSubmit = (values: DriverFormData) => {
    // Reconstruct paymentMethods object
    const { 'paymentMethods.cash': cash, 'paymentMethods.click': click, 'paymentMethods.clickCode': clickCode, ...rest } = values;
    const submissionData = {
        ...rest,
        paymentMethods: {
            cash: cash || false,
            click: click || false,
            clickCode: clickCode || ''
        }
    };
    onSubmit(submissionData);
  };


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleFormSubmit)}>
        <ScrollArea className="h-96 pr-6">
          <div className="space-y-4 p-1">
            <h3 className="text-lg font-medium border-b pb-2">Personal Information</h3>
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Primary Phone</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="secondaryPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Secondary Phone</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="idNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ID Number</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a status" />
                        </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                        </SelectContent>
                    </Select>
                    <FormMessage />
                    </FormItem>
                )}
            />


            <h3 className="text-lg font-medium border-b pb-2 pt-4">Vehicle Information</h3>
             <FormField
              control={form.control}
              name="vehicleType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle Type</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="vehicleColor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle Color</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="vehicleYear"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vehicle Year</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="vehiclePlateNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Plate Number</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <h3 className="text-lg font-medium border-b pb-2 pt-4">License Information</h3>
            <FormField
              control={form.control}
              name="licenseNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>License Number</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="licenseExpiry"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>License Expiry Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <h3 className="text-lg font-medium border-b pb-2 pt-4">Financial &amp; Trip Information</h3>
             <FormField
              control={form.control}
              name="walletBalance"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Wallet Balance</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" {...field} disabled />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="tripsCount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Trip Count</FormLabel>
                  <FormControl>
                    <Input type="number" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Rating</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.1" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <h3 className="text-lg font-medium border-b pb-2 pt-4">Other</h3>
             <FormField
              control={form.control}
              name="idPhotoUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>ID Photo URL</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <h3 className="text-lg font-medium border-b pb-2 pt-4">Payment Methods</h3>
             <FormField
              control={form.control}
              name="paymentMethods.cash"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Cash
                    </FormLabel>
                  </div>
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="paymentMethods.click"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>
                      Click
                    </FormLabel>
                  </div>
                </FormItem>
              )}
            />
             <FormField
              control={form.control}
              name="paymentMethods.clickCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Click Code</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </ScrollArea>
        <div className="flex justify-end pt-6">
          <Button type="submit" disabled={formState.isSubmitting}>
            {formState.isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
 