import React from 'react';
import {
  Boxes,
  Box,
  BookOpen,
  BookMarked,
  Heart,
  DollarSign,
  Gift,
  TrendingUp,
  Clock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useCollection } from '../context/CollectionContext';
import { ItemCard } from '../components/items/ItemCard';

export const Dashboard: React.FC = () => {
  const { items, wishlist, categories, setActiveView, setSelectedCategoryId } = useCollection();

  // Metrics (RF14)
  const totalItems = items.length;
  const totalWishlist = wishlist.length;

  const purchasedItems = items.filter((i) => i.acquisition_mode === 'Comprado');
  const giftedItems = items.filter((i) => i.acquisition_mode !== 'Comprado');

  const totalInvested = purchasedItems.reduce((acc, i) => acc + (i.purchase_price || 0), 0);
  const totalEstimatedVal = items.reduce((acc, i) => acc + (i.current_value || 0), 0);

  // Current Month Purchases Total (RF16)
  const currentMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM
  const currentMonthPurchases = purchasedItems.filter(
    (i) => i.purchase_date && i.purchase_date.startsWith(currentMonthStr)
  );
  const currentMonthSpent = currentMonthPurchases.reduce((acc, i) => acc + (i.purchase_price || 0), 0);

  // Recent items (RF15)
  const recentItems = [...items]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 4);

  // Category Distribution Data (RF18)
  const categoryColors = ['#f59e0b', '#10b981', '#6366f1', '#ec4899', '#8b5cf6', '#06b6d4'];
  const categoryData = categories.map((cat, idx) => {
    const count = items.filter((i) => i.category_id === cat.id).length;
    return {
      name: cat.name,
      value: count,
      color: categoryColors[idx % categoryColors.length],
    };
  }).filter((d) => d.value > 0);

  // Timeline Purchase Data (RF17)
  const timelineMap: Record<string, number> = {};
  purchasedItems.forEach((item) => {
    if (item.purchase_date) {
      const monthLabel = item.purchase_date.slice(0, 7); // YYYY-MM
      timelineMap[monthLabel] = (timelineMap[monthLabel] || 0) + (item.purchase_price || 0);
    }
  });

  const timelineData = Object.keys(timelineMap)
    .sort()
    .map((month) => ({
      month,
      valor: timelineMap[month],
    }));

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="p-6 bg-gradient-to-r from-indigo-900 via-zinc-900 to-zinc-950 text-white rounded-3xl border border-zinc-800 shadow-xl relative overflow-hidden">
        <div className="relative z-10 space-y-2 max-w-2xl">
          <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-black uppercase tracking-wider border border-indigo-500/30">
            Painel Geral da Coleção
          </span>
          <h2 className="text-2xl font-black tracking-tight leading-tight">
            Seu acervo em números, gráficos e valor patrimonial
          </h2>
          <p className="text-xs text-zinc-400">
            Acompanhe o crescimento das suas action figures, livros, mangás e itens da lista de desejos em tempo real.
          </p>
        </div>
      </div>

      {/* Primary Metric Cards Grid (RF14, RF16) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Itens */}
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Total de Itens</span>
            <span className="text-2xl font-black text-zinc-900 dark:text-zinc-100 font-mono mt-1 block">
              {totalItems}
            </span>
            <span className="text-[11px] text-zinc-500 mt-1 block">
              {purchasedItems.length} comprados • {giftedItems.length} ganhos
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
            <Boxes className="w-6 h-6" />
          </div>
        </div>

        {/* Investimento Total */}
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Investimento Total</span>
            <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
              R$ {totalInvested.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[11px] text-zinc-500 mt-1 block">
              Val. Est.: R$ {totalEstimatedVal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* Compras no Mês Atual (RF16) */}
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Compras do Mês</span>
            <span className="text-2xl font-black text-sky-600 dark:text-sky-400 font-mono mt-1 block">
              R$ {currentMonthSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[11px] text-zinc-500 mt-1 block">
              {currentMonthPurchases.length} {currentMonthPurchases.length === 1 ? 'compra' : 'compras'} este mês
            </span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-sky-500/10 text-sky-500 flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Wishlist */}
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Lista de Desejos</span>
            <span className="text-2xl font-black text-rose-600 dark:text-rose-400 font-mono mt-1 block">
              {totalWishlist}
            </span>
            <span className="text-[11px] text-zinc-500 mt-1 block">Itens mapeados</span>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center">
            <Heart className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Category Breakdown Cards Row (RF14) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const count = items.filter((i) => i.category_id === cat.id).length;
          return (
            <div
              key={cat.id}
              onClick={() => {
                setActiveView('collection');
                setSelectedCategoryId(cat.id);
              }}
              className="p-4 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm hover:border-indigo-500/50 cursor-pointer transition-all flex items-center justify-between group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-700 dark:text-zinc-300 font-bold">
                  {cat.prefix}
                </div>
                <div>
                  <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 group-hover:text-indigo-500 transition-colors">
                    {cat.name}
                  </h4>
                  <span className="text-[11px] text-zinc-400 font-mono">{count} itens</span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-1 transition-transform" />
            </div>
          );
        })}
      </div>

      {/* Charts Section (RF17, RF18) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Purchase Timeline Line Chart (RF17) */}
        <div className="lg:col-span-8 p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
                Linha do Tempo de Compras (Aporte Mensal)
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">Histórico financeiro acumulado por mês de aquisição</p>
            </div>
          </div>

          <div className="h-64 w-full">
            {timelineData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={timelineData}>
                  <defs>
                    <linearGradient id="colorValor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="month" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} tickFormatter={(v) => `R$${v}`} />
                  <Tooltip
                    formatter={(val: number) => [`R$ ${val.toFixed(2)}`, 'Gasto']}
                    contentStyle={{ backgroundColor: '#18181b', borderRadius: '12px', border: '1px solid #3f3f46', color: '#fff' }}
                  />
                  <Area type="monotone" dataKey="valor" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorValor)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                Ainda não há dados suficientes de compras registradas para montar o gráfico.
              </div>
            )}
          </div>
        </div>

        {/* Category Distribution Chart (RF18) */}
        <div className="lg:col-span-4 p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Distribuição por Categoria
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">Proporção dos itens no acervo</p>
          </div>

          <div className="h-48 w-full">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} paddingAngle={4} dataKey="value">
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#18181b', borderRadius: '12px', border: '1px solid #3f3f46', color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400">Sem itens registrados</div>
            )}
          </div>

          <div className="space-y-1.5 pt-2">
            {categoryData.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-zinc-700 dark:text-zinc-300 font-medium">{cat.name}</span>
                </div>
                <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">{cat.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Items Registered (RF15) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight flex items-center gap-2">
            <Clock className="w-4 h-4 text-indigo-500" />
            Últimos Itens Cadastrados
          </h3>
          <button
            onClick={() => setActiveView('collection')}
            className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
          >
            Ver todos ({items.length})
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {recentItems.map((item) => (
            <ItemCard key={item.id} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
};
