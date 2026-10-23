import { Review } from '../../types';
import { dbStorage } from '../storage';
import { appRepository } from './appRepository';

export const reviewRepository = {
  getAll(): Review[] {
    return dbStorage.getReviews();
  },

  getByAppId(appId: string): Review[] {
    return this.getAll().filter((r) => r.appId === appId);
  },

  getByUserId(userId: string): Review[] {
    return this.getAll().filter((r) => r.userId === userId);
  },

  create(review: Omit<Review, 'id' | 'createdAt' | 'helpfulCount'>): Review {
    const newReview: Review = {
      ...review,
      id: `rev-${Date.now()}`,
      createdAt: new Date().toISOString(),
      helpfulCount: 0,
    };
    const all = this.getAll();
    dbStorage.saveReviews([newReview, ...all]);

    // Recalculate app average rating and review count
    const appReviews = this.getByAppId(review.appId);
    const sum = appReviews.reduce((acc, curr) => acc + curr.rating, 0);
    const avg = parseFloat((sum / appReviews.length).toFixed(2));
    appRepository.update(review.appId, {
      rating: avg,
      reviewsCount: appReviews.length,
    });

    return newReview;
  },

  markHelpful(id: string): void {
    const all = this.getAll();
    const index = all.findIndex((r) => r.id === id);
    if (index !== -1) {
      all[index].helpfulCount = (all[index].helpfulCount || 0) + 1;
      dbStorage.saveReviews(all);
    }
  },
};
