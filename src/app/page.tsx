
import { Suspense } from 'react';
import { SearchPage } from '@/components/SearchPage';
import { Skeleton } from '@/components/ui/skeleton';

function SearchSkeleton() {
  return (
    <div className="flex flex-col flex-grow bg-background">
      <main className="flex-grow p-4">
        <div className="flex flex-col items-center w-full max-w-2xl mx-auto space-y-8">
          <Skeleton className="h-24 w-64" />
          <Skeleton className="h-16 w-full rounded-full" />
        </div>
      </main>
    </div>
  );
}


export default function Home() {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchPage />
    </Suspense>
  );
}
