/**
 * ============================================================================
 * SEARCH & CATALOG ENGINE - APP STORE PREMIUM DIGITAL MARKETPLACE
 * ============================================================================
 *
 * ARQUITETURA DE BUSCA & NOTA TÉCNICA:
 *
 * 1. MODO ATUAL: DIRECT DATABASE QUERY / IN-MEMORY SEARCH
 *    - Atualmente, esta busca executa filtros indexados no banco de dados local
 *      (memória reativa com persistência em Firestore/LocalStorage).
 *    - Filtra por campos textuais múltiplos:
 *      * Título do App (`title`)
 *      * Nome do Desenvolvedor (`developerName`)
 *      * Categoria (`categoryName` / `categoryId`)
 *      * Tags temáticas (`tags`)
 *      * Tagline e Descrição (`tagline`, `description`)
 *
 * 2. PREPARADO PARA ELASTICSEARCH / ALGOLIA / TYPESENSE:
 *    - O design implementa a interface `SearchEngineProvider`.
 *    - Quando for necessário migrar para um cluster Elasticsearch ou índice Algolia,
 *      basta implementar um novo provider (ex: `AlgoliaSearchProvider`) com o método
 *      `search(query, filters, sort)` e plugar no contêiner de injeção ou trocar a
 *      chamada neste serviço sem qualquer impacto na camada visual (UI/Components).
 * ============================================================================
 */

import { AppItem, Category, SortOption, PricingFilterOption, CatalogFilterState } from '../types';

export interface SearchQueryFilters {
  query?: string;
  categoryId?: string;
  appType?: 'all' | 'app' | 'game' | 'tool';
  pricingFilter?: PricingFilterOption;
  statusFilter?: 'all' | 'published' | 'draft';
  minRating?: number;
  minDownloads?: number;
  sortBy?: SortOption;
}

export interface SearchResult {
  items: AppItem[];
  totalCount: number;
  query: string;
  appliedFilters: SearchQueryFilters;
  processingTimeMs: number;
  engine: 'direct_database' | 'elasticsearch' | 'algolia';
}

export interface SearchEngineProvider {
  search(apps: AppItem[], filters: SearchQueryFilters): SearchResult;
}

/**
 * DirectDatabaseSearchProvider:
 * Executa a busca diretamente na base de dados com tokenização, matching por prefixo/inclusão
 * e ordenação multi-critério.
 */
class DirectDatabaseSearchProvider implements SearchEngineProvider {
  search(apps: AppItem[], filters: SearchQueryFilters): SearchResult {
    const startTime = performance.now();
    const {
      query = '',
      categoryId = 'cat-all',
      appType = 'all',
      pricingFilter = 'all',
      statusFilter = 'all',
      minRating = 0,
      minDownloads = 0,
      sortBy = 'relevance',
    } = filters;

    const normalizedQuery = query.toLowerCase().trim();
    const queryTokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];

    // 1. Filtragem preliminar de status
    // REGRA DE SEGURANÇA: Apps em 'pending_review' ficam visíveis apenas no painel administrativo e nunca no catálogo público
    let results = apps;
    if (statusFilter === 'published') {
      results = results.filter((app) => app.status === 'published');
    } else if (statusFilter === 'draft') {
      results = results.filter((app) => app.status === 'draft');
    } else {
      // Por padrão em 'all', exibe apenas apps com status 'published' no catálogo geral
      results = results.filter((app) => app.status === 'published');
    }

    // 2. Filtro por Categoria
    if (categoryId && categoryId !== 'cat-all') {
      results = results.filter((app) => app.categoryId === categoryId);
    }

    // 3. Filtro por Tipo de App (Aplicativo, Jogo, Ferramenta)
    if (appType && appType !== 'all') {
      results = results.filter((app) => app.type === appType);
    }

    // 4. Filtro por Modelo de Preço (Gratuito, Pago, Assinatura)
    if (pricingFilter && pricingFilter !== 'all') {
      if (pricingFilter === 'free') {
        results = results.filter((app) => app.price === 0 || app.pricingType === 'free');
      } else if (pricingFilter === 'paid') {
        results = results.filter((app) => app.price > 0 && app.pricingType === 'paid');
      } else if (pricingFilter === 'subscription') {
        results = results.filter((app) => app.pricingType === 'subscription');
      }
    }

    // 5. Filtro por Avaliação Mínima (ex: 4.5 estrelas)
    if (minRating > 0) {
      results = results.filter((app) => app.rating >= minRating);
    }

    // 6. Filtro por Downloads Mínimos (ex: mais de 10.000)
    if (minDownloads > 0) {
      results = results.filter((app) => app.downloadsCount >= minDownloads);
    }

    // 7. Busca Textual por Nome, Categoria, Desenvolvedor e Tags
    if (queryTokens.length > 0) {
      results = results.filter((app) => {
        const titleLower = app.title.toLowerCase();
        const devLower = app.developerName.toLowerCase();
        const catLower = app.categoryName.toLowerCase();
        const tagLower = app.tags.map((t) => t.toLowerCase()).join(' ');
        const taglineLower = app.tagline.toLowerCase();
        const descLower = app.description.toLowerCase();

        // Verifica se cada token da consulta aparece em pelo menos um dos atributos principais
        return queryTokens.every(
          (token) =>
            titleLower.includes(token) ||
            devLower.includes(token) ||
            catLower.includes(token) ||
            tagLower.includes(token) ||
            taglineLower.includes(token) ||
            descLower.includes(token)
        );
      });
    }

    // 8. Algoritmo de Ordenação
    results = this.applySorting(results, sortBy, normalizedQuery);

    const endTime = performance.now();

    return {
      items: results,
      totalCount: results.length,
      query,
      appliedFilters: filters,
      processingTimeMs: Math.round((endTime - startTime) * 100) / 100,
      engine: 'direct_database', // Pronto para alternar para 'algolia' ou 'elasticsearch'
    };
  }

  private applySorting(items: AppItem[], sortBy: SortOption, query: string): AppItem[] {
    const list = [...items];

    switch (sortBy) {
      case 'relevance':
        if (!query) {
          // Sem termo de busca: ordena por destaque seguido de downloads
          return list.sort((a, b) => {
            if (a.featured && !b.featured) return -1;
            if (!a.featured && b.featured) return 1;
            return b.downloadsCount - a.downloadsCount;
          });
        }
        // Com termo de busca: calcula score de relevância
        return list.sort((a, b) => {
          const scoreA = this.calculateRelevanceScore(a, query);
          const scoreB = this.calculateRelevanceScore(b, query);
          return scoreB - scoreA;
        });

      case 'popularity':
        return list.sort((a, b) => b.downloadsCount - a.downloadsCount);

      case 'rating':
        return list.sort((a, b) => {
          if (b.rating !== a.rating) {
            return b.rating - a.rating;
          }
          return b.reviewsCount - a.reviewsCount;
        });

      case 'recent':
        return list.sort((a, b) => {
          const dateA = new Date(a.updatedDate || a.releaseDate).getTime();
          const dateB = new Date(b.updatedDate || b.releaseDate).getTime();
          return dateB - dateA;
        });

      case 'price_asc':
        return list.sort((a, b) => a.price - b.price);

      case 'price_desc':
        return list.sort((a, b) => b.price - a.price);

      default:
        return list;
    }
  }

  private calculateRelevanceScore(app: AppItem, query: string): number {
    let score = 0;
    const q = query.toLowerCase();
    const title = app.title.toLowerCase();
    const dev = app.developerName.toLowerCase();
    const cat = app.categoryName.toLowerCase();

    // Correspondência exata no título: pontuação máxima
    if (title === q) score += 100;
    else if (title.startsWith(q)) score += 50;
    else if (title.includes(q)) score += 30;

    // Correspondência no desenvolvedor
    if (dev === q) score += 40;
    else if (dev.includes(q)) score += 20;

    // Correspondência na categoria
    if (cat === q) score += 25;
    else if (cat.includes(q)) score += 15;

    // Correspondência em tags
    if (app.tags.some((t) => t.toLowerCase() === q)) score += 35;
    else if (app.tags.some((t) => t.toLowerCase().includes(q))) score += 15;

    // Bônus de qualidade (rating e downloads)
    score += (app.rating || 0) * 2;
    score += Math.min(10, Math.log10(Math.max(1, app.downloadsCount || 0)));

    if (app.featured) score += 10;

    return score;
  }
}

// Export singleton instance do serviço de busca
export const searchService = new DirectDatabaseSearchProvider();
