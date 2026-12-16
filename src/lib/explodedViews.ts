import type { Product } from '@shared/types';
import { resolveAssetUrl } from './assets';

/**
 * Exact 1:1 studio exploded-view layer deconstruction photographs
 * generated for every footwear model in the Woopy Papi catalog.
 */
const EXPLODED_IMAGE_BY_SLUG: Record<string, string> = {
  'papi-sandal-sand': '/demo-shoes/papi-sandal-sand-exploded.jpg',
  'papi-sandal-blush': '/demo-shoes/papi-sandal-blush-exploded.jpg',
  'woopy-sneaker-ivory': '/demo-shoes/woopy-sneaker-ivory-exploded.jpg',
  'woopy-school-navy': '/demo-shoes/woopy-school-navy-exploded.jpg',
  'woopy-demi-cognac': '/demo-shoes/woopy-demi-cognac-exploded.jpg',
  'woopy-winter-espresso': '/demo-shoes/woopy-winter-espresso-exploded.jpg',
};

export function getExplodedImageForSlug(slug: string): string | null {
  const raw = EXPLODED_IMAGE_BY_SLUG[slug];
  return raw ? resolveAssetUrl(raw) : null;
}

export function getExplodedImageForProduct(product: Product | null | undefined): string | null {
  if (!product) return null;
  if (product.category === 'accessories' || product.category === 'tights_socks') {
    return null;
  }
  const fromSlug = getExplodedImageForSlug(product.slug);
  if (fromSlug) return fromSlug;
  const embedded = product.images.find((url) => url.includes('-exploded.'));
  return embedded ? resolveAssetUrl(embedded) : null;
}

export function getAssembledImageForProduct(product: Product): string {
  const firstAssembled = product.images.find((url) => !url.includes('-exploded.'));
  return resolveAssetUrl(firstAssembled || product.images[0] || '/demo-shoes/papi-sandal-sand.jpg');
}
