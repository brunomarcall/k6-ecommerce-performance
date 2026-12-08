import { group } from 'k6';
import { buildProduct } from '../lib/data-factory.js';
import { json } from '../lib/http-client.js';
import { thinkTime } from '../lib/think-time.js';
import { createProduct, getProductStock, updateProduct } from '../requests/catalog.requests.js';

// Administrador cadastrando produtos.
// Usa o token do admin e a categoria criados na função setup() (dados de outra request).
export function adminCatalogFlow(setupData) {
  group('Administração do catálogo', () => {
    const product = buildProduct(setupData.categoryId); // nome único gerado dinamicamente
    const res = createProduct(setupData.adminToken, product);
    const productId = json(res, 'id');
    if (!productId) return;
    thinkTime();

    getProductStock(productId);
    updateProduct(setupData.adminToken, productId, { price: Number((product.price * 0.9).toFixed(2)) });
  });
}
