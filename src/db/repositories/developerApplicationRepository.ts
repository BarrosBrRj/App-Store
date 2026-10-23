import { DeveloperApplication, UserNotification } from '../../types';
import { dbStorage } from '../storage';

export const developerApplicationRepository = {
  getAll(): DeveloperApplication[] {
    return dbStorage.getDeveloperApplications();
  },

  getById(id: string): DeveloperApplication | undefined {
    return this.getAll().find((a) => a.id === id);
  },

  getByUserId(userId: string): DeveloperApplication | undefined {
    return this.getAll().find((a) => a.userId === userId);
  },

  create(data: Omit<DeveloperApplication, 'id' | 'status' | 'requestedAt'>): DeveloperApplication {
    const newApp: DeveloperApplication = {
      ...data,
      id: `dev-app-${Date.now()}`,
      status: 'pending',
      requestedAt: new Date().toISOString(),
    };
    const all = this.getAll();
    dbStorage.saveDeveloperApplications([newApp, ...all]);
    return newApp;
  },

  update(id: string, partial: Partial<DeveloperApplication>): DeveloperApplication | undefined {
    const all = this.getAll();
    const index = all.findIndex((a) => a.id === id);
    if (index === -1) return undefined;
    all[index] = { ...all[index], ...partial };
    dbStorage.saveDeveloperApplications(all);
    return all[index];
  },
};

export const userNotificationRepository = {
  getAll(): UserNotification[] {
    return dbStorage.getUserNotifications();
  },

  getByUserId(userId: string): UserNotification[] {
    return this.getAll().filter((n) => n.userId === userId);
  },

  create(data: Omit<UserNotification, 'id' | 'createdAt' | 'read'>): UserNotification {
    const newNotification: UserNotification = {
      ...data,
      id: `notif-${Date.now()}`,
      createdAt: new Date().toISOString(),
      read: false,
    };
    const all = this.getAll();
    dbStorage.saveUserNotifications([newNotification, ...all]);
    return newNotification;
  },

  markAsRead(id: string): void {
    const all = this.getAll();
    const index = all.findIndex((n) => n.id === id);
    if (index >= 0) {
      all[index].read = true;
      dbStorage.saveUserNotifications(all);
    }
  },
};
