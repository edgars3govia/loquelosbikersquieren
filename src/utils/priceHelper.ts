import { Producto } from '../types';

export const WHOLESALE_MIN_USD = 30;
export const WHOLESALE_STORAGE_KEY = 'biker_store_wholesale_mode';

export interface ProductPriceInfo {
  hasOffer: boolean;
  effectivePriceUSD: number;
  originalPriceUSD: number;
  discountPercentage: number;
}

/**
 * Determina si un producto es elegible para mostrarse en Modo Mayorista:
 * - aplica_mayor !== false (todos los productos sin este campo o con true aplican por defecto)
 * - Debe tener precio_mayor cargado mayor a 0
 */
export function isProductAvailableForWholesale(product?: Producto | null): boolean {
  if (!product) return false;
  if (product.aplica_mayor === false) return false;
  const wholesalePrice = Number(product.precio_mayor || 0);
  return !isNaN(wholesalePrice) && wholesalePrice > 0;
}

/**
 * Detección de precio y oferta desde Firestore:
 * - En Modo Mayorista: devuelve estrictamente precio_mayor (sin ofertas al detal).
 * - En Modo Detal (normal):
 *   * Lee los campos precio_venta_ref y precio_oferta_usd.
 *   * Un producto tiene oferta activa si: precio_oferta_usd > 0 && precio_oferta_usd < precio_venta_ref.
 *   * Calcula o lee descuento_porcentaje = Math.round(((precio_venta_ref - precio_oferta_usd) / precio_venta_ref) * 100).
 */
export function getProductPriceInfo(
  product?: Producto | null,
  isWholesaleMode: boolean = false
): ProductPriceInfo {
  if (!product) {
    return {
      hasOffer: false,
      effectivePriceUSD: 0,
      originalPriceUSD: 0,
      discountPercentage: 0,
    };
  }

  if (isWholesaleMode) {
    const wholesalePriceUSD = Number(product.precio_mayor || 0);
    return {
      hasOffer: false,
      effectivePriceUSD: wholesalePriceUSD > 0 ? wholesalePriceUSD : 0,
      originalPriceUSD: wholesalePriceUSD > 0 ? wholesalePriceUSD : 0,
      discountPercentage: 0,
    };
  }

  const originalPriceUSD = Number(product.precio_venta_ref || product.precio_mayor || 0);
  const rawOffer = Number(product.precio_oferta_usd || 0);
  const hasOffer = rawOffer > 0 && rawOffer < originalPriceUSD;
  const effectivePriceUSD = hasOffer ? rawOffer : originalPriceUSD;

  const discountPercentage = hasOffer
    ? (Number(product.descuento_porcentaje) || Math.round(((originalPriceUSD - rawOffer) / originalPriceUSD) * 100))
    : 0;

  return {
    hasOffer,
    effectivePriceUSD,
    originalPriceUSD,
    discountPercentage,
  };
}

