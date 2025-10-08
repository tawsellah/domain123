
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from './ui/textarea';

const assignTripSchema = z.object({
  newTripRefNumber: z.string().min(1, 'A trip reference number is required.'),
  note: z.string().min(1, 'A note or reason is required for the transfer.'),
});

export type AssignTripFormData = z.infer<typeof assignTripSchema>;

interface AssignTripDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: AssignTripFormData) => void;
    passengerName: string;
}

export function AssignTripDialog({ isOpen, onClose, onSubmit, passengerName }: AssignTripDialogProps) {
  const form = useForm<AssignTripFormData>({
    resolver: zodResolver(assignTripSchema),
    defaultValues: {
      newTripRefNumber: '',
      note: '',
    },
  });

  const { formState, handleSubmit } = form;

  const handleFormSubmit = (values: AssignTripFormData) => {
    onSubmit(values);
    form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>Assign Passenger to Another Trip</DialogTitle>
            <DialogDescription>
                Enter the reference number of the new trip for {passengerName}.
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
                <FormField
                control={form.control}
                name="newTripRefNumber"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>New Trip Reference Number</FormLabel>
                    <FormControl>
                        <Input {...field} placeholder="e.g., 1023" />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                 <FormField
                control={form.control}
                name="note"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Note / Reason for Transfer</FormLabel>
                    <FormControl>
                        <Textarea {...field} placeholder="e.g., Original trip was delayed." />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <div className="flex justify-end pt-4">
                <Button type="submit" disabled={formState.isSubmitting}>
                    {formState.isSubmitting ? 'Assigning...' : 'Confirm Assignment'}
                </Button>
                </div>
            </form>
            </Form>
      </DialogContent>
    </Dialog>
  );
}
