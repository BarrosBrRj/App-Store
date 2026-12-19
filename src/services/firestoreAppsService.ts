import { collection, doc, setDoc, deleteDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AppItem } from '../types';

/**
 * Apps enviados por criadores ficam na coleção `apps` do Firestore (plano
 * gratuito), para a curadoria enxergar o envio de qualquer aparelho e o app
 * aprovado aparecer para todo mundo — não só no navegador de quem enviou.
 * Regras (firestore.rules): leitura pública; criação por usuário logado;
 * edição/exclusão pelo dono (developerId == uid) ou admin.
 */
export const firestoreAppsService = {
  async saveApp(app: AppItem): Promise<void> {
    try {
      const clean = JSON.parse(JSON.stringify(app));
      await setDoc(doc(db, 'apps', app.id), clean, { merge: true });
    } catch (error) {
      console.warn('[Firestore:Apps] Falha ao salvar app:', error);
    }
  },

  async deleteApp(appId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, 'apps', appId));
    } catch (error) {
      console.warn('[Firestore:Apps] Falha ao excluir app:', error);
    }
  },

  subscribeApps(onApps: (apps: AppItem[]) => void): () => void {
    try {
      return onSnapshot(
        collection(db, 'apps'),
        (snap) => {
          const apps = snap.docs
            .map((d) => d.data() as AppItem)
            .filter((a) => a && typeof a.id === 'string' && a.id);
          onApps(apps);
        },
        (error) => console.warn('[Firestore:Apps] Assinatura falhou:', error)
      );
    } catch (error) {
      console.warn('[Firestore:Apps] Não foi possível assinar apps:', error);
      return () => {};
    }
  },
};
