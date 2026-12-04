import React, { useState } from 'react';
import {
  DollarSign,
  TrendingUp,
  BarChart2,
  Calendar,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  ShoppingBag,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useCollection } from '../context/CollectionContext';

export const ExpensesView: React.FC = () => {
  const { items, categories } = useCollection();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // RF27 & RF40: Filter strictly ONLY items with acquisition_mode "Comprado"
  const purchasedItems = items.filter((i) => i.acquisition_mode === 'Comprado');

  const filteredPurchased = purchasedItems.filter(
    (i) => selectedCategory === 'all' || i.category_id === selectedCategory
  );

  // Financial Metrics (RF38)
  const totalInvested = filteredPurchased.reduce((acc, i) => acc + (i.purchase_price || 0), 0);
  const purchasedCount = filteredPurchased.length;
  const averagePrice = purchasedCount > 0 ? totalInvested / purchasedCount : 0;

  const prices = filteredPurchased.map((i) => i.purchase_price || 0);
  const maxPurchase = prices.length > 0 ? Math.max(...prices) : 0;
  const minPurchase = prices.length > 0 ? Math.min(...prices) : 0;

  const currentYearStr = new Date().getFullYear().toString();
  const currentMonthStr = new Date().toISOString().slice(0, 7); // YYYY-MM

  const annualSpent = filteredPurchased
    .filter((i) => i.purchase_date && i.purchase_date.startsWith(currentYearStr))
    .reduce((acc, i) => acc + (i.purchase_price || 0), 0);

  const monthlySpent = filteredPurchased
    .filter((i) => i.purchase_date && i.purchase_date.startsWith(currentMonthStr))
    .reduce((acc, i) => acc + (i.purchase_price || 0), 0);

  // Category Spending Data (RF39)
  const categoryColors = ['#10b981', '#6366f1', '#f59e0b', '#ec4899', '#8b5cf6'];
  const categorySpendingData = categories
    .map((cat, idx) => {
      const spent = purchasedItems
        .filter((i) => i.category_id === cat.id)
        .reduce((acc, i) => acc + (i.purchase_price || 0), 0);

      return {
        name: cat.name,
        spent,
        color: categoryColors[idx % categoryColors.length],
      };
    })
    .filter((d) => d.spent > 0);

  // Monthly Spending Timeline Data (RF39)
  const monthlyMap: Record<string, number> = {};
  filteredPurchased.forEach((i) => {
    if (i.purchase_date) {
      const m = i.purchase_date.slice(0, 7);
      monthlyMap[m] = (monthlyMap[m] || 0) + (i.purchase_price || 0);
    }
  });

  const monthlyData = Object.keys(monthlyMap)
    .sort()
    .map((m) => ({
      mes: m,
      gasto: monthlyMap[m],
    }));

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 bg-gradient-to-r from-emerald-950 via-zinc-900 to-zinc-950 text-white rounded-3xl border border-zinc-800 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-400" />
            <h2 className="text-xl font-black tracking-tight">Módulo de Gastos e Aportes Financeiros</h2>
          </div>
          <p className="text-xs text-zinc-400">
            Controle financeiro estrito de compras ativas na coleção (exclui presentes e trocas)
          </p>
        </div>

        {/* Category Filter Dropdown (RF37) */}
        <div className="flex items-center gap-2 bg-zinc-900 px-4 py-2.5 rounded-2xl border border-zinc-800 shrink-0">
          <span className="text-xs text-zinc-400 font-semibold">Filtrar Categoria:</span>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-transparent text-xs font-bold text-emerald-400 focus:outline-none"
          >
            <option value="all">Visão Geral (Todas)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Metrics Grid (RF38) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Investimento Total</span>
          <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono mt-1 block">
            R$ {totalInvested.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-zinc-500 mt-1 block font-mono">{purchasedCount} compras realizadas</span>
        </div>

        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Preço Médio por Item</span>
          <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400 font-mono mt-1 block">
            R$ {averagePrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-zinc-500 mt-1 block font-mono">Média calculada</span>
        </div>

        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Gasto Mensal Atual</span>
          <span className="text-2xl font-black text-sky-600 dark:text-sky-400 font-mono mt-1 block">
            R$ {monthlySpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-zinc-500 mt-1 block font-mono">Ano: R$ {annualSpent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
        </div>

        <div className="p-5 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl shadow-sm space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Extremos de Compra</span>
          <div className="flex items-center justify-between text-xs pt-1">
            <span className="text-zinc-500 flex items-center gap-1 font-semibold">
              <ArrowUpRight className="w-3.5 h-3.5 text-rose-500" /> Maior:
            </span>
            <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
              R$ {maxPurchase.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 flex items-center gap-1 font-semibold">
              <ArrowDownRight className="w-3.5 h-3.5 text-emerald-500" /> Menor:
            </span>
            <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
              R$ {minPurchase.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      {/* Spending Charts (RF39) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Spending Bar Chart */}
        <div className="lg:col-span-8 p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Evolução do Gasto Mensal
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">Valores totais pagos em compras por mês</p>
          </div>

          <div className="h-64 w-full">
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData}>
                  <XAxis dataKey="mes" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} tickFormatter={(v) => `R$${v}`} />
                  <Tooltip
                    formatter={(val: number) => [`R$ ${val.toFixed(2)}`, 'Gasto']}
                    contentStyle={{ backgroundColor: '#18181b', borderRadius: '12px', border: '1px solid #3f3f46', color: '#fff' }}
                  />
                  <Bar dataKey="gasto" fill="#10b981" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                Nenhuma compra registrada para gerar gráfico mensal.
              </div>
            )}
          </div>
        </div>

        {/* Spending by Category Pie */}
        <div className="lg:col-span-4 p-6 bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl shadow-sm space-y-4">
          <div>
            <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight">
              Gasto por Categoria
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">Divisão dos recursos investidos</p>
          </div>

          <div className="h-48 w-full">
            {categorySpendingData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categorySpendingData} cx="50%" cy="50%" innerRadius={45} outerRadius={70} paddingAngle={4} dataKey="spent">
                    {categorySpendingData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: number) => [`R$ ${val.toFixed(2)}`, 'Gasto']}
                    contentStyle={{ backgroundColor: '#18181b', borderRadius: '12px', border: '1px solid #3f3f46', color: '#fff' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400">Sem compras ativas</div>
            )}
          </div>

          <div className="space-y-1.5 pt-2">
            {categorySpendingData.map((cat) => (
              <div key={cat.name} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
                  <span className="text-zinc-700 dark:text-zinc-300 font-medium">{cat.name}</span>
                </div>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  R$ {cat.spent.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
