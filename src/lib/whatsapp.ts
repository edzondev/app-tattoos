export const whatsappUrl = (number: string, text: string) =>
  `https://wa.me/51${number}?text=${encodeURIComponent(text)}`;

// Sin número: la persona elige a quién, también a sí misma
export const shareUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
