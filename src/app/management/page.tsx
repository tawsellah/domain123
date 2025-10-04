
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import pjson from '../../../package.json';

const DetailItem = ({ label, value }: { label: string, value: string | number | undefined | null }) => (
    <div className="flex justify-between items-center py-2 border-b">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="font-medium">{value || 'N/A'}</p>
    </div>
);


export default function Management() {
  const appName = pjson.name;
  const versionName = pjson.version;
  // Package Name and Version Code are not standard in Next.js apps
  const packageName = appName; // Using app name as a substitute
  const versionCode = "N/A";

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Management</h1>
        <Button asChild variant="outline">
            <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
            </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <Card>
            <CardHeader>
                <CardTitle>About App</CardTitle>
                <CardDescription>
                    Information about this application.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
                <DetailItem label="App Name" value={appName} />
                <DetailItem label="Package Name" value={packageName} />
                <DetailItem label="Version Code" value={versionCode} />
                <DetailItem label="Version Name" value={versionName} />
            </CardContent>
        </Card>
      </div>

    </div>
  );
}
