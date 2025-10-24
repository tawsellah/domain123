
'use client';

import AvailabilityChecker from '@/components/availability/availability-checker';
import { useState, useEffect } from 'react';

export default function AvailabilityPage() {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  return (
    <section className="container mx-auto p-4 md:p-8">
      <div className="flex flex-col items-start gap-2">
        <h1 className="text-3xl font-bold">
          Domain Availability
        </h1>
        <p className="text-lg text-muted-foreground">
          Check if your desired domain name is available.
        </p>
      </div>
      <div className="mt-8">
        {isClient && <AvailabilityChecker />}
      </div>
    </section>
  );
}
