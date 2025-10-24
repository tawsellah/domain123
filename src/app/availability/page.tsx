import AvailabilityChecker from '@/components/availability/availability-checker';

export default function AvailabilityPage() {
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
        <AvailabilityChecker />
      </div>
    </section>
  );
}