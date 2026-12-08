import { group } from 'k6';
import { json } from '../lib/http-client.js';
import { browseFlowDuration } from '../lib/metrics.js';
import { categories, randomItem, searches } from '../lib/test-data.js';
import { thinkTime } from '../lib/think-time.js';
import {
  getProduct,
  getProductStock,
  listCategories,
  listProducts,
  searchProducts,
} from '../requests/catalog.requests.js';

// visitante sem login navegando no catálogo
export function browseCatalogFlow() {
  group('Navegar no catálogo', () => {
    const start = Date.now();

    listCategories();
    thinkTime();

    const category = randomItem(categories);
    listProducts({ category: category.name, page: 1 + Math.floor(Math.random() * 3), limit: 10 });
    thinkTime();

    const search = randomItem(searches);
    const res = searchProducts({ q: search.term, minPrice: search.minPrice, maxPrice: search.maxPrice, limit: 20 });
    thinkTime();

    // usa um produto que veio na busca
    const items = json(res, 'items') || [];
    const productId = items.length ? randomItem(items).id : 1 + Math.floor(Math.random() * 5000);
    getProduct(productId);
    getProductStock(productId);

    browseFlowDuration.add(Date.now() - start);
  });
}
