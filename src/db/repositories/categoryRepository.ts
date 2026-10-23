import { Category } from '../../types';
import { dbStorage } from '../storage';

/**
 * Category Repository
 * Gerencia a taxonomia e categorias da App Store Premium.
 * Projetado para suportar edição, criação e reordenação pelo Admin no futuro.
 */
export const categoryRepository = {
  getAll(): Category[] {
    const list = dbStorage.getCategories();
    return list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
  },

  getById(id: string): Category | undefined {
    return this.getAll().find((c) => c.id === id);
  },

  getBySlug(slug: string): Category | undefined {
    return this.getAll().find((c) => c.slug === slug);
  },

  create(categoryData: Omit<Category, 'id' | 'appCount'>): Category {
    const all = this.getAll();
    const newCategory: Category = {
      ...categoryData,
      id: `cat-${categoryData.slug || Date.now()}`,
      appCount: 0,
      isEditable: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    dbStorage.saveCategories([...all, newCategory]);
    return newCategory;
  },

  update(id: string, partial: Partial<Category>): Category | undefined {
    const all = this.getAll();
    const index = all.findIndex((c) => c.id === id);
    if (index === -1) return undefined;

    all[index] = {
      ...all[index],
      ...partial,
      updatedAt: new Date().toISOString(),
    };
    dbStorage.saveCategories(all);
    return all[index];
  },

  delete(id: string): boolean {
    if (id === 'cat-all') return false; // Categoria base do sistema não pode ser removida
    const all = this.getAll();
    const filtered = all.filter((c) => c.id !== id);
    if (filtered.length === all.length) return false;
    dbStorage.saveCategories(filtered);
    return true;
  },

  recalculateCounts(): void {
    const apps = dbStorage.getApps();
    const categories = this.getAll();

    const updated = categories.map((cat) => {
      if (cat.id === 'cat-all') {
        return { ...cat, appCount: apps.length };
      }
      const count = apps.filter((a) => a.categoryId === cat.id).length;
      return { ...cat, appCount: count };
    });

    dbStorage.saveCategories(updated);
  },
};

