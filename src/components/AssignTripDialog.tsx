
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from './ui/textarea';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { ScrollArea } from './ui/scroll-area';
import { Card, CardContent } from './ui/card';
import { Clock, Sofa, Hash } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const assignTripSchema = z.object({
  newTripRefNumber: z.string().min(1, 'A trip selection is required.'),
  note: z.string().min(1, 'A note or reason is required for the transfer.'),
});

export type AssignTripFormData = z.infer<typeof assignTripSchema>;

// Basic Trip type for suggestions
type SuggestedTrip = {
    id: string;
    tripReferenceNumber: number;
    dateTime: string;
    offeredSeatsConfig: { [key: string]: boolean | object };
};

interface AssignTripDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: AssignTripFormData) => void;
    passengerName: string;
    suggestedTrips: SuggestedTrip[];
}

export function AssignTripDialog({ isOpen, onClose, onSubmit, passengerName, suggestedTrips }: AssignTripDialogProps) {
  const form = useForm<AssignTripFormData>({
    resolver: zodResolver(assignTripSchema),
    defaultValues: {
      newTripRefNumber: '',
      note: '',
    },
  });

  const { toast } = useToast();
  const { formState, handleSubmit } = form;

  const handleFormSubmit = (values: AssignTripFormData) => {
    toast({
      title: "Action Disabled (Demo)",
      description: "This functionality is disabled in the UI-only version.",
    });
    // onSubmit(values);
    // form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="sm:max-w-md md:max-w-lg">
            <DialogHeader>
            <DialogTitle>Assign Passenger to Another Trip</DialogTitle>
            <DialogDescription>
                Select a new trip for {passengerName} from the suggestions below.
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
                <FormField
                control={form.control}
                name="newTripRefNumber"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Suggested Trips</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="space-y-2"
                      >
                        <ScrollArea className="h-64 pr-4">
                            {suggestedTrips.length > 0 ? (
                                suggestedTrips.map(trip => {
                                const availableSeats = Object.values(trip.offeredSeatsConfig).filter(s => s === true).length;
                                return (
                                <FormItem key={trip.id} className="w-full">
                                    <FormControl>
                                    <RadioGroupItem value={trip.tripReferenceNumber.toString()} className="sr-only" />
                                    </FormControl>
                                    <FormLabel className="w-full font-normal">
                                        <Card className={`w-full cursor-pointer hover:border-primary ${field.value === trip.tripReferenceNumber.toString() ? 'border-primary' : ''}`}>
                                            <CardContent className="p-3 flex justify-between items-center text-sm">
                                                 <div className="flex items-center gap-2">
                                                    <Hash className="w-4 h-4 text-muted-foreground" />
                                                    <span>Ref #{trip.tripReferenceNumber}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Clock className="w-4 h-4 text-muted-foreground" />
                                                    <span>{new Date(trip.dateTime).toLocaleTimeString()}</span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <Sofa className="w-4 h-4 text-muted-foreground" />
                                                    <span>{availableSeats} seats</span>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </FormLabel>
                                </FormItem>
                                );
                            })
                            ) : (
                                <p className="text-center text-muted-foreground py-8">No suitable trips found for the same day and route.</p>
                            )}
                        </ScrollArea>
                      </RadioGroup>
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
                <Button type="submit" disabled={formState.isSubmitting || suggestedTrips.length === 0}>
                    {formState.isSubmitting ? 'Assigning...' : 'Confirm Assignment'}
                </Button>
                </div>
            </form>
            </Form>
      </DialogContent>
    </Dialog>
  );
}
