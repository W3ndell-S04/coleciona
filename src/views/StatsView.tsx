import React from 'react';
import {
  BarChart3,
  Award,
  Crown,
  Store,
  User,
  BookOpen,
  DollarSign,
  TrendingUp,
  Gift,
  Calendar,
  Layers,
} from 'lucide-react';
import { useCollection } from '../context/CollectionContext';

export const StatsView: React.FC = () => {
  const { items, categories } = useCollection();

  if (items.length === 0) {
    return (
      <div className="p-12 text-center bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl space-y-3">
        <BarChart3 className="w-10 h-10 mx-auto text-zinc-400" />
        <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-base">Estatísticas indisponíveis</h3>
        <p className="text-xs text-zinc-400">Cadastre itens na sua coleção para visualizar análises detalhadas.</p>
      </div>
    );
  }

  // RF41 Calculations
  // 1. Maior & Menor item por valor
  const sortedByVal = [...items].sort(
    (a, b) =>
      (b.acquisition_mode === 'Comprado' ? b.purchase_price || 0 : b.current_value || 0) -
      (a.acquisition_mode === 'Comprado' ? a.purchase_price || 0 : a.current_value || 0)
  );
  const highestValueItem = sortedByVal[0];
  const lowestValueItem = sortedByVal[sortedByVal.length - 1];

  // 2. Categoria com mais itens
  const categoryCounts: Record<string, number> = {};
  items.forEach((i) => {
    categoryCounts[i.category_name] = (categoryCounts[i.category_name] || 0) + 1;
  });
  const topCategoryName = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  // 3. Fabricante favorita
  const mfgCounts: Record<string, number> = {};
  items.forEach((i) => {
    if (i.manufacturer) {
      mfgCounts[i.manufacturer] = (mfgCounts[i.manufacturer] || 0) + 1;
    }
  });
  const topManufacturer = Object.entries(mfgCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  // 4. Editora com mais livros/mangás
  const pubCounts: Record<string, number> = {};
  items.forEach((i) => {
    if (i.publisher) {
      pubCounts[i.publisher] = (pubCounts[i.publisher] || 0) + 1;
    }
  });
  const topPublisher = Object.entries(pubCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  // 5. Autor mais presente
  const authorCounts: Record<string, number> = {};
  items.forEach((i) => {
    if (i.author) {
      authorCounts[i.author] = (authorCounts[i.author] || 0) + 1;
    }
  });
  const topAuthor = Object.entries(authorCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  // 6. Loja onde mais comprou
  const storeCounts: Record<string, number> = {};
  items.forEach((i) => {
    if (i.purchase_location) {
      storeCounts[i.purchase_location] = (storeCounts[i.purchase_location] || 0) + 1;
    }
  });
  const topStore = Object.entries(storeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

  // 7. Valor médio por item
  const totalValueSum = items.reduce(
    (acc, i) => acc + (i.acquisition_mode === 'Comprado' ? i.purchase_price || 0 : i.current_value || 0),
    0
  );
  const averageValue = totalValueSum / items.length;

  // 8. Comprados vs Ganhos
  const purchasedCount = items.filter((i) => i.acquisition_mode === 'Comprado').length;
  const giftedCount = items.length - purchasedCount;

  // 9. Distribuição por ano de aquisição
  const yearCounts: Record<string, number> = {};
  items.forEach((i) => {
    const d = i.purchase_date || i.received_date || i.created_at;
    if (d) {
      const yr = d.slice(0, 4);
      yearCounts[yr] = (yearCounts[yr] || 0) + 1;
    }
  });

  // 10. Cadastrados nos últimos 30 dias
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const recentCount = items.filter((i) => new Date(i.created_at) >= thirtyDaysAgo).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 bg-gradient-to-r from-purple-950 via-zinc-900 to-zinc-950 text-white rounded-3xl border border-zinc-800 shadow-xl flex items-center justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-purple-400" />
            <h2 className="text-xl font-black tracking-tight">Estatísticas & Insights do Acervo</h2>
          </div>
          <p className="text-xs text-zinc-400">
            Análises calculadas automaticamente com base na sua coleção ativa (RF41)
          </p>
        </div>
      </div>

      {/* Top Highlights Grid (RF41) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Highest Value Item */}
        {highestValueItem && (
          <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 flex items-center gap-1">
              <Crown className="w-3.5 h-3.5" /> Maior Item da Coleção
            </span>
            <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 line-clamp-1">
              {highestValueItem.name}
            </h4>
            <span className="text-base font-black text-emerald-600 dark:text-emerald-400 font-mono block">
              R${' '}
              {(highestValueItem.acquisition_mode === 'Comprado'
                ? highestValueItem.purchase_price
                : highestValueItem.current_value
              )?.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] text-zinc-400 block font-mono">{highestValueItem.internal_code}</span>
          </div>
        )}

        {/* Categoria Mais Popular */}
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-500 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> Categoria Dominante
          </span>
          <h4 className="text-lg font-black text-zinc-900 dark:text-zinc-100">{topCategoryName}</h4>
          <span className="text-xs text-zinc-500 block font-medium">
            {categoryCounts[topCategoryName] || 0} itens nesta categoria
          </span>
        </div>

        {/* Fabricante Favorita */}
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-500 flex items-center gap-1">
            <Award className="w-3.5 h-3.5" /> Fabricante Favorita
          </span>
          <h4 className="text-lg font-black text-zinc-900 dark:text-zinc-100 truncate">{topManufacturer}</h4>
          <span className="text-xs text-zinc-500 block font-medium">
            {mfgCounts[topManufacturer] || 0} figuras registradas
          </span>
        </div>

        {/* Loja Principal */}
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-500 flex items-center gap-1">
            <Store className="w-3.5 h-3.5" /> Loja Onde Mais Comprou
          </span>
          <h4 className="text-lg font-black text-zinc-900 dark:text-zinc-100 truncate">{topStore}</h4>
          <span className="text-xs text-zinc-500 block font-medium">
            {storeCounts[topStore] || 0} compras efetuadas
          </span>
        </div>
      </div>

      {/* Secondary Specs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Books & Manga Insights */}
        <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-2 border-b pb-3 border-zinc-100 dark:border-zinc-800">
            <BookOpen className="w-4 h-4 text-emerald-500" />
            Livros e Mangás
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-zinc-500 font-medium">Editora com Mais Livros:</span>
              <strong className="text-zinc-900 dark:text-zinc-100">{topPublisher}</strong>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500 font-medium">Autor Mais Presente:</span>
              <strong className="text-zinc-900 dark:text-zinc-100">{topAuthor}</strong>
            </div>
          </div>
        </div>

        {/* Acquisition Breakdown */}
        <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-2 border-b pb-3 border-zinc-100 dark:border-zinc-800">
            <Gift className="w-4 h-4 text-purple-500" />
            Comprados vs. Ganhos
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-zinc-500 font-medium">Itens Comprados:</span>
              <strong className="text-emerald-600 font-bold">{purchasedCount} ({( (purchasedCount/items.length)*100 ).toFixed(0)}%)</strong>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500 font-medium">Presentes / Trocas:</span>
              <strong className="text-purple-500 font-bold">{giftedCount} ({( (giftedCount/items.length)*100 ).toFixed(0)}%)</strong>
            </div>
            <div className="flex justify-between items-center py-1 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-zinc-500 font-medium">Valor Médio Geral:</span>
              <strong className="font-mono text-zinc-900 dark:text-zinc-100">R$ {averageValue.toFixed(2)}</strong>
            </div>
          </div>
        </div>

        {/* Recent & Years */}
        <div className="p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 uppercase tracking-wider flex items-center gap-2 border-b pb-3 border-zinc-100 dark:border-zinc-800">
            <Calendar className="w-4 h-4 text-indigo-500" />
            Período e Atividade
          </h3>

          <div className="space-y-3 text-xs">
            <div className="flex justify-between items-center py-1">
              <span className="text-zinc-500 font-medium">Cadastrados nos últimos 30 dias:</span>
              <strong className="text-indigo-500 font-bold">{recentCount} novos itens</strong>
            </div>

            <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-[10px] text-zinc-400 uppercase font-bold block mb-1">Anos de Aquisição:</span>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(yearCounts).map(([yr, cnt]) => (
                  <span key={yr} className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 font-mono text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                    {yr}: {cnt}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
