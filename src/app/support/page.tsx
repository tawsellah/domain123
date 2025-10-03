
'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { customerDb } from '@/lib/firebase-customers';
import { ref, get, set } from 'firebase/database';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Save, ArrowLeft, Phone, MessageSquare } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { Textarea } from '@/components/ui/textarea';

type SupportContacts = {
  driverWhatsApp: string;
  customerWhatsApp: string;
};

const DEFAULT_CONTACTS: SupportContacts = {
  driverWhatsApp: '',
  customerWhatsApp: '',
};

export default function Support() {
  const [contacts, setContacts] = useState<SupportContacts | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const [bulkMessage, setBulkMessage] = useState('');
  const [bulkNumbers, setBulkNumbers] = useState('');

  useEffect(() => {
    const fetchContacts = async () => {
      setLoading(true);
      try {
        const driverRef = ref(db, 'driverWhatsApp');
        const customerRef = ref(customerDb, 'customerWhatsApp');
        
        const [driverSnapshot, customerSnapshot] = await Promise.all([
            get(driverRef),
            get(customerRef)
        ]);

        const driverWhatsApp = driverSnapshot.exists() ? driverSnapshot.val() : '';
        const customerWhatsApp = customerSnapshot.exists() ? customerSnapshot.val() : '';

        setContacts({ driverWhatsApp, customerWhatsApp });

      } catch (error) {
        console.error('Error fetching support contacts:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Failed to fetch support contacts.',
        });
        setContacts(DEFAULT_CONTACTS);
      } finally {
        setLoading(false);
      }
    };
    fetchContacts();
  }, [toast]);

  const handleSave = async () => {
    if (!contacts) return;
    setSaving(true);
    try {
      const driverRef = ref(db, 'driverWhatsApp');
      const customerRef = ref(customerDb, 'customerWhatsApp');
      
      await Promise.all([
        set(driverRef, contacts.driverWhatsApp),
        set(customerRef, contacts.customerWhatsApp)
      ]);

      toast({
        title: 'Success',
        description: 'Support contacts saved successfully.',
      });
    } catch (error) {
      console.error('Error saving support contacts:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to save support contacts.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof SupportContacts, value: string) => {
    setContacts((prev) => (prev ? { ...prev, [field]: value } : null));
  };
  
  const handleSendBulkMessage = () => {
    if (!bulkMessage || !bulkNumbers) {
      toast({
        variant: 'destructive',
        title: 'Missing Information',
        description: 'Please provide a message and at least one number.',
      });
      return;
    }
    const numbers = bulkNumbers.split(',').map(n => n.trim()).filter(n => n);
    
    if (numbers.length === 0) {
        toast({
            variant: 'destructive',
            title: 'No Valid Numbers',
            description: 'Please enter at least one valid phone number.',
        });
        return;
    }

    const encodedMessage = encodeURIComponent(bulkMessage);

    numbers.forEach(number => {
        // Basic validation: remove leading +, spaces, etc.
        const cleanedNumber = number.replace(/[\s+]/g, '');
        const whatsappUrl = `https://wa.me/${cleanedNumber}?text=${encodedMessage}`;
        window.open(whatsappUrl, '_blank');
    });

     toast({
      title: 'Opening WhatsApp...',
      description: `Preparing to send messages to ${numbers.length} number(s). Your browser may ask for permission to open multiple tabs.`,
    });
  }

  if (loading || !contacts) {
    return (
      <div className="container mx-auto p-8 space-y-8">
        <div className="flex items-center justify-between">
          <Skeleton className="h-10 w-64" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-10 w-40" />
          </div>
        </div>
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-full mt-2" />
          </CardHeader>
          <CardContent className="space-y-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Support Management</h1>
          <p className="text-muted-foreground">Manage WhatsApp support numbers and send bulk messages.</p>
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
            {saving ? 'Saving...' : 'Save Contacts'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
            <CardHeader>
            <CardTitle>WhatsApp Support Numbers</CardTitle>
            <CardDescription>Update the contact numbers that will be shown to users in the app.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
            <div className="space-y-2">
                <Label htmlFor="driver-whatsapp" className="text-base">Driver WhatsApp Number</Label>
                <div className="relative flex items-center">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                    id="driver-whatsapp"
                    type="tel"
                    value={contacts.driverWhatsApp}
                    onChange={(e) => handleInputChange('driverWhatsApp', e.target.value)}
                    placeholder="+962 7..."
                    className="pl-10"
                    />
                </div>
            </div>
            <div className="space-y-2">
                <Label htmlFor="customer-whatsapp" className="text-base">Customer WhatsApp Number</Label>
                <div className="relative flex items-center">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input
                    id="customer-whatsapp"
                    type="tel"
                    value={contacts.customerWhatsApp}
                    onChange={(e) => handleInputChange('customerWhatsApp', e.target.value)}
                    placeholder="+962 7..."
                    className="pl-10"
                    />
                </div>
            </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Bulk WhatsApp Message</CardTitle>
                <CardDescription>Compose and send a message to multiple numbers at once.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label htmlFor="bulk-message">Message</Label>
                    <Textarea 
                        id="bulk-message"
                        placeholder="Type your message here..."
                        rows={5}
                        value={bulkMessage}
                        onChange={(e) => setBulkMessage(e.target.value)}
                    />
                </div>
                 <div className="space-y-2">
                    <Label htmlFor="bulk-numbers">WhatsApp Numbers</Label>
                    <Textarea _id="bulk-numbers"
                        placeholder="Enter numbers separated by commas, e.g., +9627..., +9627..."
                        rows={3}
                        value={bulkNumbers}
                        onChange={(e) => setBulkNumbers(e.target.value)}
                    />
                </div>
                <Button onClick={handleSendBulkMessage} className="w-full">
                    <MessageSquare className="mr-2 h-4 w-4" />
                    Send Message
                </Button>
            </CardContent>
        </Card>

      </div>
    </div>
  );
}

    