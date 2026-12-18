export const etaText = (ahead, avg) => ahead === 0 ? 'You are next' : `About ${ahead * avg} min (approximate)`;
export const timeOnly = (iso) => new Date(iso).toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' });
export const timeAgo = (iso) => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} hr ago` : new Date(iso).toLocaleDateString(undefined, { day:'numeric', month:'short' });
};
