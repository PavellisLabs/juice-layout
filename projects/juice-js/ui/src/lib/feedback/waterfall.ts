// The waterfall drawing (three bars drawing in from their left edge in turn, then a point), shared by juice-spinner and the
// busy juice-button. Its own module because feedback.ts imports the button. Each user colours it: the spinner from the palette,
// the button from its own text colour.

/** The bars and the point, inside a viewBox="0 0 64 64" <svg>. */
export const WATERFALL_MARK = `<rect class="juice-spinner__bar" x="8" y="16" width="30" height="7" rx="3.5" />
<rect class="juice-spinner__bar juice-spinner__bar--ink" x="18" y="28" width="26" height="7" rx="3.5" />
<rect class="juice-spinner__bar juice-spinner__bar--last" x="28" y="40" width="20" height="7" rx="3.5" />
<circle class="juice-spinner__dot" cx="55" cy="43.5" r="4" />`;

export const WATERFALL_STYLES = `
  .juice-spinner__bar {
    transform-box: fill-box;
    transform-origin: left center;
    animation: juice-spinner-bar 1.5s cubic-bezier(.4, 0, .2, 1) infinite backwards;
  }
  .juice-spinner__bar--ink { animation-delay: .15s; }
  .juice-spinner__bar--last { animation-delay: .3s; }
  .juice-spinner__dot { stroke-width: 1.5; animation: juice-spinner-dot 1.5s ease-in-out .3s infinite backwards; }
  @media (prefers-reduced-motion: reduce) { .juice-spinner__bar, .juice-spinner__dot { animation: none; } }
  @keyframes juice-spinner-bar {
    0% { transform: scaleX(0); opacity: 1; }
    45%, 72% { transform: scaleX(1); opacity: 1; }
    100% { transform: scaleX(1); opacity: 0; }
  }
  @keyframes juice-spinner-dot { 0%, 100% { opacity: .12; } 50% { opacity: 1; } }
`;
