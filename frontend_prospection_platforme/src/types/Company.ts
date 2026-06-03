export type CompanyService =
  | "Cybersecurity"
  | "Observability"
  | "Test de performance"
  | "Test fonctionnel"
  | "Monitoring";

export type Company = {
  id: string;
  name: string;
  website: string;

  createdAt: string; 
  foundedYear: number;

  country: string;
  city: string;
  industry: string;
  size: string; 
  

  services: CompanyService[];

  description: string;
  keywords: string[];

  revenueRange: string; 
  
  growthSignals: string[];
  techStack: string[];

  contacts: { name: string; role: string; email: string }[];

  score: number; 
  lastUpdated: string;
};