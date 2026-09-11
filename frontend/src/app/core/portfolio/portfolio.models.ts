export interface Profile {
  id: number;
  user_id: number;
  bio?: string | null;
  avatar?: string | null;
  cv_path?: string | null;
  github_url?: string | null;
  linkedin_url?: string | null;
  twitter_url?: string | null;
  location?: string | null;
  available_for_hire?: boolean;
}

export interface Skill {
  id: number;
  profile_id?: number;
  name: string;
  level: number;
  category?: string | null;
  icon_url?: string | null;
  sort_order?: number;
}

export interface Experience {
  id: number;
  profile_id?: number;
  type: 'JOB' | 'EDUCATION';
  title: string;
  company: string;
  location?: string | null;
  logo?: string | null;
  start_date: string;
  end_date?: string | null;
  description?: string | null;
}

export interface Project {
  id: number;
  title: string;
  slug: string;
  description: string;
  content?: string | null;
  cover_image?: string | null;
  technologies?: string[] | string | null;
  github_url?: string | null;
  demo_url?: string | null;
  is_featured?: boolean;
  is_published?: boolean;
  sort_order?: number;
  type?: 'DESKTOP' | 'WEB' | 'CAMPUS' | 'GAME' | null;
  // Champs détaillés pour la page du projet
  problem?: string | null;
  solution?: string | null;
  key_features?: string[] | null;
  impact?: { title: string; points: string[] } | null;
  screenshots?: string[] | null;
}

export interface ServiceItem {
  id: number;
  title: string;
  slug: string;
  description: string;
  icon?: string | null;
  price_range?: string | null;
  is_active?: boolean;
  sort_order?: number;
}

export interface Testimonial {
  id: number;
  user_id?: number | null;
  client_name: string;
  client_role?: string;
  client_avatar?: string | null;
  content: string;
  rating?: number | null;
  is_published?: boolean;
}

export interface Message {
  id: number;
  user_id?: number | null;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  source?: 'CONTACT' | 'CHATBOT';
  is_read?: boolean;
  created_at?: string;
}

export interface MessagePayload {
  name: string;
  email: string;
  subject?: string;
  message: string;
  source: 'CONTACT';
}

export interface ClientRequest {
  id: number;
  user_id: number;
  title: string;
  description: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'DELIVERED' | 'CANCELLED';
  created_at?: string;
}

export interface Transaction {
  id: number;
  user_id: number;
  request_id?: number | null;
  service_id?: number | null;
  amount: number | string;
  currency?: string;
  status: 'PAID' | 'PENDING' | 'CANCELLED';
  paid_at?: string | null;
}

export interface NotificationItem {
  id: number;
  user_id: number;
  type: string;
  title: string;
  body: string;
  read_at?: string | null;
  created_at?: string;
}

export interface PublicPortfolioData {
  profiles: Profile[];
  skills: Skill[];
  experiences: Experience[];
  projects: Project[];
  services: ServiceItem[];
  testimonials: Testimonial[];
}

export interface DashboardData extends PublicPortfolioData {
  requests: ClientRequest[];
  transactions: Transaction[];
  messages: Message[];
  notifications: NotificationItem[];
}
