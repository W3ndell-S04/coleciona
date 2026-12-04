/**
 * COLECIONA (Collection Vault) - Type Definitions
 */

export type AcquisitionMode = 'Comprado' | 'Presente' | 'Troca' | 'Outro';

export type ItemStatus = 'Novo' | 'Usado' | 'Lacrado' | 'Aberto';

export type WishlistPriority = 'Alta' | 'Média' | 'Baixa';

export interface User {
  id: string;
  email: string;
  name: string;
  username?: string;
  avatar_url?: string;
  created_at: string;
  is_demo?: boolean;
  role?: 'authenticated' | 'demo';
}

export interface CustomField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'select';
  options?: string[]; // for select
  required?: boolean;
}

export interface Category {
  id: string;
  user_id?: string;
  name: string;
  prefix: string; // e.g. "AF", "LI", "MG", "CS"
  icon_name: string;
  color: string;
  is_custom?: boolean;
  custom_fields?: CustomField[];
}

export interface CollectionItem {
  id: string;
  public_id?: string; // Unique non-guessable public identifier for QR Code sharing
  user_id: string;
  internal_code: string; // e.g., AF000001 (Immutable once created)
  tombamento_code?: string; // Editable tombamento code
  name: string;
  category_id: string;
  category_name: string;
  
  // Specific structured fields
  character?: string;
  author?: string;
  manufacturer?: string;
  publisher?: string;
  line?: string;
  collection?: string;
  volume?: string;
  isbn?: string;
  scale?: string;
  material?: string;
  
  // Acquisition details
  acquisition_mode: AcquisitionMode; // Comprado | Presente | Troca | Outro
  purchase_date?: string;
  purchase_price?: number;
  current_value?: number;
  purchase_location?: string;
  purchase_link?: string;
  received_date?: string;
  
  // General & Media
  notes?: string;
  main_photo: string;
  photos?: string[];
  status: ItemStatus;
  
  // Dynamic custom attributes for extensibility (JSONB style)
  attributes_extras?: Record<string, any>;
  
  created_at: string;
  updated_at: string;
}

export type PublicCollectionItem = Omit<CollectionItem, 'user_id'>;

export interface WishlistItem {
  id: string;
  user_id: string;
  name: string;
  category_id: string;
  category_name: string;
  desired_price?: number;
  best_price_found?: number;
  store_name?: string;
  link?: string;
  image_url?: string;
  priority: WishlistPriority;
  notes?: string;
  created_at: string;
}

export interface CategoryCounters {
  [prefix: string]: number;
}

export type ActiveView = 
  | 'collection'
  | 'dashboard'
  | 'figures'
  | 'books'
  | 'mangas'
  | 'wishlist'
  | 'expenses'
  | 'stats'
  | 'gallery'
  | 'custom_categories'
  | 'settings';

export type AppLanguage = 'pt' | 'en' | 'es';
export type AppTheme = 'light' | 'dark' | 'system';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message?: string;
}
