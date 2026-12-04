import Papa from 'papaparse';
import { Category, CollectionItem, WishlistItem } from '../types';
import { escapeHtml } from './urlValidator';

/**
 * Neutralizes spreadsheet formula injection (CSV/Excel) when a cell starts with
 * formula triggers (=, +, -, @) or leading tab/CR/LF characters.
 */
export function neutralizeSpreadsheetFormula(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (!str) return '';
  if (/^[\t\r\n]*[=+\-@]|^[\t\r\n]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function exportToJSON(
  items: CollectionItem[],
  wishlist: WishlistItem[],
  categories: Category[]
) {
  const exportData = {
    app: 'Coleciona (Collection Vault)',
    version: '1.0',
    exported_at: new Date().toISOString(),
    categories,
    items,
    wishlist,
  };

  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `coleciona_backup_${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToCSV(items: CollectionItem[]) {
  const flattened = items.map((item) => ({
    'Código Interno': neutralizeSpreadsheetFormula(item.internal_code),
    'Código Tombamento': neutralizeSpreadsheetFormula(item.tombamento_code || ''),
    'Nome do Item': neutralizeSpreadsheetFormula(item.name),
    'Categoria': neutralizeSpreadsheetFormula(item.category_name),
    'Forma de Aquisição': neutralizeSpreadsheetFormula(item.acquisition_mode),
    'Status': neutralizeSpreadsheetFormula(item.status),
    'Personagem': neutralizeSpreadsheetFormula(item.character || ''),
    'Autor/Criador': neutralizeSpreadsheetFormula(item.author || ''),
    'Fabricante': neutralizeSpreadsheetFormula(item.manufacturer || ''),
    'Editora': neutralizeSpreadsheetFormula(item.publisher || ''),
    'Coleção/Série': neutralizeSpreadsheetFormula(item.collection || ''),
    'Volume': neutralizeSpreadsheetFormula(item.volume || ''),
    'ISBN': neutralizeSpreadsheetFormula(item.isbn || ''),
    'Escala': neutralizeSpreadsheetFormula(item.scale || ''),
    'Material': neutralizeSpreadsheetFormula(item.material || ''),
    'Data Compra': neutralizeSpreadsheetFormula(item.purchase_date || ''),
    'Valor Pago (R$)': Math.max(0, item.purchase_price || 0).toFixed(2),
    'Valor Atual (R$)': Math.max(0, item.current_value || 0).toFixed(2),
    'Local Compra': neutralizeSpreadsheetFormula(item.purchase_location || ''),
    'Observações': neutralizeSpreadsheetFormula(item.notes || ''),
  }));

  const csv = Papa.unparse(flattened);
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `coleciona_itens_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportToExcelTable(items: CollectionItem[]) {
  // Generates escaped HTML table format that Excel opens safely as .xls
  const headers = [
    'Código Interno',
    'Tombamento',
    'Nome',
    'Categoria',
    'Aquisição',
    'Status',
    'Fabricante',
    'Autor',
    'Editora',
    'Valor Pago (R$)',
    'Valor Atual (R$)',
    'Data Compra',
    'Local',
  ];

  const safeCell = (val: unknown) => escapeHtml(neutralizeSpreadsheetFormula(val));

  const tableHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head><meta charset="utf-8"></head>
    <body>
      <table border="1">
        <thead>
          <tr style="background-color: #18181b; color: #ffffff; font-weight: bold;">
            ${headers.map((h) => `<th style="padding: 8px;">${escapeHtml(h)}</th>`).join('')}
          </tr>
        </thead>
        <tbody>
          ${items
            .map(
              (item) => `
            <tr>
              <td>${safeCell(item.internal_code)}</td>
              <td>${safeCell(item.tombamento_code || '')}</td>
              <td>${safeCell(item.name)}</td>
              <td>${safeCell(item.category_name)}</td>
              <td>${safeCell(item.acquisition_mode)}</td>
              <td>${safeCell(item.status)}</td>
              <td>${safeCell(item.manufacturer || '')}</td>
              <td>${safeCell(item.author || '')}</td>
              <td>${safeCell(item.publisher || '')}</td>
              <td>${escapeHtml(Math.max(0, item.purchase_price || 0).toFixed(2))}</td>
              <td>${escapeHtml(Math.max(0, item.current_value || 0).toFixed(2))}</td>
              <td>${safeCell(item.purchase_date || '')}</td>
              <td>${safeCell(item.purchase_location || '')}</td>
            </tr>
          `
            )
            .join('')}
        </tbody>
      </table>
    </body>
    </html>
  `;

  const blob = new Blob([tableHtml], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `coleciona_relatorio_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
