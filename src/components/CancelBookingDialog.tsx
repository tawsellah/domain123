
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const cancelBookingSchema = z.object({
  note: z.string().min(1, 'A note or reason is required for the cancellation.'),
});

export type CancelBookingFormData = z.infer<typeof cancelBookingSchema>;

interface CancelBookingDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: CancelBookingFormData) => void;
    passengerName: string;
}

export function CancelBookingDialog({ isOpen, onClose, onSubmit, passengerName }: CancelBookingDialogProps) {
  const form = useForm<CancelBookingFormData>({
    resolver: zodResolver(cancelBookingSchema),
    defaultValues: {
      note: '',
    },
  });

  const { formState, handleSubmit } = form;

  const handleFormSubmit = (values: CancelBookingFormData) => {
    onSubmit(values);
    form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>Cancel Passenger Booking</DialogTitle>
            <DialogDescription>
                Provide a reason for cancelling the booking for {passengerName}.
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
                 <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Note / Reason for Cancellation</FormLabel>
                    <FormControl>
                        <Textarea {...field} placeholder="e.g., Passenger requested cancellation." />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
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
