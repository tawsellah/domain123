
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const cancelTripSchema = z.object({
  cancellationType: z.enum(['with_compensation', 'driver_fault']),
  reason: z.string().optional(),
}).refine(data => {
    // Reason is required only if 'with_compensation' is selected
    if (data.cancellationType === 'with_compensation') {
        return !!data.reason && data.reason.length > 0;
    }
    return true;
}, {
    message: 'A reason is required when cancelling with compensation.',
    path: ['reason'],
});

export type CancelTripFormData = z.infer<typeof cancelTripSchema>;

interface CancelTripDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: CancelTripFormData) => void;
}

export function CancelTripDialog({ isOpen, onClose, onSubmit }: CancelTripDialogProps) {
  const form = useForm<CancelTripFormData>({
    resolver: zodResolver(cancelTripSchema),
    defaultValues: {
      cancellationType: 'with_compensation',
      reason: '',
    },
  });

  const { formState, handleSubmit, watch } = form;
  const cancellationType = watch('cancellationType');

  const handleFormSubmit = (values: CancelTripFormData) => {
    onSubmit(values);
    form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>Cancel Trip</DialogTitle>
            <DialogDescription>
                Select a cancellation reason. This action cannot be undone.
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
                <FormField
                    control={form.control}
                    name="cancellationType"
                    render={({ field }) => (
                        <FormItem className="space-y-3">
                            <FormLabel>Cancellation Options</FormLabel>
                             <FormControl>
                                <RadioGroup
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                className="flex flex-col space-y-1"
                                >
                                <FormItem className="flex items-center space-x-3 space-y-0">
                                    <FormControl>
                                        <RadioGroupItem value="with_compensation" />
                                    </FormControl>
                                    <FormLabel className="font-normal">
                                        Cancel with compensation (Driver receives commission)
                                    </FormLabel>
                                </FormItem>
                                <FormItem className="flex items-center space-x-3 space-y-0">
                                    <FormControl>
                                        <RadioGroupItem value="driver_fault" />
                                    </FormControl>
                                    <FormLabel className="font-normal">
                                        Cancel due to driver (No compensation)
                                    </FormLabel>
                                </FormItem>
                                </RadioGroup>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                
                {cancellationType === 'with_compensation' && (
                    <FormField
                        control={form.control}
                        name="reason"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Reason for Cancellation</FormLabel>
                            <FormControl>
                                <Textarea {...field} placeholder="Provide a brief reason for the cancellation..." />
                            </FormControl>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                )}

                <div className="flex justify-end pt-4">
                    <Button type="submit" variant="destructive" disabled={formState.isSubmitting}>
                        {formState.isSubmitting ? 'Cancelling...' : 'Confirm Cancellation'}
                    </Button>
                </div>
            </form>
            </Form>
      </DialogContent>
    </Dialog>
  );
}
