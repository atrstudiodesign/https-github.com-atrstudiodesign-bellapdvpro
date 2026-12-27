import { stockDemand, nextStock } from '../lib/commerceCore';
import { useAuthStore } from './auth';
import { currentFirebaseTenantId } from '../lib/firebaseTenant';
import { create } from 'zustand';
import { db } from '../lib/firebase';
import { collection, doc, updateDoc, onSnapshot, query, where, runTransaction } from 'firebase/firestore';
import { getAuth } from 'firebase/auth';

export interface TransactionItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  professionalId?: string;
  unitCostCents?: number;
  category?: string;
  type?: 'service' | 'product';
}

export interface Transaction {
  id: string;
  total: number;
  paymentMethod: 'pix' | 'card' | 'cash' | 'split';
  status: 'completed' | 'pending' | 'cancelled';
  items: TransactionItem[];
  date: string;
  ownerId?: string;
  clientId?: string;
  tipCents?: number;
}

interface TransactionStore {
  transactions: Transaction[];
  isLoaded: boolean;
  setTransactions: (transactions: Transaction[]) => void;
  addTransaction: (transaction: Transaction) => Promise<void>;
  updateTransaction: (id: string, updates: Partial<Transaction>) => Promise<void>;
}

export const useTransactionStore = create<TransactionStore>((set) => ({
  transactions: [],
  isLoaded: false,
  setTransactions: (transactions) => set({ transactions, isLoaded: true }),
  addTransaction: async (transaction) => {
    const auth = getAuth();
    if (useAuthStore.getState().user?.isDemo === true) {
      set((state) => ({ transactions: [transaction, ...state.transactions], isLoaded: true }));
      return;
    }
    const tenantId = currentFirebaseTenantId();
    if (!tenantId || !auth.currentUser || auth.currentUser.isAnonymous) throw new Error('Sessão da empresa não confirmada.');
    // Confirmed cash only until a provider has been independently homologated.
    if(transaction.paymentMethod!=='cash'||transaction.status!=='completed'||!Number.isFinite(transaction.total)||transaction.total<=0||!Number.isSafeInteger(transaction.tipCents??0)||(transaction.tipCents??0)<0)throw new Error('Somente venda em dinheiro confirmada é permitida.');
    const demand=stockDemand(transaction.items);
    const transactionRef = doc(db, 'transactions', transaction.id);

    await runTransaction(db, async (firestoreTx) => {
      // Rules allow create of a sale but reject overwriting completed sales.
      // Reading a non-existing transaction is denied by the tenant-scoped rules.

      const stockUpdates: Array<{ ref: ReturnType<typeof doc>; nextStock: number }> = [];
      if(currentFirebaseTenantId()!==tenantId)throw new Error('Empresa alterada durante a operação.');
      const itemSnapshots=new Map<string,Record<string,any>>();
      for (const item of transaction.items) {
        if(!item.id||!Number.isSafeInteger(item.quantity)||item.quantity<=0||!Number.isFinite(item.price)||item.price<0)throw new Error('Item inválido.');
        if(!itemSnapshots.has(item.id)){
          const ref=doc(db,'catalog',item.id),snap=await firestoreTx.get(ref);
          if(!snap.exists()||snap.data().ownerId!==tenantId)throw new Error('Item indisponível nesta empresa.');
          itemSnapshots.set(item.id,snap.data());
        }
        const data=itemSnapshots.get(item.id)!;
        if(item.type!==data.type||Math.round(item.price*100)!==Math.round(Number(data.price)*100))throw new Error('Catálogo alterado. Revise preço e tipo do item antes de concluir.');
      }
      for (const [productId,quantity] of demand) {
        const data=itemSnapshots.get(productId);
        if(!data||data.type!=='product')throw new Error('Produto indisponível nesta empresa.');
        stockUpdates.push({ref:doc(db,'catalog',productId),nextStock:nextStock(data.stock,-quantity)});
      }
      if(currentFirebaseTenantId()!==tenantId)throw new Error('Empresa alterada durante a operação.');
      const items=transaction.items.map(item=>{
        const data=itemSnapshots.get(item.id)!;
        const {unitCostCents:_ignored,...base}=item;
        return {...base,name:data.name,...(Number.isSafeInteger(data.unitCostCents)&&data.unitCostCents>=0?{unitCostCents:data.unitCostCents}:{})};
      });

      for (const update of stockUpdates) {
        firestoreTx.update(update.ref, { stock: update.nextStock });
      }

      firestoreTx.set(transactionRef, { ...transaction, items, ownerId: tenantId });
    });
  },
  updateTransaction: async (id, updates) => {
    const auth = getAuth();
    if (!auth.currentUser || auth.currentUser.isAnonymous) {
      set((state) => ({
        transactions: state.transactions.map((t) => (t.id === id ? { ...t, ...updates } : t)),
      }));
    } else {
      await updateDoc(doc(db, 'transactions', id), updates);
    }
  }
}));

export const subscribeToTransactions = () => {
  const auth = getAuth();
  const tenantId=currentFirebaseTenantId();
  if (!tenantId || !auth.currentUser) return () => {};
  
  // Notice we must index if we use orderBy, so we'll just sort client-side or use basic where.
  const q = query(collection(db, 'transactions'), where('ownerId', '==', tenantId));
  return onSnapshot(q, (snapshot) => {
    if(currentFirebaseTenantId()!==tenantId)return;
    const transactions = snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id } as Transaction));
    // Sort descending by date locally to avoid composite index requirements
    transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    useTransactionStore.getState().setTransactions(transactions);
  }, (error) => {
    if(currentFirebaseTenantId()===tenantId) useTransactionStore.setState({transactions:[],isLoaded:false});
    console.error('Error fetching transactions:', error);
  });
};
