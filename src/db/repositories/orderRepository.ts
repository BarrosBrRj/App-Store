import { Order } from '../../types';
import { dbStorage } from '../storage';

export const orderRepository = {
  getAll(): Order[] {
    return dbStorage.getOrders();
  },

  getById(id: string): Order | undefined {
    return this.getAll().find((o) => o.id === id);
  },

  getByUserId(userId: string): Order[] {
    return this.getAll().filter((o) => o.userId === userId);
  },

  getByDeveloperId(developerId: string): Order[] {
    return this.getAll().filter((o) => o.developerId === developerId);
  },

  hasUserPurchased(userId: string, appId: string): boolean {
    return this.getAll().some(
      (o) => o.userId === userId && o.appId === appId && o.status === 'completed'
    );
  },

  create(order: Omit<Order, 'id' | 'createdAt'>): Order {
    const newOrder: Order = {
      ...order,
      id: `ord-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const all = this.getAll();
    dbStorage.saveOrders([newOrder, ...all]);
    return newOrder;
  },

  updateStatus(id: string, status: Order['status']): Order | undefined {
    const all = this.getAll();
    const index = all.findIndex((o) => o.id === id);
    if (index === -1) return undefined;
    all[index] = {
      ...all[index],
      status,
      completedAt: status === 'completed' ? new Date().toISOString() : all[index].completedAt,
    };
    dbStorage.saveOrders(all);
    return all[index];
  },
};
