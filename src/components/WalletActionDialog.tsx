
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';

const walletActionSchema = z.object({
  amount: z.coerce.number().positive({ message: "Amount must be positive." }),
  description: z.string().min(1, 'A note is required.').max(100, 'Note must be 100 characters or less.'),
});

export type WalletActionFormData = z.infer<typeof walletActionSchema>;

interface WalletActionDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: WalletActionFormData) => void;
    actionType: 'Add' | 'Deduct' | 'Transfer';
    currentBalance: number;
}

export function WalletActionDialog({ isOpen, onClose, onSubmit, actionType, currentBalance }: WalletActionDialogProps) {
  const form = useForm<WalletActionFormData>({
    resolver: zodResolver(walletActionSchema),
    defaultValues: {
      amount: 0,
      description: '',
    },
  });

  const { formState, handleSubmit } = form;

  const handleFormSubmit = (values: WalletActionFormData) => {
    onSubmit(values);
    form.reset();
  };

  const getActionTitle = () => {
    switch (actionType) {
        case 'Add': return 'Add Funds to Wallet';
        case 'Deduct': return 'Deduct Funds from Wallet';
        case 'Transfer': return 'Transfer Funds from Wallet';
    }
  };
   const getActionDescription = () => {
    return `Current Balance: ${currentBalance.toFixed(2)} JOD. Enter the amount and a note for this transaction.`;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
            <DialogHeader>
            <DialogTitle>{getActionTitle()}</DialogTitle>
            <DialogDescription>{getActionDescription()}</DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
                <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Amount</FormLabel>
                    <FormControl>
                        <Input type="number" step="0.01" {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Note / Description</FormLabel>
                    <FormControl>
                        <Textarea {...field} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <div className="flex justify-end pt-4">
                <Button type="submit" disabled={formState.isSubmitting}>
                    {formState.isSubmitting ? 'Processing...' : `Confirm ${actionType}`}
                </Button>
                </div>
            </form>
            </Form>
      </DialogContent>
    </Dialog>
  );
}

    
