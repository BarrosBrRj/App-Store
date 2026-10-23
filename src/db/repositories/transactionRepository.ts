import { Transaction } from '../../types';
import { dbStorage } from '../storage';

export const transactionRepository = {
  getAll(): Transaction[] {
    return dbStorage.getTransactions();
  },

  getByWalletId(walletId: string): Transaction[] {
    return this.getAll().filter((t) => t.walletId === walletId);
  },

  create(tx: Omit<Transaction, 'id' | 'createdAt'>): Transaction {
    const newTx: Transaction = {
      ...tx,
      id: `tx-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const all = this.getAll();
    dbStorage.saveTransactions([newTx, ...all]);
    return newTx;
  },
};
