import { Developer } from '../../types';
import { dbStorage } from '../storage';

export const developerRepository = {
  getAll(): Developer[] {
    return dbStorage.getDevelopers();
  },

  getById(id: string): Developer | undefined {
    return this.getAll().find((d) => d.id === id);
  },

  getByUserId(userId: string): Developer | undefined {
    return this.getAll().find((d) => d.userId === userId);
  },

  create(dev: Omit<Developer, 'id' | 'joinedDate' | 'appsCount' | 'totalEarnings'>): Developer {
    const newDev: Developer = {
      ...dev,
      id: `dev-${Date.now()}`,
      joinedDate: new Date().toISOString().split('T')[0],
      appsCount: 0,
      totalEarnings: 0,
    };
    const all = this.getAll();
    dbStorage.saveDevelopers([newDev, ...all]);
    return newDev;
  },

  save(dev: Developer): void {
    const all = this.getAll();
    const index = all.findIndex((d) => d.id === dev.id);
    if (index >= 0) {
      all[index] = { ...all[index], ...dev };
      dbStorage.saveDevelopers(all);
    } else {
      dbStorage.saveDevelopers([dev, ...all]);
    }
  },

  update(id: string, partial: Partial<Developer>): Developer | undefined {
    const all = this.getAll();
    const index = all.findIndex((d) => d.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...partial };
    dbStorage.saveDevelopers(all);
    return all[index];
  },
};
