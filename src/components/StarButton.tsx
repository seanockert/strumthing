// Star a song to put it in the Learning list. Hidden until stars.js runs (it reads localStorage).
export const StarButton = ({ slug, title }: { slug: string; title: string }) => (
  <button type="button" class="star-toggle" data-star={slug} aria-pressed="false" aria-label={`Star ${title}`} hidden>
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.8l2.8 5.9 6.5.8-4.8 4.5 1.2 6.4L12 17.2l-5.7 3.2 1.2-6.4-4.8-4.5 6.5-.8z" />
    </svg>
  </button>
);
