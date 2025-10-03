
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export default function Statistics() {
  return (
    <div className="container mx-auto p-4">
        <div className="flex justify-between items-center mb-8">
            <h1 className="text-2xl font-bold">Statistics</h1>
            <Button asChild variant="outline">
                <Link href="/">
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Home
                </Link>
            </Button>
        </div>
      {/* Add statistics content here */}
    </div>
  );
}

    