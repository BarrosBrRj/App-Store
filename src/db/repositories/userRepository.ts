import { User } from '../../types';
import { dbStorage } from '../storage';

export const userRepository = {
  getAll(): User[] {
    return dbStorage.getUsers();
  },

  getById(id: string): User | undefined {
    return this.getAll().find((u) => u.id === id);
  },

  getByEmail(email: string): User | undefined {
    return this.getAll().find((u) => u.email.toLowerCase() === email.toLowerCase());
  },

  getCurrentUser(): User | null {
    const currentId = dbStorage.getCurrentUserId();
    if (!currentId) return null;
    const user = this.getById(currentId);
    return user || null;
  },

  setCurrentUser(id: string): void {
    dbStorage.setCurrentUserId(id);
  },

  clearCurrentUser(): void {
    dbStorage.clearCurrentUserId();
  },

  save(user: User): void {
    const all = this.getAll();
    const index = all.findIndex((u) => u.id === user.id);
    if (index >= 0) {
      all[index] = { ...all[index], ...user };
      dbStorage.saveUsers(all);
    } else {
      dbStorage.saveUsers([user, ...all]);
    }
  },

  create(user: Omit<User, 'id' | 'createdAt'>): User {
    const newUser: User = {
      ...user,
      id: `user-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    const all = this.getAll();
    dbStorage.saveUsers([newUser, ...all]);
    return newUser;
  },

  update(id: string, partial: Partial<User>): User | undefined {
    const all = this.getAll();
    const index = all.findIndex((u) => u.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...partial };
    dbStorage.saveUsers(all);
    return all[index];
  },
};
