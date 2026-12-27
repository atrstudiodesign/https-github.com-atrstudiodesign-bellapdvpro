import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useNicheStore } from '../store/niche';
import { Plus, Search, Edit, Trash2, Package, Tag, Filter, X, Sparkles, Printer, ArrowUpDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { useAuthStore } from '../store/auth';
import { productMeta, stockState, expiryState, localDay, matchesCatalog, brl } from '../lib/commerceCore';
import { catalogPhoto,safeCatalogPhoto } from '../lib/catalogPhoto';
import { printLabels } from '../lib/commercePrint';

const initialServices: CatalogItem[] = [
  { id: '1', name: 'Corte Degradê', category: 'Cabelo', price: 45.00, duration: '45 min', type: 'service' },
  { id: '2', name: 'Barba Tradicional', category: 'Barba', price: 35.00, duration: '30 min', type: 'service' },
  { id: '3', name: 'Combo Corte + Barba', category: 'Combo', price: 70.00, duration: '1h 15min', type: 'service' },
];

const initialProducts: CatalogItem[] = [
  { id: 'P1', name: 'Pomada Modeladora Efeito Matte', category: 'Finalizadores', price: 55.00, stock: 12, type: 'product' },
  { id: 'P2', name: 'Óleo para Barba', category: 'Cuidados', price: 40.00, stock: 5, type: 'product' },
  { id: 'P3', name: 'Shampoo Anticaspa', category: 'Lavatório', price: 35.00, stock: 0, type: 'product' },
];

const initialCategories = ['Cabelo', 'Barba', 'Combo', 'Finalizadores', 'Cuidados', 'Lavatório'];

import { useCatalogStore, CatalogItem } from '../store/catalog';

export default function Services() {
  const { getConfig } = useNicheStore();
  const config = getConfig();
  const isDemo = useAuthStore(state => state.user?.isDemo === true);
  const [searchParams] = useSearchParams();
  const queryParam = searchParams.get('q') || '';
  const actionParam = searchParams.get('action');

  const [activeTab, setActiveTab] = useState<'services' | 'products'>('services');

  const { items, isLoaded, addItem, updateItem, adjustStock, deleteItem, seedCatalog } = useCatalogStore();
  
  // Drived sets
  const services = items.filter(i => i.type === 'service');
  const products = items.filter(i => i.type === 'product');

  const [categories, setCategories] = useState<string[]>(initialCategories);

  const [isModalOpen, setIsModalOpen] = useState(actionParam === 'new');
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [currentItem, setCurrentItem] = useState<Partial<CatalogItem>>({});
  
  const [isCategoriesModalOpen, setIsCategoriesModalOpen] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState(queryParam);
  const [sortOrder, setSortOrder] = useState<'none' | 'asc' | 'desc'>('none');
  const [inventoryFilter,setInventoryFilter]=useState('all');
  const [busy,setBusy]=useState(false);
  const [adjustment,setAdjustment]=useState<{item:CatalogItem;direction:'in'|'out';quantity:string;reason:string}|null>(null);
  const stockAlerts=products.filter(i=>['out','low'].includes(stockState(i))).length;
  const expiryAlerts=products.filter(i=>['expired','soon'].includes(expiryState(i.expiryDate,localDay()))).length;
  const [labelCopies,setLabelCopies]=useState(1);
  const handlePrint=(rows:CatalogItem[])=>{
    try{printLabels(rows,labelCopies);}catch(e){toast.error(e instanceof Error?e.message:'Falha na impressão.');}
  };
  const saveAdjustment=async()=>{
    if(!adjustment||busy)return;
    const quantity=Number(adjustment.quantity);
    if(!Number.isSafeInteger(quantity)||quantity<=0){toast.error('Informe quantidade inteira maior que zero.');return;}
    setBusy(true);
    try{await adjustStock(adjustment.item.id,adjustment.direction==='in'?quantity:-quantity,adjustment.reason);setAdjustment(null);toast.success('Movimentação registrada.');}
    catch(e){toast.error(e instanceof Error?e.message:'Não foi possível registrar a movimentação.');}
    finally{setBusy(false);}
  };

  useEffect(() => {
    if (queryParam) {
      setSearchTerm(queryParam);
    }
    if (actionParam === 'new') {
      setModalMode('add');
      setCurrentItem({ name: '', category: categories[0] || 'Geral', price: 0, type: activeTab === 'services' ? 'service' : 'product', duration: '30 min', stock: 0 });
      setIsModalOpen(true);
    }
  }, [queryParam, actionParam, categories, activeTab]);

  const handleOpenModal = (mode: 'add' | 'edit', item: Partial<CatalogItem> = {}) => {
    setModalMode(mode);
    setCurrentItem(mode === 'add' ? { name: '', category: categories[0] || 'Geral', price: 0, type: activeTab === 'services' ? 'service' : 'product', duration: '30 min', stock: 0 } : item);
    setIsModalOpen(true);
  };

  const handleSaveItem = async () => {
    if (busy) return;
    const name=currentItem.name?.trim()??'', price=currentItem.price;
    if(!name||name.length>100||!Number.isFinite(price)||price!<0||!currentItem.category){toast.error('Informe nome, categoria e preço válidos.');return;}
    const type=activeTab==='services'?'service':'product';
    const id=modalMode==='add'?crypto.randomUUID():currentItem.id!;
    try {
      const cost=currentItem.unitCostCents??null;
      if(cost!==null&&(!Number.isSafeInteger(cost)||cost<0))throw new Error('Custo inválido.');
      let next:CatalogItem={id,name,price:price!,category:currentItem.category,type,photoData:safeCatalogPhoto(currentItem.photoData)??'',unitCostCents:cost};
      if(type==='product'){
        if(modalMode==='add'&&(!Number.isSafeInteger(currentItem.stock??0)||(currentItem.stock??0)<0))throw new Error('Estoque inicial inválido.');
        next={...next,...productMeta({...currentItem,...next},products),...(modalMode==='add'?{stock:currentItem.stock??0}:{})};
      }else next.duration=currentItem.duration??'30 min';
      setBusy(true);
      if(modalMode==='add')await addItem(next);else await updateItem(id,next);
      setIsModalOpen(false);toast.success('Item salvo.');
    }catch(e){toast.error(e instanceof Error?e.message:'Não foi possível salvar.');}
    finally{setBusy(false);}
  };
  const handleDeleteItem = async (id: string, type: 'service' | 'product') => {
    if (confirm('Tem certeza que deseja excluir?')) {
      try{await deleteItem(id);toast.success('Item excluído.');}catch(e){toast.error(e instanceof Error?e.message:'Não foi possível excluir.');}
    }
  };

  const handleAddCategory = () => {
    if (newCategory && !categories.includes(newCategory)) {
      setCategories([...categories, newCategory]);
      setNewCategory('');
    }
  };

  const handleDeleteCategory = (cat: string) => {
    if (confirm(`Excluir a categoria "${cat}"?`)) {
      setCategories(categories.filter(c => c !== cat));
    }
  };

  const data = activeTab === 'services' ? services : products;
  let filteredData = data.filter(item=>matchesCatalog(item,searchTerm)).filter(item=>activeTab==='services'||inventoryFilter==='all'||
    (inventoryFilter==='low'&&['out','low'].includes(stockState(item)))||
    (inventoryFilter==='expiry'&&['soon','expired'].includes(expiryState(item.expiryDate,localDay()))));
  if (sortOrder === 'asc') {
    filteredData.sort((a, b) => a.price - b.price);
  } else if (sortOrder === 'desc') {
    filteredData.sort((a, b) => b.price - a.price);
  }

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto h-full relative">
      
      {adjustment&&<div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Movimentar estoque">
         <form onSubmit={e=>{e.preventDefault();void saveAdjustment();}} className="bg-[#0C1627] rounded-2xl border border-[#1A2C47] p-5 max-w-sm w-full space-y-4">
           <h2 className="font-bold text-white text-xl">Movimentar estoque</h2><p className="text-slate-400">{adjustment.item.name}</p>
           <label className="block text-sm text-slate-300">Tipo<select value={adjustment.direction} onChange={e=>setAdjustment({...adjustment,direction:e.target.value as 'in'|'out'})} className="block w-full p-2 mt-1 rounded bg-[#09111D] border border-[#1A2C47]"><option value="in">Entrada</option><option value="out">Saída / ajuste</option></select></label>
           <label className="block text-sm text-slate-300">Quantidade<input type="number" required min={1} step={1} value={adjustment.quantity} onChange={e=>setAdjustment({...adjustment,quantity:e.target.value})} className="block w-full p-2 mt-1 rounded bg-[#09111D] border border-[#1A2C47]"/></label>
           <label className="block text-sm text-slate-300">Motivo<input required maxLength={120} value={adjustment.reason} onChange={e=>setAdjustment({...adjustment,reason:e.target.value})} className="block w-full p-2 mt-1 rounded bg-[#09111D] border border-[#1A2C47]"/></label>
           <div className="flex gap-2"><button type="button" disabled={busy} onClick={()=>setAdjustment(null)} className="flex-1 p-3 rounded-lg bg-slate-800">Cancelar</button><button disabled={busy} className="flex-1 p-3 bg-blue-600 text-white rounded-lg">Salvar</button></div>
           <p className="text-xs text-slate-500">Ajuste usa o estoque atualizado no banco. Registra a última movimentação manual; não é histórico completo de lotes.</p>
         </form>
      </div>}
      {/* Item Modal (Service/Product) */}
      <AnimatePresence>
        {isModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0C1627] border border-[#1A2C47] rounded-2xl w-full max-w-lg max-h-[90dvh] shadow-2xl overflow-y-auto flex flex-col"
            >
              <div className="p-6 border-b border-[#1A2C47] flex items-center justify-between bg-[#09111D]">
                <h3 className="text-xl font-semibold text-white">
                  {modalMode === 'add' ? `Novo ${activeTab === 'services' ? 'Serviço' : 'Produto'}` : `Editar ${activeTab === 'services' ? 'Serviço' : 'Produto'}`}
                </h3>
                <button 
                  onClick={() => setIsModalOpen(false)}
                  className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-6 space-y-4">
                 <div>
                    <label className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 block">Nome</label>
                    <input 
                      type="text" 
                      value={currentItem.name || ''}
                      onChange={(e) => setCurrentItem({ ...currentItem, name: e.target.value })}
                      placeholder="Nome do item"
                      className="w-full bg-[#09111D] border border-[#1A2C47] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                    />
                 </div>
                 
                 <div className="grid grid-cols-2 gap-4">
                    <div>
                       <label className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 block">Categoria</label>
                       <select 
                         value={currentItem.category || ''}
                         onChange={(e) => setCurrentItem({ ...currentItem, category: e.target.value })}
                         className="w-full bg-[#09111D] border border-[#1A2C47] rounded-xl px-4 py-3 text-sm text-slate-300 outline-none focus:border-blue-500 transition-colors"
                       >
                          {categories.map((cat, i) => <option key={`cat-${i}`} value={cat}>{cat}</option>)}
                       </select>
                    </div>
                    <div>
                       <label className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 block">Preço (R$)</label>
                       <input 
                         type="number" 
                         value={currentItem.price ?? 0}
                         onChange={(e) => setCurrentItem({ ...currentItem, price: parseFloat(e.target.value) || 0 })}
                         step="0.01"
                         className="w-full bg-[#09111D] border border-[#1A2C47] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                       />
                    </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                    {activeTab === 'services' ? (
                       <div>
                          <label className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 block">Duração Estimada</label>
                          <input 
                            type="text" 
                            value={currentItem.duration || ''}
                            onChange={(e) => setCurrentItem({ ...currentItem, duration: e.target.value })}
                            placeholder="30 min"
                            className="w-full bg-[#09111D] border border-[#1A2C47] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                          />
                       </div>
                    ) : (
                       <div>
                          <label className="text-xs font-semibold uppercase tracking-widest text-slate-500 mb-2 block">Estoque Atual</label>
                          <input 
                            type="number" 
                            value={currentItem.stock ?? 0}
                            disabled={modalMode==='edit'} min="0" step="1"
                            onChange={(e) => setCurrentItem({ ...currentItem, stock: parseInt(e.target.value) || 0 })}
                            className="w-full bg-[#09111D] border border-[#1A2C47] rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                          />
                       </div>
                    )}
                 </div>
                 <label className="block text-xs text-slate-400">Custo direto unitário (R$) — opcional<input type="number" min={0} step=".01" value={currentItem.unitCostCents==null?'':currentItem.unitCostCents/100} onChange={e=>setCurrentItem(v=>({...v,unitCostCents:e.target.value===''?null:Math.round(Number(e.target.value)*100)}))} className="block p-2 mt-1 rounded border border-[#1A2C47] bg-[#09111D] text-white w-full"/></label>
                 <div className="flex gap-3 items-center">
                   {safeCatalogPhoto(currentItem.photoData)?<img src={safeCatalogPhoto(currentItem.photoData)} alt="Foto escolhida" className="w-20 h-20 object-cover rounded-lg"/>:<span className="w-20 h-20 grid place-items-center bg-[#09111D] rounded-lg text-xs text-slate-500">Sem foto</span>}
                   <div className="flex-1 min-w-0"><label className="block text-xs text-slate-400">Foto real do item (opcional)<input type="file" disabled={busy} accept="image/jpeg,image/png,image/webp" className="block w-full text-xs mt-2" onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);try{const photoData=await catalogPhoto(file);setCurrentItem(v=>({...v,photoData}));}catch(err){toast.error(err instanceof Error?err.message:'Falha ao processar foto.');}finally{setBusy(false);}}}/></label>
                   {currentItem.photoData&&<button type="button" onClick={()=>setCurrentItem(v=>({...v,photoData:''}))} className="mt-2 text-xs text-rose-400">Remover foto</button>}<p className="text-xs text-slate-500 mt-2">JPG/PNG/WebP até 5 MB, reduzida e guardada no catálogo privado.</p></div>
                 </div>
                 {activeTab==='products'&&<div className="grid gap-3 sm:grid-cols-2">
                   <label className="text-xs text-slate-400">SKU interno<input maxLength={40} value={currentItem.sku??''} onChange={e=>setCurrentItem({...currentItem,sku:e.target.value})} className="mt-1 w-full rounded-lg bg-[#09111D] border border-[#1A2C47] p-2 text-white" placeholder="PROD-001"/></label>
                   <label className="text-xs text-slate-400">Código de barras (EAN-8/13)<input inputMode="numeric" maxLength={13} value={currentItem.barcode??''} onChange={e=>setCurrentItem({...currentItem,barcode:e.target.value})} className="mt-1 w-full rounded-lg bg-[#09111D] border border-[#1A2C47] p-2 text-white" placeholder="Código do fabricante"/></label>
                   <label className="text-xs text-slate-400">Estoque mínimo<input type="number" min={0} step={1} value={currentItem.minStock??0} onChange={e=>setCurrentItem({...currentItem,minStock:Number(e.target.value)})} className="mt-1 w-full rounded-lg bg-[#09111D] border border-[#1A2C47] p-2 text-white"/></label>
                   <label className="text-xs text-slate-400">Validade de referência<input type="date" value={currentItem.expiryDate??''} onChange={e=>setCurrentItem({...currentItem,expiryDate:e.target.value})} className="mt-1 w-full rounded-lg bg-[#09111D] border border-[#1A2C47] p-2 text-white"/></label>
                   <p className="sm:col-span-2 text-xs text-slate-500">Validade única de referência; não controla lotes. Para alterar unidades existentes, use Movimentar estoque.</p>
                 </div>}
              </div>

              <div className="p-6 border-t border-[#1A2C47] flex gap-3 bg-[#09111D]">
                 <button 
                   onClick={() => setIsModalOpen(false)}
                   className="flex-1 py-3 bg-transparent border border-[#1A2C47] text-slate-300 hover:bg-white/5 font-semibold rounded-xl transition-all"
                 >
                   Cancelar
                 </button>
                 <button 
                   onClick={handleSaveItem} disabled={busy}
                   className="flex-1 py-3 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)]"
                 >
                   Salvar Item
                 </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Categories Modal */}
      <AnimatePresence>
        {isCategoriesModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-[#0C1627] border border-[#1A2C47] rounded-2xl w-full max-w-sm shadow-2xl overflow-hidden flex flex-col"
            >
              <div className="p-4 border-b border-[#1A2C47] flex items-center justify-between bg-[#09111D]">
                <h3 className="text-lg font-semibold text-white">Gerenciar Categorias</h3>
                <button 
                  onClick={() => setIsCategoriesModalOpen(false)}
                  className="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="p-4 space-y-4">
                 <div className="flex gap-2">
                    <input 
                      type="text" 
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="Nova categoria"
                      className="flex-1 bg-[#09111D] border border-[#1A2C47] rounded-xl px-4 py-2 text-sm text-white outline-none focus:border-blue-500 transition-colors"
                    />
                    <button 
                      onClick={handleAddCategory}
                      className="bg-blue-600 hover:bg-blue-500 text-white px-4 rounded-xl transition-colors font-semibold"
                    >
                      Add
                    </button>
                 </div>
                 <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {categories.map((cat, idx) => (
                      <div key={`cat-list-${idx}`} className="flex items-center justify-between p-3 bg-[#09111D] rounded-xl border border-[#1A2C47]">
                         <span className="text-sm text-slate-300">{cat}</span>
                         <button 
                           onClick={() => handleDeleteCategory(cat)}
                           className="text-red-400 hover:text-red-300 p-1"
                         >
                            <Trash2 className="w-4 h-4" />
                         </button>
                      </div>
                    ))}
                 </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-wrap gap-3 items-center justify-between bg-[#0C1627] p-6 rounded-2xl border border-[#1A2C47]">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-white mb-1">
            Serviços & Produtos
          </h1>
          <p className="text-slate-400 text-sm">Organize seu catálogo, preços e estoque.</p>
        </div>
         <div className="flex gap-3 flex-wrap">
          {isDemo && <button
            onClick={async () => {
              if (confirm(`Deseja preencher seu catálogo com os melhores serviços e produtos sugeridos para ${config.title}? Isso irá atualizar o Caixa (PDV), Autoatendimento e Agendamentos instantaneamente!`)) {
                const toastId = toast.loading('Populando catálogo da loja...');
                try {
                  await seedCatalog(config.type);
                  toast.success('Catálogo carregado e pronto para uso!', { id: toastId });
                } catch (err: any) {
                  console.error(err);
                  const msg = err instanceof Error ? err.message : String(err);
                  toast.error(`Erro ao popular seu catálogo: ${msg}`, { id: toastId });
                }
              }
            }}
            className="bg-[#1D1E3A]/80 hover:bg-[#2A2B5E] text-indigo-300 border border-indigo-500/30 px-4 py-2 rounded-xl flex items-center gap-2 font-semibold transition-all cursor-pointer hover:shadow-[0_0_15px_rgba(99,102,241,0.2)]"
          >
            <Sparkles className="w-5 h-5 text-yellow-400 animate-pulse" />
            Povoar de Modelo
          </button>}
          
          <button 
            onClick={() => setIsCategoriesModalOpen(true)}
            className="bg-[#1A2C47] hover:bg-[#253B5C] text-white px-4 py-2 rounded-xl flex items-center gap-2 font-semibold transition-all cursor-pointer"
          >
            <Package className="w-5 h-5" />
            Categorias
          </button>
          <button 
            onClick={() => handleOpenModal('add')}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-semibold transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)] cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            Novo {activeTab === 'services' ? 'Serviço' : 'Produto'}
          </button>
        </div>
      </div>

      <div className="flex gap-4 border-b border-[#1A2C47]">
        <button 
          onClick={() => setActiveTab('services')}
          className={`pb-3 px-2 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'services' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}
        >
          <Tag className="w-4 h-4" /> Serviços
        </button>
        <button 
          onClick={() => setActiveTab('products')}
          className={`pb-3 px-2 text-sm font-medium transition-colors border-b-2 flex items-center gap-2 ${activeTab === 'products' ? 'border-blue-500 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}
        >
          <Package className="w-4 h-4" /> Produtos
        </button>
      </div>

      {activeTab==='products'&&<div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="glass-card p-4"><p className="text-slate-400 text-xs">Produtos cadastrados</p><strong className="text-white text-xl">{isLoaded?products.length:'—'}</strong></div>
        <div className="glass-card p-4"><p className="text-slate-400 text-xs">Sem estoque / mínimo</p><strong className="text-amber-400 text-xl">{isLoaded?stockAlerts:'—'}</strong></div>
        <div className="glass-card p-4"><p className="text-slate-400 text-xs">Validade vencida / 30 dias</p><strong className="text-rose-400 text-xl">{isLoaded?expiryAlerts:'—'}</strong></div>
      </div>}
      <div className="glass-card flex flex-col flex-1 border-[#1A2C47]">
         <div className="p-4 border-b border-[#1A2C47] flex flex-wrap gap-3 bg-[#09111D]">
            <div className="relative flex-1">
               <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
               <input 
                 type="text" 
                 value={searchTerm}
                 onChange={(e) => setSearchTerm(e.target.value)}
                 placeholder={activeTab==='services'?'Buscar serviços…':'Buscar por nome, SKU ou EAN…'}
                 className="w-full bg-[#0C1627] border border-[#1A2C47] rounded-xl pl-10 pr-4 py-2 focus:outline-none focus:border-blue-500 text-white placeholder-slate-500 transition-colors"
               />
            </div>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as any)}
              className="px-4 bg-[#0C1627] border border-[#1A2C47] text-slate-300 rounded-xl focus:outline-none focus:border-blue-500 hover:bg-[#1A2C47]"
            >
              <option value="none">Ordenar</option>
              <option value="asc">Price Low to High</option>
              <option value="desc">Price High to Low</option>
            </select>
            {activeTab==='products'&&<>
              <select aria-label="Filtrar estoque" value={inventoryFilter} onChange={e=>setInventoryFilter(e.target.value)} className="p-2 bg-[#0C1627] border border-[#1A2C47] rounded-lg text-white"><option value="all">Todos</option><option value="low">Estoque baixo</option><option value="expiry">Validade próxima/vencida</option></select>
              <label className="text-xs text-slate-400 flex items-center gap-2">Cópias<input aria-label="Cópias por etiqueta" type="number" min={1} max={100} value={labelCopies} onChange={e=>setLabelCopies(Number(e.target.value))} className="w-16 p-2 rounded bg-[#0C1627] border border-[#1A2C47] text-white"/></label>
              <button onClick={()=>handlePrint(filteredData)} disabled={!filteredData.length} className="p-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 disabled:opacity-40"><Printer size={16}/> Etiquetas filtradas</button>
            </>}
         </div>

         <div className="flex-1 overflow-auto p-4">
            <div className="space-y-4">
               {filteredData.length === 0 ? (
                  <div className="text-center py-16 px-4 max-w-sm mx-auto">
                     <Sparkles className="w-12 h-12 text-indigo-400 mx-auto mb-4 animate-pulse" />
                     <h3 className="text-lg font-bold text-white mb-2">Sem {activeTab === 'services' ? 'Serviços' : 'Produtos'}</h3>
                     <p className="text-xs text-slate-400 mb-6 leading-relaxed">
                        {isDemo ? `Sua lista está vazia. Explore modelos de ${config.title} na demonstração.` : 'Sua lista está vazia. Cadastre seus próprios serviços e produtos para começar.'}
                     </p>
                     {isDemo && <button
                       onClick={async () => {
                         const toastId = toast.loading('Povoando catálogo da loja...');
                         try {
                           await seedCatalog(config.type);
                           toast.success('Catálogo preenchido com sucesso!', { id: toastId });
                         } catch (err) {
                           console.error(err);
                           toast.error('Erro ao preencher catálogo.', { id: toastId });
                         }
                       }}
                       className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl px-5 py-3 cursor-pointer transition-all shadow-[0_0_20px_rgba(99,102,241,0.3)] inline-flex items-center gap-2"
                     >
                        <Sparkles className="w-4 h-4 text-yellow-300" />
                        Povoar Catálogo Padrão
                     </button>}
                     {!isDemo && <button onClick={() => handleOpenModal('add')} className="bg-blue-600 text-white font-bold rounded-xl px-5 py-3">Cadastrar {activeTab === 'services' ? 'Serviço' : 'Produto'}</button>}
                  </div>
               ) : (
                  filteredData.map((item) => (
                    <div key={`item-${item.id}`} className="flex flex-wrap gap-3 items-center justify-between p-4 bg-[#0C1627] hover:bg-[#1A2C47]/50 rounded-xl border border-[#1A2C47] transition-colors group">
                       <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-sm ${item.type === 'service' ? 'bg-cyan-500/10 text-cyan-400' : 'bg-emerald-500/10 text-emerald-400'}`}>
                             {safeCatalogPhoto(item.photoData)?<img src={safeCatalogPhoto(item.photoData)} alt={item.name} className="rounded-lg w-full h-full object-cover"/>:item.name.charAt(0)}
                          </div>
                          <div>
                             <h4 className="text-white font-medium">{item.name}</h4>
                             <span className="text-xs text-slate-400 uppercase tracking-wider">{item.category}</span>
                             {item.type==='product'&&<div className="flex flex-wrap gap-2 text-xs text-slate-400">{item.sku&&<span>SKU {item.sku}</span>}{item.barcode&&<span>EAN {item.barcode}</span>}{item.expiryDate&&<span className={expiryState(item.expiryDate,localDay())==='expired'?'text-red-400':'text-amber-300'}>Validade: {item.expiryDate}</span>}</div>}
                             {item.type==='product'&&item.lastStockAdjustment&&<p className="text-xs text-slate-500">Último ajuste manual: {item.lastStockAdjustment.delta>0?'+':''}{item.lastStockAdjustment.delta} · {item.lastStockAdjustment.reason}</p>}
                          </div>
                       </div>

                       <div className="flex flex-wrap items-center gap-4">
                          {item.type === 'service' ? (
                             <div className="text-right">
                                <p className="text-sm font-semibold text-slate-300">{item.duration}</p>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">Duração</p>
                             </div>
                          ) : (
                             <div className="text-right">
                                <p className={`text-sm font-semibold ${(item.stock || 0) > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                                  {stockState(item)==='unknown'?'Não informado':stockState(item)==='out'?'Sem estoque':item.stock+' un'}
                                </p>
                                <p className="text-xs text-slate-500 uppercase tracking-wider">{stockState(item)==="low"?"Abaixo do mínimo":"Estoque"}</p>
                             </div>
                          )}
                          
                          <div className="text-right w-24">
                             <p className="text-lg font-bold text-blue-400 font-sans">{brl(item.price)}</p>
                          </div>

                          <div className="flex gap-2">
                             {item.type==='product'&&<>
                              <button title="Movimentar estoque" aria-label={'Movimentar estoque de '+item.name} onClick={()=>setAdjustment({item,direction:'in',quantity:'1',reason:''})} className="p-2 rounded-lg bg-[#09111D] border border-[#1A2C47] text-emerald-400"><ArrowUpDown size={16}/></button>
                              <button title="Imprimir etiqueta" aria-label={'Imprimir etiqueta de '+item.name} onClick={()=>handlePrint([item])} className="p-2 rounded-lg bg-[#09111D] border border-[#1A2C47] text-cyan-400"><Printer size={16}/></button>
                             </>}
                             <button 
                               onClick={() => handleOpenModal('edit', item)}
                               className="p-2 bg-[#09111D] text-slate-400 hover:text-white border border-[#1A2C47] rounded-lg transition-colors cursor-pointer"
                             >
                                <Edit className="w-4 h-4" />
                             </button>
                             <button 
                               onClick={() => handleDeleteItem(item.id, item.type)}
                               className="p-2 bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 rounded-lg transition-colors cursor-pointer"
                             >
                                <Trash2 className="w-4 h-4" />
                             </button>
                          </div>
                       </div>
                    </div>
                  ))
               )}
            </div>
         </div>
      </div>
    </div>
  );
}
