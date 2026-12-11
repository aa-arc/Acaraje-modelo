const CONFIG_LOJA = {
  nome: "Acarajé Modelo",
  descricao: "Acarajés e bebidas geladas para entrega e retirada.",
  logo: "logo (2).png",
  capa: "acaraje completo no prato.jpg",
  whatsapp: "5574988017089",
  enderecoRetirada: "Rua do Tabuleiro, 42 · Vila do Dendê, BA",
  regiao: "Vila do Dendê, BA",
  demonstracao: true,
  pedidoMinimo: 1200,
  entrega: "35–50 min",
  retirada: "20–30 min",
  fuso: "America/Bahia",
  horarios: [
    ["16:00", "22:00"], null, ["16:00", "22:00"], ["16:00", "22:00"],
    ["16:00", "22:00"], ["16:00", "22:30"], ["16:00", "22:30"]
  ],
  bairros: [
    { nome: "Vila do Dendê", taxa: 500 },
    { nome: "Alto das Pimenteiras", taxa: 650 },
    { nome: "Jardim do Tabuleiro", taxa: 750 },
    { nome: "Recanto dos Coqueiros", taxa: 900 }
  ],
  pagamento: {
    pix: { rotulo: "Pix na maquininha", chave: "" },
    cartao: { rotulo: "Cartão na maquininha", bandeiras: ["Visa", "Mastercard", "Elo", "Hipercard", "American Express", "Outra"], modalidades: ["Crédito", "Débito"] },
    dinheiro: { rotulo: "Dinheiro" }
  }
};

const CATEGORIAS = {
  acarajes: "Acarajés",
  bebidas: "Bebidas"
};

const INGREDIENTES_ACARAJE = ["vatapá", "caruru", "salada"];

const CARDAPIO = [
  { id: "acaraje-prato", categoria: "acarajes", foto: "acaraje completo no prato.jpg", preco: 2200, nome: "Acarajé completo no prato", camarao: true, pimenta: true, descricao: "Bolinho no dendê com vatapá, caruru, salada fresca e camarão." },
  { id: "acaraje-saquinho", categoria: "acarajes", foto: "saquinho.jpg", preco: 1600, nome: "Acarajé no saquinho", camarao: true, pimenta: true, descricao: "O tradicional, aberto na hora e recheado com vatapá, caruru, salada e camarão." },
  { id: "acaraje-sem-camarao", categoria: "acarajes", foto: "acaraje sem camarão.jpg", preco: 1800, nome: "Acarajé sem camarão", pimenta: true, descricao: "Bolinho no dendê com vatapá, caruru e salada, sem camarão na montagem." },
  { id: "mini-acaraje-8", categoria: "acarajes", foto: "bolinhos.jpg", preco: 2800, nome: "Mini acarajés · 8 unidades", camarao: true, pimenta: true, descricao: "Oito bolinhos para compartilhar, com vatapá, caruru, salada e camarão à parte." },
  { id: "mini-acaraje-15", categoria: "acarajes", foto: "bolinhos (2).jpg", preco: 4600, nome: "Mini acarajés · 15 unidades", camarao: true, pimenta: true, descricao: "Porção família com vatapá, caruru, salada e camarão à parte." },
  { id: "camarao-media", categoria: "acarajes", foto: "porção de camarão.jpg", preco: 1700, nome: "Porção de camarão ao alho e óleo", descricao: "Camarões salteados no alho e óleo." },
  { id: "pepsi-lata", categoria: "bebidas", foto: "pepsi.webp", embalagem: true, preco: 650, nome: "Pepsi · 350 ml", descricao: "Refrigerante de cola em lata, servido gelado." },
  { id: "coca-lata", categoria: "bebidas", foto: "coca-cola-lata350ml.webp", embalagem: true, preco: 650, nome: "Coca-Cola · 350 ml", descricao: "Refrigerante de cola em lata." },
  { id: "coca-zero-lata", categoria: "bebidas", foto: "coca-cola-lata-zero-350ml.webp", embalagem: true, preco: 650, nome: "Coca-Cola Zero · 350 ml", descricao: "Refrigerante de cola sem açúcar em lata." },
  { id: "guarana-lata", categoria: "bebidas", foto: "guarana lata 350ml.webp", embalagem: true, foco: "lata-guarana", preco: 650, nome: "Guaraná Antarctica · 350 ml", descricao: "Refrigerante de guaraná em lata." },
  { id: "pepsi-1l", categoria: "bebidas", foto: "refrigerante 1 litro.webp", embalagem: true, foco: "garrafa-pepsi", preco: 1050, nome: "Pepsi · 1 L", descricao: "Refrigerante de cola em garrafa, servido gelado." },
  { id: "coca-1l", categoria: "bebidas", foto: "coca-cola- 1L.webp", embalagem: true, preco: 1050, nome: "Coca-Cola · 1 L", descricao: "Refrigerante de cola em garrafa." },
  { id: "coca-zero-1l", categoria: "bebidas", foto: "coca-cola-zero-acucar 1L.webp", embalagem: true, preco: 1050, nome: "Coca-Cola Zero · 1 L", descricao: "Refrigerante de cola sem açúcar em garrafa." },
  { id: "suco-maracuja", categoria: "bebidas", foto: "suco natura.webp", embalagem: true, preco: 950, nome: "Suco natural de maracujá · 400 ml", descricao: "Suco de maracujá preparado na hora." },
  { id: "red-bull", categoria: "bebidas", foto: "energetico.webp.jpg", embalagem: true, foco: "lata-energetico", preco: 1450, nome: "Red Bull · 250 ml", descricao: "Energético tradicional em lata." },
];

const SUGESTOES = ["pepsi-lata"];
