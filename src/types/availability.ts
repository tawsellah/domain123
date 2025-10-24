export enum DomainAvailability {
  Available = 'available',
  Taken = 'taken',
  Unknown = 'unknown',
  Invalid = 'invalid',
}

export interface DomainInfo {
  domainName: string;
  availability: DomainAvailability;
  creationDate: string | null;
  expirationDate: string | null;
  registrar: string | null;
  nameservers: string[];
}