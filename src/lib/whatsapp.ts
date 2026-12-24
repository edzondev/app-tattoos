export const whatsappUrl = (number: string, text: string) =>
  `https://wa.me/51${number}?text=${encodeURIComponent(text)}`;
