import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  Moon,
  Sun,
  Database,
  RefreshCw,
  FileSpreadsheet,
  FileJson,
  ShieldCheck,
  CheckCircle2,
  Lock,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { exportToJSON, exportToCSV, exportToExcelTable } from '../utils/exporters';
import { parseJSONBackup, parseCSVFile } from '../utils/importers';
import { PWAInstallPrompt } from '../components/common/PWAInstallPrompt';

export const SettingsView: React.FC = () => {
  const { items, wishlist, categories, resetToSeedData, showToast, importBackupData } = useCollection();
  const { theme, toggleTheme } = useTheme();
  const { user, isAuthenticated, isDemo } = useAuth();
  const [confirmReset, setConfirmReset] = useState(false);

  const jsonInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const handleExportJSON = () => {
    exportToJSON(items, wishlist, categories);
    showToast('Exportação Concluída', 'Arquivo JSON baixado com sucesso.', 'success');
  };

  const handleExportCSV = () => {
    exportToCSV(items);
    showToast('Exportação Concluída', 'Arquivo CSV baixado com sucesso.', 'success');
  };

  const handleExportExcel = () => {
    exportToExcelTable(items);
    showToast('Exportação Concluída', 'Planilha Excel gerada.', 'success');
  };

  const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024;

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAuthenticated || isDemo || !user) {
      showToast('Acesso Restrito', 'Faça login com uma conta real para restaurar backups.', 'warning');
      e.target.value = '';
      return;
    }

    if (!file.name.toLowerCase().endsWith('.json')) {
      showToast('Arquivo Inválido', 'Selecione um arquivo com extensão .json.', 'warning');
      e.target.value = '';
      return;
    }

    if (file.size === 0 || file.size > MAX_IMPORT_FILE_BYTES) {
      showToast('Tamanho Inválido', 'O arquivo JSON deve ter até 5 MB.', 'warning');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = parseJSONBackup(content, user.id);
      if (res.success && res.items) {
        importBackupData(res.items, res.wishlist, res.categories, 'replace');
      } else {
        showToast('Erro na Importação', res.error || 'Erro desconhecido', 'error');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isAuthenticated || isDemo || !user) {
      showToast('Acesso Restrito', 'Faça login com uma conta real para importar arquivos CSV.', 'warning');
      e.target.value = '';
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      showToast('Arquivo Inválido', 'Selecione um arquivo com extensão .csv.', 'warning');
      e.target.value = '';
      return;
    }

    if (file.size === 0 || file.size > MAX_IMPORT_FILE_BYTES) {
      showToast('Tamanho Inválido', 'O arquivo CSV deve ter até 5 MB.', 'warning');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const res = await parseCSVFile(content, user.id);
      if (res.success && res.items) {
        importBackupData(res.items, undefined, undefined, 'merge');
      } else {
        showToast('Erro na Importação', res.error || 'Erro desconhecido', 'error');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* PWA Install Banner */}
      <PWAInstallPrompt />

      {/* Sync Status Card - Shown only for authenticated non-demo accounts without exposing internal URLs/buckets */}
      {isAuthenticated && !isDemo ? (
        <div className="p-6 bg-gradient-to-r from-emerald-900/10 via-teal-900/10 to-indigo-900/10 dark:from-emerald-950/40 dark:via-teal-950/40 dark:to-indigo-950/40 border border-emerald-500/20 dark:border-emerald-500/30 rounded-3xl shadow-sm space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <span>Sincronização em Nuvem</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[10px] font-mono font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {isSupabaseConfigured ? 'Ativa' : 'Somente Local'}
                  </span>
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Dados isolados exclusivamente para sua conta autenticada
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-white/80 dark:bg-zinc-900/80 px-3 py-1.5 rounded-xl border border-zinc-200/80 dark:border-zinc-800">
              <ShieldCheck className="w-4 h-4" />
              <span>Sessão Protegida</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-5 bg-amber-500/10 border border-amber-500/30 rounded-3xl flex items-center gap-3 text-xs text-amber-800 dark:text-amber-200">
          <Lock className="w-5 h-5 text-amber-500 shrink-0" />
          <div>
            <p className="font-bold">Modo Visitante / Demonstração</p>
            <p className="opacity-90 mt-0.5">
              A sincronização em nuvem, restauração de backups e ações destrutivas estão bloqueadas neste modo. Entre com sua conta para habilitar todos os recursos.
            </p>
          </div>
        </div>
      )}

      {/* Theme Toggler (RF47) */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm flex items-center justify-between">
        <div className="space-y-1">
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100">Aparência do Sistema (Modo Escuro / Claro)</h3>
          <p className="text-xs text-zinc-400">Alterne entre o tema Dark minimalista e o tema Light de alta legibilidade</p>
        </div>

        <button
          onClick={toggleTheme}
          className="px-4 py-2.5 rounded-2xl bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-200 font-bold text-xs flex items-center gap-2 transition-all shadow-inner"
        >
          {theme === 'dark' ? (
            <>
              <Moon className="w-4 h-4 text-indigo-400" />
              <span>Modo Escuro Ativo</span>
            </>
          ) : (
            <>
              <Sun className="w-4 h-4 text-amber-500" />
              <span>Modo Claro Ativo</span>
            </>
          )}
        </button>
      </div>

      {/* Backup & Export (RF45) */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
        <div>
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
            <Download className="w-4 h-4 text-emerald-500" />
            Exportar Dados e Backup Completo (RF45)
          </h3>
          <p className="text-xs text-zinc-400 mt-0.5">
            Faça download dos seus itens cadastrados e lista de desejos para armazenamento seguro ou migração
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          <button
            onClick={handleExportJSON}
            className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 hover:border-indigo-500 text-left transition-all group"
          >
            <FileJson className="w-6 h-6 text-indigo-500 mb-2 group-hover:scale-110 transition-transform" />
            <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Backup JSON</h4>
            <p className="text-[10px] text-zinc-400 mt-0.5">Estruturado completo</p>
          </button>

          <button
            onClick={handleExportCSV}
            className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 hover:border-emerald-500 text-left transition-all group"
          >
            <FileSpreadsheet className="w-6 h-6 text-emerald-500 mb-2 group-hover:scale-110 transition-transform" />
            <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Planilha CSV</h4>
            <p className="text-[10px] text-zinc-400 mt-0.5">Para importar no Excel, Google Sheets</p>
          </button>

          <button
            onClick={handleExportExcel}
            className="p-4 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 hover:border-sky-500 text-left transition-all group"
          >
            <Database className="w-6 h-6 text-sky-500 mb-2 group-hover:scale-110 transition-transform" />
            <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">Relatório de Impressão</h4>
            <p className="text-[10px] text-zinc-400 mt-0.5">Visão tabulada organizada</p>
          </button>
        </div>
      </div>

      {/* Backup Import (RF46) - Restricted to Authenticated Users */}
      {isAuthenticated && !isDemo && (
        <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Upload className="w-4 h-4 text-indigo-500" />
              Importar e Restaurar Backup (RF46)
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">Carregue arquivos prévios em formato JSON ou CSV para restaurar o acervo</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            {/* JSON File Input */}
            <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-200 dark:border-zinc-700 space-y-2">
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block">Restaurar do JSON</span>
              <input
                ref={jsonInputRef}
                type="file"
                accept=".json"
                onChange={handleImportJSON}
                className="hidden"
              />
              <button
                onClick={() => jsonInputRef.current?.click()}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs rounded-xl transition-colors"
              >
                Selecionar arquivo .JSON
              </button>
            </div>

            {/* CSV File Input */}
            <div className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-2xl border border-zinc-200 dark:border-zinc-700 space-y-2">
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 block">Restaurar do CSV</span>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv"
                onChange={handleImportCSV}
                className="hidden"
              />
              <button
                onClick={() => csvInputRef.current?.click()}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors"
              >
                Selecionar arquivo .CSV
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Demo Data - Restricted to Authenticated Users */}
      {isAuthenticated && !isDemo && (
        <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-3">
          <h3 className="text-sm font-extrabold text-rose-500 flex items-center gap-2">
            <RefreshCw className="w-4 h-4" />
            Restaurar Dados Demonstrativos de Exemplo
          </h3>
          <p className="text-xs text-zinc-400">
            Reinicia os dados locais do sistema com a coleção inicial de demonstração.
          </p>
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="px-4 py-2 bg-rose-600/10 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-500/20 rounded-xl font-bold text-xs transition-all"
            >
              Resetar Banco para Dados Seed
            </button>
          ) : (
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => {
                  resetToSeedData();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl font-bold text-xs transition-all"
              >
                Confirmar Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-4 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 rounded-xl font-bold text-xs transition-all"
              >
                Cancelar
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
