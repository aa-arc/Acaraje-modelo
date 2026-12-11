const CONFIG_LOJA = {
  nome: "Acarajé Modelo",
  descricao: "Acarajés, abarás e acompanhamentos baianos para entrega e retirada.",
  logo: "logo (2).png",
  capa: "acaraje no prato.jpg",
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
  acarajes: "Acarajés & Abarás",
  marmitas: "Marmitas",
  combos: "Combos",
  porcoes: "Porções & Molhos",
  refrigerantes: "Refrigerantes",
  sucos: "Sucos",
  energeticos: "Energéticos",
  cervejas: "Cervejas"
};

const SABORES = {
  refrigerante: ["Coca-Cola", "Guaraná", "Fanta Laranja"],
  suco: ["Acerola", "Caju"],
  cervejaLitrinho: ["Skol", "Amstel", "Brahma", "Heineken"],
  cerveja600: ["Brahma", "Skol", "Amstel"]
};

const CARDAPIO = [
  { id: "acaraje-prato", categoria: "acarajes", foto: "acaraje no prato.jpg", preco: 2200, nome: "Acarajé completo no prato", camarao: true, pimenta: true, extras: true, descricao: "Bolinho no dendê com vatapá, caruru, salada fresca e camarão." },
  { id: "acaraje-saquinho", categoria: "acarajes", foto: "saquinho.webp", fotoDetalhe: "acaraje no saquinho.jpg", preco: 1600, nome: "Acarajé no saquinho", camarao: true, pimenta: true, extras: true, descricao: "O tradicional, aberto na hora e recheado com vatapá, caruru, salada e camarão." },
  { id: "acaraje-sem-camarao", categoria: "acarajes", foto: "acaraje sem camarão.jpg", preco: 1800, nome: "Acarajé sem camarão", pimenta: true, extras: ["pimenta-tradicional", "pimenta-cremosa"], descricao: "Bolinho no dendê com vatapá, caruru e salada, sem camarão na montagem." },
  { id: "mini-acaraje-8", categoria: "acarajes", foto: "bolinhos.jpg", preco: 2800, nome: "Mini acarajés · 8 unidades", camarao: true, pimenta: true, extras: true, descricao: "Oito bolinhos para compartilhar, com vatapá, caruru, salada e camarão à parte." },
  { id: "mini-acaraje-15", categoria: "acarajes", foto: "bolinhos (2).jpg", preco: 4600, nome: "Mini acarajés · 15 unidades", camarao: true, pimenta: true, extras: true, descricao: "Porção família com vatapá, caruru, salada e camarão à parte." },
  { id: "barca-acaraje-abara", categoria: "acarajes", preco: 5900, nome: "Barca de acarajé e abará", camarao: true, pimenta: true, extras: true, descricao: "Mix de mini acarajés e abarás com vatapá, caruru, camarão e salada." },
  { id: "marmita-peixe-cozido", categoria: "marmitas", preco: 2500, nome: "Marmita de peixe cozido", descricao: "Peixe cozido com vatapá, caruru, arroz branco e feijão." },
  { id: "marmita-peixe-frito", categoria: "marmitas", preco: 2600, nome: "Marmita de peixe frito", descricao: "Peixe frito crocante com vatapá, caruru, arroz branco e feijão." },
  { id: "combo-casal", categoria: "combos", preco: 4900, nome: "Combo Casal Dendê", camarao: true, pimenta: true, extras: true, bebidas: ["1ª bebida", "2ª bebida"], descricao: "Dois acarajés completos com salada e dois refrigerantes lata." },
  { id: "combo-galera", categoria: "combos", preco: 6700, nome: "Combo Galera", camarao: true, pimenta: true, extras: true, bebidas: ["Refrigerante de 1 L"], descricao: "Uma barca de acarajé e abará com um refrigerante de 1 litro." },
  { id: "camarao-media", categoria: "porcoes", preco: 1700, nome: "Camarão ao alho e óleo · médio", descricao: "Porção de camarões salteados no alho e óleo." },
  { id: "camarao-pequena", categoria: "porcoes", preco: 600, nome: "Camarão ao alho e óleo · pequeno", descricao: "Porção individual de camarão no alho e óleo." },
  { id: "pimenta-tradicional", categoria: "porcoes", preco: 250, nome: "Molho de pimenta tradicional", descricao: "Potinho individual de pimenta da casa." },
  { id: "pimenta-cremosa", categoria: "porcoes", foto: "molho de pimenta.webp", preco: 350, nome: "Molho de pimenta cremoso", descricao: "Potinho de molho cremoso com pimenta da casa." },
  { id: "pepsi-lata", categoria: "refrigerantes", foto: "pepsi.webp", embalagem: true, preco: 650, nome: "Pepsi · 350 ml", descricao: "Refrigerante de cola em lata, servido gelado." },
  { id: "refrigerante-lata", categoria: "refrigerantes", preco: 650, nome: "Fanta Laranja · 350 ml", descricao: "Refrigerante sabor laranja em lata." },
  { id: "coca-lata", categoria: "refrigerantes", foto: "coca-cola-lata350ml.webp", embalagem: true, preco: 650, nome: "Coca-Cola · 350 ml", descricao: "Refrigerante de cola em lata." },
  { id: "coca-zero-lata", categoria: "refrigerantes", foto: "coca-cola-lata-zero-350ml.webp", embalagem: true, preco: 650, nome: "Coca-Cola Zero · 350 ml", descricao: "Refrigerante de cola sem açúcar em lata." },
  { id: "guarana-lata", categoria: "refrigerantes", foto: "guarana lata 350ml.webp", embalagem: true, foco: "lata-guarana", preco: 650, nome: "Guaraná Antarctica · 350 ml", descricao: "Refrigerante de guaraná em lata." },
  { id: "pepsi-1l", categoria: "refrigerantes", foto: "refrigerante 1 litro.webp", embalagem: true, foco: "garrafa-pepsi", preco: 1050, nome: "Pepsi · 1 L", descricao: "Refrigerante de cola em garrafa, servido gelado." },
  { id: "coca-1l", categoria: "refrigerantes", foto: "coca-cola- 1L.webp", embalagem: true, preco: 1050, nome: "Coca-Cola · 1 L", descricao: "Refrigerante de cola em garrafa." },
  { id: "coca-zero-1l", categoria: "refrigerantes", foto: "coca-cola-zero-acucar 1L.webp", embalagem: true, preco: 1050, nome: "Coca-Cola Zero · 1 L", descricao: "Refrigerante de cola sem açúcar em garrafa." },
  { id: "refrigerante-1l", categoria: "refrigerantes", preco: 1050, nome: "Refrigerante · 1 L", sabores: SABORES.refrigerante.slice(1), descricao: "Escolha o sabor do refrigerante de 1 litro." },
  { id: "suco-maracuja", categoria: "sucos", foto: "suco natura.webp", embalagem: true, preco: 950, nome: "Suco natural de maracujá · 400 ml", descricao: "Suco de maracujá preparado na hora." },
  { id: "suco-natural", categoria: "sucos", preco: 950, nome: "Suco natural · 400 ml", sabores: SABORES.suco, descricao: "Escolha entre acerola e caju." },
  { id: "red-bull", categoria: "energeticos", foto: "energetico.webp.jpg", embalagem: true, foco: "lata-energetico", preco: 1450, nome: "Red Bull · 250 ml", descricao: "Energético tradicional em lata." },
  { id: "cerveja-litrinho", categoria: "cervejas", preco: 850, nome: "Cerveja litrinho · 360 ml", sabores: SABORES.cervejaLitrinho, grupo: "Marca", descricao: "Escolha a marca. Venda exclusiva para maiores de 18 anos." },
  { id: "cerveja-600", categoria: "cervejas", preco: 1350, nome: "Cerveja · 600 ml", sabores: SABORES.cerveja600, grupo: "Marca", descricao: "Garrafa de 600 ml. Venda exclusiva para maiores de 18 anos." }
];

const ADICIONAIS = ["camarao-pequena", "pimenta-tradicional", "pimenta-cremosa"];
const SUGESTOES = ["pimenta-cremosa", "camarao-pequena", "pepsi-lata"];
