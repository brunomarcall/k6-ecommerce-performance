import { group } from 'k6';
import { buildProduct } from '../lib/data-factory.js';
import { json } from '../lib/http-client.js';
import { thinkTime } from '../lib/think-time.js';
import { createProduct, getProductStock, updateProduct } from '../requests/catalog.requests.js';

// admin cadastrando produto (token e categoria vêm do setup)
export function adminCatalogFlow(setupData) {
  group('Administração do catálogo', () => {
    const product = buildProduct(setupData.categoryId);
    const res = createProduct(setupData.adminToken, product);
    const productId = json(res, 'id');
    if (!productId) return;
    thinkTime();

    getProductStock(productId);
    updateProduct(setupData.adminToken, productId, { price: Number((product.price * 0.9).toFixed(2)) });
  });
}
