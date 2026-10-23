import { AppItem, AppType, PricingType } from '../../types';
import { dbStorage } from '../storage';

export interface AppFilterOptions {
  categoryId?: string;
  type?: AppType;
  pricingType?: PricingType;
  developerId?: string;
  searchQuery?: string;
  featuredOnly?: boolean;
}

export const appRepository = {
  getAll(): AppItem[] {
    return dbStorage.getApps();
  },

  getById(id: string): AppItem | undefined {
    return this.getAll().find((a) => a.id === id);
  },

  getBySlug(slug: string): AppItem | undefined {
    return this.getAll().find((a) => a.slug === slug);
  },

  getFeatured(): AppItem[] {
    return this.getAll().filter((a) => a.featured && a.status === 'published');
  },

  filter(options: AppFilterOptions): AppItem[] {
    let apps = this.getAll().filter((a) => a.status === 'published');

    if (options.categoryId && options.categoryId !== 'cat-all') {
      apps = apps.filter((a) => a.categoryId === options.categoryId);
    }

    if (options.type) {
      apps = apps.filter((a) => a.type === options.type);
    }

    if (options.pricingType) {
      apps = apps.filter((a) => a.pricingType === options.pricingType);
    }

    if (options.developerId) {
      apps = apps.filter((a) => a.developerId === options.developerId);
    }

    if (options.featuredOnly) {
      apps = apps.filter((a) => !!a.featured);
    }

    if (options.searchQuery && options.searchQuery.trim() !== '') {
      const q = options.searchQuery.toLowerCase().trim();
      apps = apps.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.tagline.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.developerName.toLowerCase().includes(q) ||
          a.categoryName.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }

    return apps;
  },

  create(app: Omit<AppItem, 'id' | 'releaseDate' | 'updatedDate' | 'rating' | 'reviewsCount' | 'downloadsCount'>): AppItem {
    const today = new Date().toISOString().split('T')[0];
    const newApp: AppItem = {
      ...app,
      id: `app-${Date.now()}`,
      releaseDate: today,
      updatedDate: today,
      rating: 5.0,
      reviewsCount: 0,
      downloadsCount: 0,
    };
    const all = this.getAll();
    dbStorage.saveApps([newApp, ...all]);
    return newApp;
  },

  update(id: string, partial: Partial<AppItem>): AppItem | undefined {
    const all = this.getAll();
    const index = all.findIndex((a) => a.id === id);
    if (index === -1) return undefined;
    all[index] = {
      ...all[index],
      ...partial,
      updatedDate: new Date().toISOString().split('T')[0],
    };
    dbStorage.saveApps(all);
    return all[index];
  },

  incrementDownloads(id: string): void {
    const app = this.getById(id);
    if (!app) return;
    this.update(id, { downloadsCount: (app.downloadsCount || 0) + 1 });
  },
};
