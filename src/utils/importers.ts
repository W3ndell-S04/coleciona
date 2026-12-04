import Papa from 'papaparse';
import {
  AcquisitionMode,
  Category,
  CollectionItem,
  ItemStatus,
  WishlistItem,
  WishlistPriority,
} from '../types';
import { DEFAULT_FALLBACK_PHOTO, sanitizeHttpUrl } from './urlValidator';

export interface ImportResult {
  success: boolean;
  importedItemsCount: number;
  importedWishlistCount: number;
  items?: CollectionItem[];
  wishlist?: WishlistItem[];
  categories?: Category[];
  error?: string;
}

const MAX_IMPORT_CHARS = 5 * 1024 * 1024; // 5 MB text limit
const MAX_IMPORT_RECORDS = 5000;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const RESERVED_DEFAULT_PREFIXES = new Set(['AF', 'LV', 'MG']);

const VALID_ACQUISITION_MODES: AcquisitionMode[] = ['Comprado', 'Presente', 'Troca', 'Outro'];
const VALID_ITEM_STATUSES: ItemStatus[] = ['Lacrado', 'Novo', 'Usado', 'Aberto'];
const VALID_WISHLIST_PRIORITIES: WishlistPriority[] = ['Alta', 'Média', 'Baixa'];

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return Boolean(val && typeof val === 'object' && !Array.isArray(val));
}

function safeStr(val: unknown, maxLen = 200, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : fallback;
}

function safeNonNegativeNumber(val: unknown, fallback = 0): number {
  const num = typeof val === 'number' ? val : typeof val === 'string' ? parseFloat(val) : NaN;
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.round(num * 100) / 100;
}

function safeExtras(val: unknown): Record<string, string | number | boolean> | undefined {
  if (!isPlainRecord(val)) return undefined;
  const clean: Record<string, string | number | boolean> = {};
  let count = 0;
  for (const key of Object.keys(val)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    if (count >= 30) break;
    const raw = val[key];
    if (typeof raw === 'string') {
      clean[key.slice(0, 50)] = raw.slice(0, 300);
      count++;
    } else if (typeof raw === 'number' && Number.isFinite(raw)) {
      clean[key.slice(0, 50)] = raw;
      count++;
    } else if (typeof raw === 'boolean') {
      clean[key.slice(0, 50)] = raw;
      count++;
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined;
}

function containsDangerousJsonKeys(rawJson: string): boolean {
  let detected = false;
  JSON.parse(rawJson, (key, value) => {
    if (FORBIDDEN_KEYS.has(key)) {
      detected = true;
      return undefined;
    }
    return value;
  });
  return detected;
}

function sanitizeCategoryPrefix(rawPrefix: unknown, isCustom: boolean, fallbackIndex: number): string {
  const cleaned =
    typeof rawPrefix === 'string'
      ? rawPrefix.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4)
      : '';
  if (cleaned.length >= 2 && (!isCustom || !RESERVED_DEFAULT_PREFIXES.has(cleaned))) {
    return cleaned;
  }
  return `C${String((fallbackIndex % 90) + 10)}`;
}

export function parseJSONBackup(jsonString: string, userId: string): ImportResult {
  if (!userId) {
    return {
      success: false,
      importedItemsCount: 0,
      importedWishlistCount: 0,
      error: 'Usuário autenticado obrigatório para importar backup.',
    };
  }

  if (typeof jsonString !== 'string' || !jsonString.trim()) {
    return {
      success: false,
      importedItemsCount: 0,
      importedWishlistCount: 0,
      error: 'Arquivo JSON vazio.',
    };
  }

  if (jsonString.length > MAX_IMPORT_CHARS) {
    return {
      success: false,
      importedItemsCount: 0,
      importedWishlistCount: 0,
      error: 'O arquivo JSON excede o limite máximo permitido de 5 MB.',
    };
  }

  try {
    if (containsDangerousJsonKeys(jsonString)) {
      return {
        success: false,
        importedItemsCount: 0,
        importedWishlistCount: 0,
        error: 'Arquivo JSON contém propriedades não permitidas.',
      };
    }

    const parsed: unknown = JSON.parse(jsonString);
    if (!isPlainRecord(parsed)) {
      return {
        success: false,
        importedItemsCount: 0,
        importedWishlistCount: 0,
        error: 'Estrutura de arquivo JSON inválida.',
      };
    }

    const rawItems = Array.isArray(parsed.items) ? parsed.items.slice(0, MAX_IMPORT_RECORDS) : [];
    const rawWishlist = Array.isArray(parsed.wishlist) ? parsed.wishlist.slice(0, MAX_IMPORT_RECORDS) : [];
    const rawCategories = Array.isArray(parsed.categories) ? parsed.categories.slice(0, 200) : [];

    const nowIso = new Date().toISOString();

    const items: CollectionItem[] = rawItems.filter(isPlainRecord).map((item, idx) => {
      const acq = item.acquisition_mode as AcquisitionMode;
      const st = item.status as ItemStatus;
      const rawCode = safeStr(item.internal_code, 20).replace(/[^a-zA-Z0-9_-]/g, '');

      return {
        id: safeStr(item.id, 80, `imp_${Date.now()}_${idx}`),
        user_id: userId,
        internal_code: rawCode || `IMP${String(idx + 1).padStart(6, '0')}`,
        tombamento_code: safeStr(item.tombamento_code, 40) || undefined,
        name: safeStr(item.name, 160, 'Item Importado'),
        category_id: safeStr(item.category_id, 80, 'cat_figures'),
        category_name: safeStr(item.category_name, 60, 'Action Figures'),
        character: safeStr(item.character, 100) || undefined,
        author: safeStr(item.author, 100) || undefined,
        manufacturer: safeStr(item.manufacturer, 100) || undefined,
        publisher: safeStr(item.publisher, 100) || undefined,
        line: safeStr(item.line, 100) || undefined,
        collection: safeStr(item.collection, 100) || undefined,
        volume: safeStr(item.volume, 40) || undefined,
        isbn: safeStr(item.isbn, 30) || undefined,
        scale: safeStr(item.scale, 30) || undefined,
        material: safeStr(item.material, 80) || undefined,
        acquisition_mode: VALID_ACQUISITION_MODES.includes(acq) ? acq : 'Comprado',
        purchase_date: safeStr(item.purchase_date, 30) || undefined,
        purchase_price: safeNonNegativeNumber(item.purchase_price, 0),
        current_value: safeNonNegativeNumber(item.current_value, 0),
        purchase_location: safeStr(item.purchase_location, 120) || undefined,
        purchase_link: sanitizeHttpUrl(item.purchase_link) || undefined,
        received_date: safeStr(item.received_date, 30) || undefined,
        status: VALID_ITEM_STATUSES.includes(st) ? st : 'Novo',
        notes: safeStr(item.notes, 2000) || undefined,
        main_photo: sanitizeHttpUrl(item.main_photo, DEFAULT_FALLBACK_PHOTO),
        photos: Array.isArray(item.photos)
          ? item.photos.slice(0, 20).map((p) => sanitizeHttpUrl(p)).filter(Boolean)
          : [],
        attributes_extras: safeExtras(item.attributes_extras),
        created_at: safeStr(item.created_at, 40, nowIso),
        updated_at: safeStr(item.updated_at, 40, nowIso),
      };
    });

    const wishlist: WishlistItem[] = rawWishlist.filter(isPlainRecord).map((w, idx) => {
      const priority = w.priority as WishlistPriority;
      const desiredPrice = w.desired_price !== undefined ? safeNonNegativeNumber(w.desired_price) : undefined;
      const bestPrice = w.best_price_found !== undefined ? safeNonNegativeNumber(w.best_price_found) : undefined;

      return {
        id: safeStr(w.id, 80, `wish_imp_${Date.now()}_${idx}`),
        user_id: userId,
        name: safeStr(w.name, 160, 'Item Desejado'),
        category_id: safeStr(w.category_id, 80, 'cat_figures'),
        category_name: safeStr(w.category_name, 60, 'Action Figures'),
        desired_price: desiredPrice,
        best_price_found: bestPrice,
        store_name: safeStr(w.store_name, 100) || undefined,
        link: sanitizeHttpUrl(w.link) || undefined,
        image_url: sanitizeHttpUrl(w.image_url, DEFAULT_FALLBACK_PHOTO),
        priority: VALID_WISHLIST_PRIORITIES.includes(priority) ? priority : 'Média',
        notes: safeStr(w.notes, 1000) || undefined,
        created_at: safeStr(w.created_at, 40, nowIso),
      };
    });

    const categories: Category[] = rawCategories.filter(isPlainRecord).map((c, idx) => {
      const isCustom = Boolean(c.is_custom);
      return {
        id: safeStr(c.id, 80, `cat_imp_${Date.now()}_${idx}`),
        user_id: isCustom ? userId : undefined,
        name: safeStr(c.name, 50, `Categoria ${idx + 1}`),
        prefix: isCustom
          ? sanitizeCategoryPrefix(c.prefix, true, idx)
          : sanitizeCategoryPrefix(c.prefix, false, idx),
        icon_name: safeStr(c.icon_name, 40, 'FolderPlus'),
        color: safeStr(c.color, 30, 'indigo'),
        is_custom: isCustom,
      };
    });

    return {
      success: true,
      importedItemsCount: items.length,
      importedWishlistCount: wishlist.length,
      items,
      wishlist,
      categories,
    };
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Erro ao processar JSON';
    return {
      success: false,
      importedItemsCount: 0,
      importedWishlistCount: 0,
      error: message,
    };
  }
}

export function parseCSVFile(csvContent: string, userId: string): Promise<ImportResult> {
  if (!userId) {
    return Promise.resolve({
      success: false,
      importedItemsCount: 0,
      importedWishlistCount: 0,
      error: 'Usuário autenticado obrigatório para importar CSV.',
    });
  }

  if (typeof csvContent !== 'string' || !csvContent.trim()) {
    return Promise.resolve({
      success: false,
      importedItemsCount: 0,
      importedWishlistCount: 0,
      error: 'Arquivo CSV vazio.',
    });
  }

  if (csvContent.length > MAX_IMPORT_CHARS) {
    return Promise.resolve({
      success: false,
      importedItemsCount: 0,
      importedWishlistCount: 0,
      error: 'O arquivo CSV excede o limite máximo de 5 MB.',
    });
  }

  return new Promise((resolve) => {
    Papa.parse(csvContent, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const rawRows = (Array.isArray(results.data) ? results.data : []).slice(0, MAX_IMPORT_RECORDS) as Record<
            string,
            unknown
          >[];

          const nowIso = new Date().toISOString();
          const importedItems: CollectionItem[] = rawRows.filter(isPlainRecord).map((row, idx) => {
            const rawCode = safeStr(row['Código Interno'] ?? row['codigo'], 20);
            const internal_code =
              rawCode.replace(/[^a-zA-Z0-9_-]/g, '') || `IMP${String(idx + 1).padStart(6, '0')}`;
            const category_name = safeStr(row['Categoria'] ?? row['categoria'], 60, 'Action Figures');
            const rawAcq = safeStr(row['Forma de Aquisição'] ?? row['aquisicao'], 20, 'Comprado') as AcquisitionMode;
            const rawStatus = safeStr(row['Status'] ?? row['status'], 20, 'Novo') as ItemStatus;

            return {
              id: `imp_${Date.now()}_${idx}`,
              user_id: userId,
              internal_code,
              tombamento_code: safeStr(row['Código Tombamento'] ?? row['tombamento'], 40),
              name: safeStr(row['Nome do Item'] ?? row['nome'], 160, 'Item Importado'),
              category_id: category_name.toLowerCase().includes('livro')
                ? 'cat_books'
                : category_name.toLowerCase().includes('mang')
                  ? 'cat_mangas'
                  : 'cat_figures',
              category_name,
              acquisition_mode: VALID_ACQUISITION_MODES.includes(rawAcq) ? rawAcq : 'Comprado',
              status: VALID_ITEM_STATUSES.includes(rawStatus) ? rawStatus : 'Novo',
              character: safeStr(row['Personagem'] ?? row['personagem'], 100),
              author: safeStr(row['Autor/Criador'] ?? row['autor'], 100),
              manufacturer: safeStr(row['Fabricante'] ?? row['fabricante'], 100),
              publisher: safeStr(row['Editora'] ?? row['editora'], 100),
              collection: safeStr(row['Coleção/Série'] ?? row['colecao'], 100),
              volume: safeStr(row['Volume'] ?? row['volume'], 40),
              isbn: safeStr(row['ISBN'] ?? row['isbn'], 30),
              scale: safeStr(row['Escala'] ?? row['escala'], 30),
              material: safeStr(row['Material'] ?? row['material'], 80),
              purchase_date: safeStr(row['Data Compra'] ?? row['data'], 30, nowIso.slice(0, 10)),
              purchase_price: safeNonNegativeNumber(row['Valor Pago (R$)'] ?? row['preco'], 0),
              current_value: safeNonNegativeNumber(row['Valor Atual (R$)'] ?? row['valor'], 0),
              purchase_location: safeStr(row['Local Compra'] ?? row['local'], 120),
              notes: safeStr(row['Observações'] ?? row['notas'], 2000),
              main_photo: DEFAULT_FALLBACK_PHOTO,
              photos: [],
              created_at: nowIso,
              updated_at: nowIso,
            };
          });

          resolve({
            success: true,
            importedItemsCount: importedItems.length,
            importedWishlistCount: 0,
            items: importedItems,
          });
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : 'Erro ao mapear colunas do CSV';
          resolve({
            success: false,
            importedItemsCount: 0,
            importedWishlistCount: 0,
            error: message,
          });
        }
      },
      error: (err) => {
        resolve({
          success: false,
          importedItemsCount: 0,
          importedWishlistCount: 0,
          error: err.message,
        });
      },
    });
  });
}
