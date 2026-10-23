import { Favorite } from '../../types';
import { dbStorage } from '../storage';

export const favoriteRepository = {
  getAll(): Favorite[] {
    return dbStorage.getFavorites();
  },

  getByUserId(userId: string): Favorite[] {
    return this.getAll().filter((f) => f.userId === userId);
  },

  isFavorite(userId: string, appId: string): boolean {
    return this.getAll().some((f) => f.userId === userId && f.appId === appId);
  },

  add(userId: string, appId: string): Favorite {
    const all = this.getAll();
    const existing = all.find((f) => f.userId === userId && f.appId === appId);
    if (existing) return existing;

    const newFav: Favorite = {
      id: `fav-${userId}-${appId}`,
      userId,
      appId,
      createdAt: new Date().toISOString(),
    };
    dbStorage.saveFavorites([newFav, ...all]);
    return newFav;
  },

  saveAll(favorites: Favorite[]): void {
    dbStorage.saveFavorites(favorites);
  },

  toggle(userId: string, appId: string): boolean {
    const all = this.getAll();
    const existingIndex = all.findIndex((f) => f.userId === userId && f.appId === appId);

    if (existingIndex !== -1) {
      all.splice(existingIndex, 1);
      dbStorage.saveFavorites(all);
      return false; // removed
    } else {
      const newFav: Favorite = {
        id: `fav-${Date.now()}`,
        userId,
        appId,
        createdAt: new Date().toISOString(),
      };
      dbStorage.saveFavorites([newFav, ...all]);
      return true; // added
    }
  },
};
