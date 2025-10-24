import { NextResponse } from 'next/server';
import whois from 'whois-json';
import { DomainInfo, DomainAvailability } from '@/types/availability';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const domain = searchParams.get('domain');

  if (!domain) {
    return NextResponse.json({ error: 'Domain name is required' }, { status: 400 });
  }

  try {
    const results = await whois(domain);

    const domainInfo: DomainInfo = {
      domainName: domain,
      availability: results.domainName ? DomainAvailability.Taken : DomainAvailability.Available,
      creationDate: results.creationDate || null,
      expirationDate: results.expirationDate || null,
      registrar: results.registrar || null,
      nameservers: results.nameServer?.split(' ') || [],
    };

    // Sometimes whois returns data even for available domains
    if (results.domainName && (results.status?.includes('No match for') || Object.keys(results).length < 5)) {
        domainInfo.availability = DomainAvailability.Available;
        domainInfo.creationDate = null;
        domainInfo.expirationDate = null;
        domainInfo.registrar = null;
        domainInfo.nameservers = [];
    }


    return NextResponse.json({ domainInfo });
  } catch (error: any) {
    // whois-json often throws for available domains
    if (error.message && (error.message.includes('No match for domain') || error.message.includes('Domain not found'))) {
      const domainInfo: DomainInfo = {
        domainName: domain,
        availability: DomainAvailability.Available,
        creationDate: null,
        expirationDate: null,
        registrar: null,
        nameservers: [],
      };
      return NextResponse.json({ domainInfo });
    }
    
    // For other errors, assume unknown status
    const domainInfo: DomainInfo = {
      domainName: domain,
      availability: DomainAvailability.Unknown,
      creationDate: null,
      expirationDate: null,
      registrar: null,
      nameservers: [],
    };
    return NextResponse.json({ domainInfo });
  }
}