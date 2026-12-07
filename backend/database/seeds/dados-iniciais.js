// Dados mínimos do catálogo (categorias e produtos exibidos na vitrine da loja).
// preco em centavos; categoria é o slug da categoria (o script troca pelo _id).
// imagemUrl é o caminho da imagem dentro do frontend.

export const CATEGORIAS = [
  { nome: "Brownies Gourmet", slug: "brownies-gourmet", ordem: 1 },
  { nome: "Tortas e Sobremesas", slug: "tortas-e-sobremesas", ordem: 2 },
  { nome: "Bolos Secos", slug: "bolos-secos", ordem: 3 },
  { nome: "Cucas", slug: "cucas", ordem: 4 },
  { nome: "Cento de Doces", slug: "cento-de-doces", ordem: 5 },
  { nome: "Bolos", slug: "bolos", ordem: 6 },
];

export const PRODUTOS = [
  { nome: "Mini Brownie - Kinder Bueno", preco: 340, categoria: "brownies-gourmet", imagemUrl: "assets/images/produtos/kinder-bueno.jpg" },
  { nome: "Mini Brownie - Ovomaltine", preco: 375, categoria: "brownies-gourmet", imagemUrl: "assets/images/produtos/ovomaltine.jfif" },
  { nome: "Mini Brownie - Kit Kat", preco: 310, categoria: "brownies-gourmet", imagemUrl: "assets/images/produtos/kitkat.jpg" },
  { nome: "Mini Brownie - Nozes com Castanha", preco: 375, categoria: "brownies-gourmet", imagemUrl: "assets/images/produtos/nozescomcastanha.webp" },
  { nome: "Mini Brownie - Ninho com Nutella", preco: 375, categoria: "brownies-gourmet", imagemUrl: "assets/images/produtos/ninho com nutella.jfif" },
  { nome: "Torta de Maracujá - Tamanho M", preco: 6500, categoria: "tortas-e-sobremesas", imagemUrl: "assets/images/produtos/tortamaracuja.png" },
  { nome: "Torta de Morango - Tamanho G", preco: 8500, categoria: "tortas-e-sobremesas", imagemUrl: "assets/images/produtos/tortamorango.jfif" },
  { nome: "Torta Banoffe - Tamanho M", preco: 6500, categoria: "tortas-e-sobremesas", imagemUrl: "assets/images/produtos/banoffe.jfif" },
  { nome: "Torta Mineira", preco: 15000, categoria: "tortas-e-sobremesas", imagemUrl: "assets/images/produtos/tortamineira.jfif" },
  { nome: "Sorvete Recheado", preco: 15000, categoria: "tortas-e-sobremesas", imagemUrl: "assets/images/produtos/sorvete.jfif" },
  { nome: "Nega Maluca", preco: 3000, categoria: "bolos-secos", imagemUrl: "assets/images/produtos/negaMaluca.jfif" },
  { nome: "Bolo de Milho", preco: 3000, categoria: "bolos-secos", imagemUrl: "assets/images/produtos/bolomilho.jpg" },
  { nome: "Bolo de Cenoura", preco: 6000, categoria: "bolos-secos", imagemUrl: "assets/images/produtos/bolocenoura.jpg" },
  { nome: "Bolo de Chocolate", preco: 3000, categoria: "bolos-secos", imagemUrl: "assets/images/produtos/bolo-caseiro-de-chocolate-0.webp" },
  { nome: "Bolo de Laranja", preco: 790, categoria: "bolos-secos", imagemUrl: "assets/images/produtos/bololaranaj.jpg" },
  { nome: "Cuca de Farofa", preco: 3000, categoria: "cucas", imagemUrl: "assets/images/produtos/cucafarofa.webp" },
  { nome: "Cuca de Farofa com Banana", preco: 3000, categoria: "cucas", imagemUrl: "assets/images/produtos/cucafarofabanana.png" },
  { nome: "Cuca de Farofa com Ouro Branco", preco: 6000, categoria: "cucas", imagemUrl: "assets/images/produtos/cucafarofaourobranco.jfif" },
  { nome: "Cuca de Farofa com Doce de Leite", preco: 3000, categoria: "cucas", imagemUrl: "assets/images/produtos/cucadocedeleite.jpg" },
  { nome: "Cuca de Farofa com Goiabada", preco: 6000, categoria: "cucas", imagemUrl: "assets/images/produtos/cucagoiabada.jpg" },
  { nome: "Brigadeiros Gourmet", preco: 14000, categoria: "cento-de-doces", imagemUrl: "assets/images/produtos/brigadeirogourmet.jpg" },
  { nome: "Doces Tradicionais", preco: 12000, categoria: "cento-de-doces", imagemUrl: "assets/images/produtos/docestradicionais.jfif" },
  { nome: "Casquinhas e Copinhos de Chocolate", preco: 15000, categoria: "cento-de-doces", imagemUrl: "assets/images/produtos/copinhochocolate.jpg" },
  { nome: "Paçoquinhas", preco: 14000, categoria: "cento-de-doces", imagemUrl: "assets/images/produtos/paçoquinha.jpg" },
  { nome: "Churros", preco: 14000, categoria: "cento-de-doces", imagemUrl: "assets/images/produtos/churros.jfif" },
  { nome: "4 Leites", preco: 4500, categoria: "bolos", imagemUrl: "assets/images/produtos/4 leite.jpg" },
  { nome: "Dois Amores", preco: 4500, categoria: "bolos", imagemUrl: "assets/images/produtos/doisamores.webp" },
  { nome: "Camafeu", preco: 4500, categoria: "bolos", imagemUrl: "assets/images/produtos/camafeu.jfif" },
  { nome: "Abacaxi com Nata e Suspiro", preco: 4500, categoria: "bolos", imagemUrl: "assets/images/produtos/abacaxisuspiro.jpg" },
  { nome: "Prestígio", preco: 4500, categoria: "bolos", imagemUrl: "assets/images/produtos/prestigio.jpg" },
];
