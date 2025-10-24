'use client';

import { useState } from 'react';
import axios from 'axios';
import { DomainInfo, DomainAvailability } from '@/types/availability';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, Server, Globe } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';

const AvailabilityChecker = () => {
  const [domain, setDomain] = useState('');
  const [domainInfo, setDomainInfo] = useState<DomainInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckAvailability = async () => {
    if (!domain) {
      setError('Please enter a domain name.');
      return;
    }

    setLoading(true);
    setError(null);
    setDomainInfo(null);

    try {
      const response = await axios.get<{ domainInfo: DomainInfo }>(`/api/availability?domain=${domain}`);
      setDomainInfo(response.data.domainInfo);
    } catch (err: any) {
      setError(err.response?.data?.error || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const getAvailabilityText = (availability: DomainAvailability) => {
    switch (availability) {
      case DomainAvailability.Available:
        return <span className="text-green-600 font-bold">Available</span>;
      case DomainAvailability.Taken:
        return <span className="text-red-600 font-bold">Taken</span>;
      case DomainAvailability.Unknown:
        return <span className="text-yellow-600 font-bold">Unknown</span>;
      default:
        return <span className="text-gray-500 font-bold">Invalid</span>;
    }
  };

  return (
    <Card>
        <CardHeader>
            <CardTitle>Domain Checker</CardTitle>
            <CardDescription>Enter a domain to check its availability.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex w-full max-w-lg items-center space-x-2">
                <Input
                    type="text"
                    placeholder="example.com"
                    value={domain}
                    onChange={(e) => setDomain(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCheckAvailability()}
                    disabled={loading}
                />
                <Button onClick={handleCheckAvailability} disabled={loading}>
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Check'}
                </Button>
            </div>

            {error && <p className="mt-4 text-red-500">{error}</p>}

            {domainInfo && (
                <Card className="mt-6">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Globe className="h-5 w-5" />
                            {domainInfo.domainName}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="font-medium">Status</span>
                            {getAvailabilityText(domainInfo.availability)}
                        </div>

                        {domainInfo.availability === DomainAvailability.Taken && (
                            <>
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">Creation Date</span>
                                    <span>{domainInfo.creationDate ? new Date(domainInfo.creationDate).toLocaleDateString() : 'N/A'}</span>
                                </div>
                                <div className="flex justify-between items-center">
                                    <span className="font-medium">Expiration Date</span>
                                    <span>{domainInfo.expirationDate ? new Date(domainInfo.expirationDate).toLocaleDateString() : 'N/A'}</span>
                                </div>
                                <div className="flex flex-col space-y-2">
                                    <span className="font-medium">Nameservers</span>
                                    <ul className="list-disc list-inside bg-muted p-3 rounded-md">
                                    {domainInfo.nameservers?.map((ns, index) => (
                                        <li key={index} className="flex items-center gap-2">
                                            <Server className="h-4 w-4 text-muted-foreground" />
                                            <code>{ns}</code>
                                        </li>
                                    ))}
                                    </ul>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>
            )}
        </CardContent>
    </Card>
  );
};

export default AvailabilityChecker;