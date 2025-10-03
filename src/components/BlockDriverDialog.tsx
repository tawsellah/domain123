
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const blockDriverSchema = z.object({
  reason: z.string().min(1, 'A reason is required.').max(200, 'Reason must be 200 characters or less.'),
});

export type BlockDriverFormData = z.infer<typeof blockDriverSchema>;

interface BlockDriverDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: BlockDriverFormData) => void;
    duration: '1d' | '3d' | '1w' | '1m' | 'permanent';
}

export function BlockDriverDialog({ isOpen, onClose, onSubmit, duration }: BlockDriverDialogProps) {
  const form = useForm<BlockDriverFormData>({
    resolver: zodResolver(blockDriverSchema),
    defaultValues: {
      reason: '',
    },
  });

  const { formState, handleSubmit } = form;

  const handleFormSubmit = (values: BlockDriverFormData) => {
    onSubmit(values);
    form.reset();
  };

  const getDurationText = () => {
      switch(duration) {
          case '1d': return '1 Day';
          case '3d': return '3 Days';
          case '1w': return '1 Week';
          case '1m': return '1 Month';
          case 'permanent': return 'Permanent';
      }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>Block Driver</DialogTitle>
            <DialogDescription>
                You are about to block this driver for {getDurationText()}. Please provide a reason.
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
                <FormField
                control={form.control}
                name="reason"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Reason for Blocking</FormLabel>
                    <FormControl>
                        <Textarea {...field} placeholder="e.g., Violated terms of service..." />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <div className="flex justify-end pt-4">
                <Button type="submit" variant="destructive" disabled={formState.isSubmitting}>
                    {formState.isSubmitting ? 'Blocking...' : 'Confirm Block'}
                </Button>
                </div>
            </form>
            </Form>
      </DialogContent>
    </Dialog>
  );
}

    