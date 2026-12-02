// Prix affichés en euros, ex : 1 500,00 €
const formatter = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
export const eur = (n: number) => formatter.format(n);
