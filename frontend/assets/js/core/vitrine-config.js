export const BANNER_PRINCIPAL = {
  alt: 'Amar é bom, mas você já provou nosso bolo? Peça já!',
  imagem: 'assets/images/banners/banner-principal.jpg',
  link: 'pages/loja/encomenda.html',
};

export const CAMPANHAS = [
  { alt: 'Capriche nas lembrancinhas', imagem: 'assets/images/banners/banner-lembrancinhas.png', link: '#' },
  { alt: 'Banner 2', imagem: 'assets/images/banners/banner_2.png', link: '#' },
  { alt: 'Banner 3', imagem: 'assets/images/banners/banner 3.png', link: '#' },
];

// Chave = slug da categoria (vem da API).
export const UNIDADE_EXIBICAO = {
  bolos: '/kg',
};

// Promoções fixas no front. Chave = nome do produto (igual ao cadastrado na API);
// valor = preço antigo em reais. O preço atual vem da API e o % de desconto é calculado.
// Para encerrar uma promoção, apague a linha.
export const PRECO_ANTIGO = {
  'Mini Brownie - Kinder Bueno': 3.75,
  'Mini Brownie - Kit Kat': 3.75,
  'Bolo de Laranja': 30.00,
};
