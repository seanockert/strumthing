import { Star } from './Icons';

export const StarButton = ({ slug, title }: { slug: string; title: string }) => (
  <button type="button" class="star-toggle" data-star={slug} aria-pressed="false" aria-label={`Star ${title}`} hidden>
    <Star />
  </button>
);
