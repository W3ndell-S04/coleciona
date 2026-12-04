import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { CollectionItem, PublicCollectionItem, WishlistItem, Category } from '../types';
import { DEFAULT_FALLBACK_PHOTO, isSafeHttpUrl, sanitizeHttpUrl } from '../utils/urlValidator';

const rawSupabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const rawSupabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const isPlaceholder = (val: string) =>
  !val || val.startsWith('YOUR_') || val.startsWith('MY_');

export const isSupabaseConfigured: boolean =
  !isPlaceholder(rawSupabaseUrl) &&
  !isPlaceholder(rawSupabaseAnonKey) &&
  isSafeHttpUrl(rawSupabaseUrl);

export const STORAGE_BUCKET = 'itens';

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawSupabaseUrl, rawSupabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

const ALLOWED_IMAGE_MIME_TYPES: Record<string, 'jpg' | 'png' | 'webp'> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Verifies binary magic bytes match JPEG, PNG, or WEBP so disguised SVG/HTML files are rejected.
 */
async function verifyImageMagicBytes(blob: Blob, expectedExt: 'jpg' | 'png' | 'webp'): Promise<boolean> {
  try {
    const headerBuffer = await blob.slice(0, 12).arrayBuffer();
    const bytes = new Uint8Array(headerBuffer);
    if (bytes.length < 12) return false;

    if (expectedExt === 'jpg') {
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    }
    if (expectedExt === 'png') {
      return (
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );
    }
    if (expectedExt === 'webp') {
      return (
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      );
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Verifies there is an active Supabase session matching the expected userId.
 */
async function getVerifiedSessionUserId(expectedUserId?: string): Promise<string | null> {
  if (!supabase) return null;
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();
    if (error || !session?.user) return null;
    if (expectedUserId && session.user.id !== expectedUserId) return null;
    return session.user.id;
  } catch {
    return null;
  }
}

/**
 * Uploads a validated image (File, Blob, or Data URL) to the user's scoped folder in Supabase Storage.
 * Accepts strictly JPEG, PNG, and WEBP (blocking SVG, HTML, and invalid MIME/signatures).
 */
export async function uploadPhotoToSupabase(
  input: File | Blob | string,
  fileNamePrefix: string = 'photo',
  userId?: string
): Promise<string> {
  if (!supabase) {
    throw new Error('Armazenamento em nuvem não configurado.');
  }

  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!verifiedUserId) {
    throw new Error('Autenticação obrigatória para enviar imagens para a nuvem.');
  }

  let fileBody: File | Blob;
  let extension: 'jpg' | 'png' | 'webp' = 'jpg';
  let resolvedMime: string = 'image/jpeg';

  if (typeof input === 'string') {
    if (input.startsWith('data:')) {
      const arr = input.split(',');
      if (arr.length < 2) {
        throw new Error('Imagem em formato Data URL inválido.');
      }
      const mimeMatch = arr[0].match(/^data:([^;]+);base64$/i);
      const mime = mimeMatch ? mimeMatch[1].toLowerCase() : '';
      const mappedExt = ALLOWED_IMAGE_MIME_TYPES[mime];
      if (!mappedExt) {
        throw new Error('Tipo de imagem não permitido. Use apenas JPG, PNG ou WEBP.');
      }
      extension = mappedExt;
      resolvedMime = mime === 'image/jpg' ? 'image/jpeg' : mime;

      const bstr = atob(arr[1]);
      if (bstr.length === 0 || bstr.length > MAX_UPLOAD_SIZE_BYTES) {
        throw new Error('A imagem deve ter entre 1 byte e 5 MB.');
      }
      let n = bstr.length;
      const u8arr = new Uint8Array(n);
      while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
      }
      fileBody = new Blob([u8arr], { type: resolvedMime });
    } else {
      const safeUrl = sanitizeHttpUrl(input);
      if (safeUrl) return safeUrl;
      throw new Error('Formato de imagem inválido.');
    }
  } else {
    const mime = (input.type || '').toLowerCase();
    const mappedExt = ALLOWED_IMAGE_MIME_TYPES[mime];
    if (!mappedExt) {
      throw new Error('Tipo de arquivo inválido. Envie apenas imagens JPG, PNG ou WEBP.');
    }

    if ('name' in input && typeof input.name === 'string') {
      const extMatch = input.name.toLowerCase().match(/\.([a-z0-9]+)$/);
      const fileExt = extMatch ? extMatch[1] : '';
      if (!fileExt || !ALLOWED_EXTENSIONS.has(fileExt)) {
        throw new Error('Extensão de arquivo não permitida. Use .jpg, .jpeg, .png ou .webp.');
      }
      if ((fileExt === 'png' && mappedExt !== 'png') || (fileExt === 'webp' && mappedExt !== 'webp') || ((fileExt === 'jpg' || fileExt === 'jpeg') && mappedExt !== 'jpg')) {
        throw new Error('A extensão do arquivo não corresponde ao formato da imagem.');
      }
    }

    if (input.size === 0 || input.size > MAX_UPLOAD_SIZE_BYTES) {
      throw new Error('O arquivo deve ter entre 1 byte e 5 MB.');
    }
    extension = mappedExt;
    resolvedMime = mime === 'image/jpg' ? 'image/jpeg' : mime;
    fileBody = input;
  }

  const validSignature = await verifyImageMagicBytes(fileBody, extension);
  if (!validSignature) {
    throw new Error('Conteúdo de imagem inválido ou corrompido. Envie um arquivo JPG, PNG ou WEBP válido.');
  }

  const safePrefix = fileNamePrefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20) || 'photo';
  const randomSuffix =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  const filePath = `${verifiedUserId}/${safePrefix}_${Date.now()}_${randomSuffix}.${extension}`;

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, fileBody, {
      cacheControl: '3600',
      upsert: false,
      contentType: resolvedMime,
    });

  if (error) {
    console.error('Erro ao enviar imagem para o Supabase Storage:', error.message);
    throw new Error('Falha ao enviar imagem para o armazenamento.');
  }

  const { data: publicUrlData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(data.path);

  return publicUrlData.publicUrl;
}

/**
 * Sync / Fetch Items (scoped to authenticated userId)
 */
export async function fetchItemsFromSupabase(userId: string): Promise<CollectionItem[] | null> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return null;

  try {
    const { data, error } = await supabase
      .from('items')
      .select('*')
      .eq('user_id', verifiedUserId)
      .order('created_at', { ascending: false });
    if (error) {
      console.warn('Supabase items fetch warning:', error.message);
      return null;
    }
    return data as CollectionItem[];
  } catch (err) {
    console.warn('Supabase offline or table missing:', err);
    return null;
  }
}

export interface SupabaseSaveResult {
  ok: boolean;
  errorCode?: string;
  errorMessage?: string;
}

export async function saveItemToSupabase(item: CollectionItem, userId: string): Promise<SupabaseSaveResult> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) {
    return {
      ok: false,
      errorMessage: 'Sessão não autenticada para salvar no banco remoto.',
    };
  }

  try {
    const scopedItem: CollectionItem = {
      ...item,
      user_id: verifiedUserId,
    };
    const { error } = await supabase.from('items').upsert(scopedItem, { onConflict: 'id' });
    if (error) {
      // Graceful fallback if public_id column has not been added to Supabase schema yet
      if (error.message?.includes('public_id')) {
        const { public_id: _omitPublicId, ...legacyItem } = scopedItem;
        const { error: retryError } = await supabase.from('items').upsert(legacyItem, { onConflict: 'id' });
        if (!retryError) return { ok: true };
        console.error('Erro ao salvar item no Supabase (retry sem public_id):', retryError.message);
        return {
          ok: false,
          errorCode: retryError.code,
          errorMessage: retryError.message,
        };
      }
      console.error('Erro ao salvar item no Supabase:', error.message);
      return {
        ok: false,
        errorCode: error.code,
        errorMessage: error.message,
      };
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido ao conectar com o Supabase.';
    console.error('Falha ao sincronizar item com Supabase:', err);
    return {
      ok: false,
      errorMessage: message,
    };
  }
}

const PUBLIC_ITEM_SELECT_COLUMNS = [
  'id',
  'internal_code',
  'tombamento_code',
  'name',
  'category_id',
  'category_name',
  'character',
  'author',
  'manufacturer',
  'publisher',
  'line',
  'collection',
  'volume',
  'isbn',
  'scale',
  'material',
  'acquisition_mode',
  'purchase_date',
  'purchase_price',
  'current_value',
  'purchase_location',
  'purchase_link',
  'received_date',
  'notes',
  'main_photo',
  'photos',
  'status',
  'attributes_extras',
  'created_at',
  'updated_at',
].join(', ');

function mapPublicItemRecord(row: Record<string, unknown>): PublicCollectionItem {
  return {
    id: String(row.id || ''),
    public_id: typeof row.public_id === 'string' ? row.public_id : undefined,
    internal_code: String(row.internal_code || ''),
    tombamento_code: typeof row.tombamento_code === 'string' ? row.tombamento_code : undefined,
    name: String(row.name || 'Item da Coleção'),
    category_id: String(row.category_id || ''),
    category_name: String(row.category_name || ''),
    character: typeof row.character === 'string' ? row.character : undefined,
    author: typeof row.author === 'string' ? row.author : undefined,
    manufacturer: typeof row.manufacturer === 'string' ? row.manufacturer : undefined,
    publisher: typeof row.publisher === 'string' ? row.publisher : undefined,
    line: typeof row.line === 'string' ? row.line : undefined,
    collection: typeof row.collection === 'string' ? row.collection : undefined,
    volume: typeof row.volume === 'string' ? row.volume : undefined,
    isbn: typeof row.isbn === 'string' ? row.isbn : undefined,
    scale: typeof row.scale === 'string' ? row.scale : undefined,
    material: typeof row.material === 'string' ? row.material : undefined,
    acquisition_mode: (row.acquisition_mode as PublicCollectionItem['acquisition_mode']) || 'Comprado',
    purchase_date: typeof row.purchase_date === 'string' ? row.purchase_date : undefined,
    purchase_price: typeof row.purchase_price === 'number' ? row.purchase_price : Number(row.purchase_price) || 0,
    current_value: typeof row.current_value === 'number' ? row.current_value : Number(row.current_value) || 0,
    purchase_location: typeof row.purchase_location === 'string' ? row.purchase_location : undefined,
    purchase_link: sanitizeHttpUrl(row.purchase_link) || undefined,
    received_date: typeof row.received_date === 'string' ? row.received_date : undefined,
    notes: typeof row.notes === 'string' ? row.notes : undefined,
    main_photo: sanitizeHttpUrl(row.main_photo, DEFAULT_FALLBACK_PHOTO),
    photos: Array.isArray(row.photos)
      ? row.photos.map((p) => sanitizeHttpUrl(p)).filter(Boolean)
      : [],
    status: (row.status as PublicCollectionItem['status']) || 'Novo',
    attributes_extras:
      row.attributes_extras && typeof row.attributes_extras === 'object' && !Array.isArray(row.attributes_extras)
        ? (row.attributes_extras as Record<string, unknown>)
        : undefined,
    created_at: String(row.created_at || ''),
    updated_at: String(row.updated_at || ''),
  };
}

/**
 * Fetches a single public collectible item by public_id (or fallback id) without requiring auth.
 * Never selects or exposes private account columns such as user_id or owner profile data.
 */
export async function fetchPublicItemFromSupabase(
  publicId: string
): Promise<PublicCollectionItem | null> {
  if (!supabase) return null;
  const cleanPublicId = publicId.trim();
  if (!/^[a-zA-Z0-9_-]{4,80}$/.test(cleanPublicId)) {
    return null;
  }

  // 1. Prefer SECURITY DEFINER RPC when configured in Supabase (avoids exposing table-wide SELECT to anon)
  try {
    const { data: rpcData, error: rpcError } = await supabase.rpc('get_public_item', {
      p_public_id: cleanPublicId,
    });
    if (!rpcError && rpcData) {
      const record = Array.isArray(rpcData) ? rpcData[0] : rpcData;
      if (record && typeof record === 'object') {
        return mapPublicItemRecord(record as Record<string, unknown>);
      }
    }
  } catch {
    // RPC not deployed; fall through to scoped column query
  }

  // 2. Fallback: query strictly authorized public columns by public_id
  try {
    const { data: byPublicId, error: publicIdError } = await supabase
      .from('items')
      .select(`public_id, ${PUBLIC_ITEM_SELECT_COLUMNS}`)
      .eq('public_id', cleanPublicId)
      .maybeSingle();

    if (!publicIdError && byPublicId && typeof byPublicId === 'object') {
      return mapPublicItemRecord(byPublicId as unknown as Record<string, unknown>);
    }

    // 3. Backwards compatibility for items created before public_id column migration
    const { data: byId, error: idError } = await supabase
      .from('items')
      .select(PUBLIC_ITEM_SELECT_COLUMNS)
      .eq('id', cleanPublicId)
      .maybeSingle();

    if (!idError && byId && typeof byId === 'object') {
      return mapPublicItemRecord(byId as unknown as Record<string, unknown>);
    }

    return null;
  } catch {
    return null;
  }
}

export async function deleteItemFromSupabase(id: string, userId: string): Promise<boolean> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return false;

  try {
    const { error } = await supabase
      .from('items')
      .delete()
      .eq('id', id)
      .eq('user_id', verifiedUserId);
    if (error) {
      console.error('Erro ao remover item do Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Falha ao deletar item do Supabase:', err);
    return false;
  }
}

/**
 * Sync / Fetch Wishlist (scoped to authenticated userId)
 */
export async function fetchWishlistFromSupabase(userId: string): Promise<WishlistItem[] | null> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return null;

  try {
    const { data, error } = await supabase
      .from('wishlist')
      .select('*')
      .eq('user_id', verifiedUserId)
      .order('created_at', { ascending: false });
    if (error) return null;
    return data as WishlistItem[];
  } catch {
    return null;
  }
}

export async function saveWishlistItemToSupabase(item: WishlistItem, userId: string): Promise<boolean> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return false;

  try {
    const scopedWish: WishlistItem = {
      ...item,
      user_id: verifiedUserId,
    };
    const { error } = await supabase.from('wishlist').upsert(scopedWish, { onConflict: 'id' });
    if (error) return false;
    return true;
  } catch {
    return false;
  }
}

export async function deleteWishlistItemFromSupabase(id: string, userId: string): Promise<boolean> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return false;

  try {
    const { error } = await supabase
      .from('wishlist')
      .delete()
      .eq('id', id)
      .eq('user_id', verifiedUserId);
    if (error) return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Sync / Fetch Categories (scoped to authenticated userId)
 */
export async function fetchCategoriesFromSupabase(userId: string): Promise<Category[] | null> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return null;

  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('user_id', verifiedUserId);
    if (error) return null;
    return data as Category[];
  } catch {
    return null;
  }
}

export async function saveCategoryToSupabase(category: Category, userId: string): Promise<boolean> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return false;

  try {
    const scopedCategory: Category = {
      ...category,
      user_id: verifiedUserId,
    };
    const { error } = await supabase.from('categories').upsert(scopedCategory, { onConflict: 'id' });
    if (error) return false;
    return true;
  } catch {
    return false;
  }
}

export async function deleteCategoryFromSupabase(id: string, userId: string): Promise<boolean> {
  const verifiedUserId = await getVerifiedSessionUserId(userId);
  if (!supabase || !verifiedUserId) return false;

  try {
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', verifiedUserId);
    if (error) return false;
    return true;
  } catch {
    return false;
  }
}

export async function saveProfileToSupabase(user: {
  id: string;
  email: string;
  name: string;
  username?: string;
  avatar_url?: string;
}): Promise<boolean> {
  const verifiedUserId = await getVerifiedSessionUserId(user.id);
  if (!supabase || !verifiedUserId) return false;

  try {
    const { error } = await supabase.from('profiles').upsert(
      {
        id: verifiedUserId,
        email: user.email,
        name: user.name,
        username: user.username || user.email.split('@')[0],
        avatar_url: user.avatar_url,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    if (error) {
      console.warn('Aviso ao salvar perfil no Supabase:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('Erro ao salvar perfil no Supabase:', err);
    return false;
  }
}

export async function fetchProfileFromSupabase(id: string) {
  const verifiedUserId = await getVerifiedSessionUserId(id);
  if (!supabase || !verifiedUserId) return null;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', verifiedUserId)
      .single();
    if (error) return null;
    return data;
  } catch {
    return null;
  }
}
