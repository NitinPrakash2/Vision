export interface Project {
  id: string;
  slug: string;
  title: string;
  category: string;
  year: string;
  summary: string;
  techStack: string[];
  liveUrl?: string;
  repoUrl?: string;
  featured: boolean;
}

export interface ContactPayload {
  name: string;
  email: string;
  message: string;
}
