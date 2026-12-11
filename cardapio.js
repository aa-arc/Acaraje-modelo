"use strict";

const selecionar = (seletor, raiz = document) => raiz.querySelector(seletor);
const selecionarTodos = (seletor, raiz = document) => [...raiz.querySelectorAll(seletor)];
const campo = (id) => document.getElementById(id);
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatarMoeda = (centavos) => moeda.format(centavos / 100);
const dias = ["Domingo", "Segunda-feira", "Terça-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sábado"];
const diasEN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const horarioLocal = new Intl.DateTimeFormat("en-US", {
  timeZone: CONFIG_LOJA.fuso, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
});
const CHAVES = {
  carrinho: "acarajeModelo:carrinho",
  cliente: "acarajeModelo:cliente",
  ultimoPedido: "acarajeModelo:ultimoPedido",
  enderecos: "acarajeModelo:enderecos",
  avaliacao: "acarajeModelo:avaliacao"
};
const CAMPOS_ENDERECO = ["campoBairro", "campoRua", "campoNumero", "campoReferencia"];
const CAMPOS_CLIENTE = ["campoNome", "campoCelular", "campoApelido", ...CAMPOS_ENDERECO,
  "pagamento", "bandeira", "modalidade", "campoTroco", "campoObservacao"];
const SEM_CAMARAO = "Sem camarão";
const SABORES_COMBO = ["Pepsi", ...SABORES.refrigerante];
const adicionaisDoItem = (item) => item.extras === true ? ADICIONAIS : item.extras || [];
const buscarItem = (id) => CARDAPIO.find((item) => item.id === id);
const personalizado = (item) => Boolean(item.sabores || item.camarao || item.pimenta || item.bebidas || item.extras);
const normalizar = (texto) => texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();
const escapar = (texto) => String(texto ?? "").replace(/[&<>"']/g, (caractere) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[caractere]);
const urlImagem = (arquivo) => arquivo.split("/").map(encodeURIComponent).join("/");
const textoCampo = (id) => campo(id).value.trim();
const listaOpcoes = (opcoes, titulo) =>
  `<option value="">${titulo}</option>${opcoes.map((valor) => `<option>${escapar(valor)}</option>`).join("")}`;
const linkWhatsapp = (texto) => `https://wa.me/${CONFIG_LOJA.whatsapp}?text=${encodeURIComponent(texto)}`;
const minutos = (hora) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};
const horarioTexto = (intervalo) => intervalo ? intervalo.join("–") : "Fechado";

function lerCentavos(texto) {
  const valor = texto.trim().replace(/^(?:R\$\s*)/i, "");
  const padraoBR = /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/;
  const padraoSimples = /^\d+(?:[,.]\d{1,2})?$/;
  if (!padraoBR.test(valor) && !padraoSimples.test(valor)) return null;
  const normalizado = (padraoBR.test(valor) ? valor.replaceAll(".", "") : valor).replace(",", ".");
  const [inteiros, decimais = ""] = normalizado.split(".");
  const centavos = Number(inteiros) * 100 + Number(decimais.padEnd(2, "0"));
  return Number.isSafeInteger(centavos) ? centavos : null;
}

function limparDadosMensagem(texto) {
  return texto.replace(/\s+/g, " ").replace(/[~_*\x60]/g, "").trim();
}

class Armazenamento {
  static ler(chave, valorPadrao) {
    try { return JSON.parse(localStorage.getItem(chave)) ?? valorPadrao; } catch { return valorPadrao; }
  }

  static gravar(chave, valor) {
    try { localStorage.setItem(chave, JSON.stringify(valor)); } catch {}
  }

  static remover(chave) {
    try { localStorage.removeItem(chave); } catch {}
  }
}

class Notificador {
  constructor(container) { this.container = container; }

  mostrar(mensagem, tipo = "sucesso") {
    const toast = document.createElement("div");
    toast.className = `toast toast--${tipo}`;
    toast.textContent = mensagem;
    this.container.replaceChildren(toast);
    if (this.container.showPopover) {
      this.container.hidePopover();
      this.container.showPopover();
    }
    clearTimeout(this.tempo);
    this.tempo = setTimeout(() => {
      if (this.container.hidePopover) this.container.hidePopover();
      toast.remove();
    }, 3500);
  }
}

function normalizarOpcoes(item, opcoes) {
  opcoes ??= {};
  return {
    sabor: item.sabores?.includes(opcoes.sabor) ? opcoes.sabor : "",
    semCamarao: Boolean(item.camarao && opcoes.semCamarao),
    pimenta: item.pimenta && ["Sem pimenta", "Com pimenta", "Pimenta à parte"].includes(opcoes.pimenta) ? opcoes.pimenta : "",
    bebidas: (item.bebidas ?? []).map((_, i) => SABORES_COMBO.includes(opcoes.bebidas?.[i]) ? opcoes.bebidas[i] : ""),
    extras: adicionaisDoItem(item).filter((id) => opcoes.extras?.includes(id) && !(id === "camarao-pequena" && opcoes.semCamarao)),
    observacao: typeof opcoes.observacao === "string" ? opcoes.observacao.trim().slice(0, 120) : ""
  };
}

function opcoesCompletas(item, opcoes) {
  return (!item.sabores || opcoes.sabor) && opcoes.bebidas.every(Boolean);
}

function precoUnitario(item, opcoes) {
  return item.preco + opcoes.extras.reduce((soma, id) => soma + buscarItem(id).preco, 0);
}

function detalhesDaLinha(item, opcoes) {
  return [
    opcoes.sabor,
    opcoes.semCamarao && SEM_CAMARAO,
    opcoes.pimenta,
    ...opcoes.bebidas.map((sabor, i) => `${item.bebidas[i]}: ${sabor}`),
    ...opcoes.extras.map((id) => `Adicional: ${buscarItem(id).nome}`),
    opcoes.observacao && `Obs. do item: ${opcoes.observacao}`
  ].filter(Boolean);
}

class Carrinho {
  constructor() { this.substituir(Armazenamento.ler(CHAVES.carrinho, [])); }

  substituir(linhas) {
    this.linhas = new Map();
    if (Array.isArray(linhas)) {
      linhas.forEach((linha) => {
        const item = buscarItem(linha?.id);
        if (item && Number.isInteger(linha.quantidade) && linha.quantidade > 0) {
          this.alterar(item, linha.opcoes, linha.quantidade);
        }
      });
    }
  }

  chave(item, opcoes) { return JSON.stringify([item.id, opcoes]); }

  alterar(item, opcoes, variacao) {
    const normalizadas = normalizarOpcoes(item, opcoes);
    if (!opcoesCompletas(item, normalizadas)) return;
    const chave = this.chave(item, normalizadas);
    const quantidade = (this.linhas.get(chave)?.quantidade ?? 0) + variacao;
    if (quantidade > 0) this.linhas.set(chave, { id: item.id, opcoes: normalizadas, quantidade: Math.min(quantidade, 99) });
    else this.linhas.delete(chave);
  }

  itens() {
    return Array.from(this.linhas, ([chave, linha]) => {
      const item = buscarItem(linha.id);
      return { ...linha, chave, item, total: precoUnitario(item, linha.opcoes) * linha.quantidade };
    });
  }

  doItem(id) { return this.itens().filter((linha) => linha.id === id); }
  subtotal() { return this.itens().reduce((soma, linha) => soma + linha.total, 0); }
  unidades() { return this.itens().reduce((soma, linha) => soma + linha.quantidade, 0); }
  exportar() { return Array.from(this.linhas.values()); }
  salvar() { Armazenamento.gravar(CHAVES.carrinho, this.exportar()); }
}

class AplicativoCardapio {
  constructor() {
    this.notificador = new Notificador(campo("toasts"));
    this.carrinho = new Carrinho();
    this.tipoDoPedido = "delivery";
    this.categoria = "todos";
    this.linkGps = "";
    this.versaoGps = 0;
    this.tentativa = null;
    this.acaoConfirmada = null;
  }

  iniciar() {
    selecionarTodos("[data-config]").forEach((elemento) => {
      elemento.textContent = CONFIG_LOJA[elemento.dataset.config];
    });
    selecionarTodos("[data-minimo]").forEach((elemento) => { elemento.textContent = formatarMoeda(CONFIG_LOJA.pedidoMinimo); });
    selecionarTodos("[data-demo]").forEach((elemento) => { elemento.hidden = !CONFIG_LOJA.demonstracao; });
    document.title = `${CONFIG_LOJA.nome} | Cardápio digital`;
    selecionar('meta[name="description"]').content = CONFIG_LOJA.descricao;
    selecionar('meta[property="og:title"]').content = document.title;
    selecionar('meta[property="og:description"]').content = CONFIG_LOJA.descricao;
    campo("fotoCapa").src = urlImagem(CONFIG_LOJA.capa);
    if (CONFIG_LOJA.logo) this.carregarLogo();
    campo("botaoWhatsapp").href = linkWhatsapp(`Olá! Gostaria de falar com o atendimento de ${CONFIG_LOJA.nome}.`);
    const bairros = CONFIG_LOJA.bairros.map(({ nome, taxa }) =>
      `<option value="${escapar(nome)}">${escapar(nome)} · ${formatarMoeda(taxa)}</option>`);
    campo("campoBairro").innerHTML = `<option value="">Selecione o bairro</option>${bairros.join("")}`;
    campo("modalTaxas").innerHTML = CONFIG_LOJA.bairros.map(({ nome, taxa }) =>
      `<div><dt>${escapar(nome)}</dt><dd>${formatarMoeda(taxa)}</dd></div>`).join("");
    campo("modalHorarios").innerHTML = [1, 2, 3, 4, 5, 6, 0].map((indice) =>
      `<div><dt>${dias[indice]}</dt><dd>${horarioTexto(CONFIG_LOJA.horarios[indice])}</dd></div>`).join("");
    campo("pagamento").innerHTML = '<option value="">Selecione a forma de pagamento</option>' +
      Object.entries(CONFIG_LOJA.pagamento).map(([id, meio]) => `<option value="${id}">${escapar(meio.rotulo)}</option>`).join("");
    campo("bandeira").innerHTML = listaOpcoes(CONFIG_LOJA.pagamento.cartao.bandeiras, "Selecione a bandeira");
    campo("modalidade").innerHTML = listaOpcoes(CONFIG_LOJA.pagamento.cartao.modalidades, "Selecione a modalidade");
    campo("extras").innerHTML = SUGESTOES.map((id) => {
      const item = buscarItem(id);
      return `<button type="button" class="extra" data-extra="${id}">+ ${escapar(item.nome)} · ${formatarMoeda(item.preco)}</button>`;
    }).join("");
    campo("estrelas").innerHTML = [1, 2, 3, 4, 5].map((nota) =>
      `<button type="button" data-nota="${nota}" aria-label="${nota} ${nota === 1 ? "estrela" : "estrelas"}" aria-pressed="false">☆</button>`).join("");
    this.restaurarCliente();
    this.renderizarEnderecos();
    this.registrarEventos();
    this.renderizarCardapio();
    this.atualizarFormulario();
    this.renderizarCarrinho();
    this.atualizarStatus();
    this.atualizarAvaliacao();
    setInterval(() => this.atualizarStatus(), 30000);
  }

  carregarLogo() {
    const logo = campo("logoLoja");
    logo.addEventListener("load", () => {
      logo.hidden = false;
      selecionar(".marca__sinal").hidden = true;
    }, { once: true });
    logo.src = urlImagem(CONFIG_LOJA.logo);
    const icone = document.createElement("link");
    icone.rel = "icon";
    icone.href = logo.src;
    document.head.append(icone);
  }

  avaliarHorario() {
    const partes = Object.fromEntries(horarioLocal.formatToParts(new Date()).map(({ type, value }) => [type, value]));
    const hoje = diasEN.indexOf(partes.weekday);
    const agora = Number(partes.hour) * 60 + Number(partes.minute);
    const horario = CONFIG_LOJA.horarios[hoje];
    const aberta = horario && agora >= minutos(horario[0]) && agora < minutos(horario[1]);
    if (aberta) return { aberta, horario };
    for (let diferenca = 0; diferenca <= 7; diferenca += 1) {
      const dia = (hoje + diferenca) % 7;
      const proximo = CONFIG_LOJA.horarios[dia];
      if (!proximo || (diferenca === 0 && agora >= minutos(proximo[0]))) continue;
      const quando = diferenca === 0 ? "hoje" : diferenca === 1 ? "amanhã" : dias[dia].toLowerCase();
      return { aberta: false, horario, proximaAbertura: `${quando} às ${proximo[0]}` };
    }
    return { aberta: false, horario, proximaAbertura: "" };
  }

  atualizarStatus() {
    const estado = this.avaliarHorario();
    const status = campo("statusLoja");
    status.textContent = estado.aberta ? "Aberto agora" : "Fechado agora";
    status.classList.toggle("aberta", estado.aberta);
    campo("horarioHoje").textContent = estado.aberta ? `Hoje · ${horarioTexto(estado.horario)}`
      : estado.proximaAbertura ? `Abre ${estado.proximaAbertura}` : "Horário indisponível";
    const aviso = campo("avisoFechado");
    aviso.hidden = estado.aberta || CONFIG_LOJA.demonstracao;
    aviso.textContent = estado.proximaAbertura ? `Estamos fechados. Abrimos ${estado.proximaAbertura}.` : "Estamos fechados.";
    return estado.aberta;
  }

  renderizarCardapio() {
    const filtros = { todos: "Todos", ...CATEGORIAS };
    campo("categorias").innerHTML = Object.entries(filtros).map(([id, nome]) =>
      `<button type="button" data-categoria="${id}" aria-pressed="${id === this.categoria}">${escapar(nome)}</button>`).join("");
    campo("cardapio").innerHTML = Object.entries(CATEGORIAS).map(([categoria, nome]) => `
      <section class="categoria" data-secao="${categoria}" aria-labelledby="categoria-${categoria}">
        <h3 id="categoria-${categoria}">${escapar(nome)}</h3>
        <div class="grade">${CARDAPIO.filter((item) => item.categoria === categoria).map((item) => this.montarCartao(item)).join("")}</div>
      </section>`).join("");
    this.filtrarProdutos();
  }

  filtrarProdutos() {
    const termos = normalizar(campo("busca").value).split(/\s+/).filter(Boolean);
    selecionarTodos("[data-categoria]").forEach((botao) =>
      botao.setAttribute("aria-pressed", botao.dataset.categoria === this.categoria));
    selecionarTodos(".cartao").forEach((cartao) => {
      const item = buscarItem(cartao.dataset.id);
      const grupoBebida = ["refrigerantes", "sucos", "cervejas", "energeticos"].includes(item.categoria);
      const texto = normalizar([item.nome, item.descricao, CATEGORIAS[item.categoria], ...(item.sabores ?? []),
        grupoBebida ? "bebida bebidas geladas" : "", item.extras ? "adicionais extras" : ""].join(" "));
      cartao.hidden = (this.categoria !== "todos" && item.categoria !== this.categoria) ||
        !termos.every((termo) => texto.includes(termo));
    });
    selecionarTodos("[data-secao]").forEach((secao) => { secao.hidden = !selecionar(".cartao:not([hidden])", secao); });
    campo("semResultados").hidden = Boolean(selecionar(".categoria:not([hidden])"));
  }

  montarFoto(item, selo = false) {
    const foto = !selo && item.fotoDetalhe ? item.fotoDetalhe : item.foto;
    if (!foto) return "";
    return `<div class="foto${item.embalagem ? " foto--embalagem" : ""}"${item.foco ? ` data-foco="${item.foco}"` : ""}>
      <img src="${urlImagem(foto)}" alt="${escapar(item.nome)}" width="120" height="120" loading="lazy" decoding="async">
      ${selo ? `<b class="selo" data-selo="${item.id}" hidden></b>` : ""}
    </div>`;
  }

  montarCartao(item) {
    return `<article class="cartao${item.foto ? "" : " cartao--sem-foto"}" data-id="${item.id}">
      ${this.montarFoto(item, true)}
      <div class="cartao__corpo">
        <h4>${escapar(item.nome)}</h4><p class="cartao__descricao">${escapar(item.descricao)}</p>
        <div class="cartao__rodape"><b class="preco">${formatarMoeda(item.preco)}</b><div data-controle></div></div>
      </div>
    </article>`;
  }

  atualizarControlesDosCartoes() {
    selecionarTodos(".cartao").forEach((cartao) => {
      const item = buscarItem(cartao.dataset.id);
      const linhas = this.carrinho.doItem(item.id);
      const quantidade = linhas.reduce((soma, linha) => soma + linha.quantidade, 0);
      const controle = selecionar("[data-controle]", cartao);
      const focoAcao = controle.contains(document.activeElement)
        ? document.activeElement.matches("[data-diminuir]") ? "data-diminuir" : "data-adicionar" : "";
      controle.innerHTML = `<div class="qtd">
        ${linhas.length === 1 ? `<button type="button" data-diminuir="${escapar(linhas[0].chave)}" aria-label="Diminuir ${escapar(item.nome)}">−</button>` : ""}
        ${quantidade ? `<b>${quantidade}</b>` : ""}
        <button type="button" class="mais" data-adicionar="${item.id}" aria-label="${personalizado(item) ? "Personalizar" : "Adicionar"} ${escapar(item.nome)}">+</button>
      </div>`;
      if (focoAcao) (selecionar(`[${focoAcao}]`, controle) ?? selecionar("[data-adicionar]", controle)).focus({ preventScroll: true });
      const selo = selecionar("[data-selo]", cartao);
      if (selo) {
        selo.hidden = !quantidade;
        selo.textContent = `${quantidade}×`;
      }
    });
  }

  abrirProduto(item, origem, linha = null) {
    const opcoes = linha?.opcoes ?? normalizarOpcoes(item);
    this.produtoAberto = { item, origem, linha };
    campo("tituloProduto").textContent = linha ? "Editar produto" : "Personalizar produto";
    campo("acaoProduto").textContent = linha ? "Salvar item" : "Adicionar à sacola";
    campo("corpoProduto").innerHTML = `
      <div class="produto__resumo">${this.montarFoto(item)}<div><h3>${escapar(item.nome)}</h3><p class="suave">${escapar(item.descricao)}</p></div></div>
      <form id="formProduto">
        ${item.sabores ? `<label>${item.grupo ?? "Sabor"}<select name="sabor" aria-label="${item.grupo ?? "Sabor"}" required>${listaOpcoes(item.sabores, "Selecione uma opção")}</select></label>` : ""}
        ${item.camarao ? '<label class="check"><input type="checkbox" name="semCamarao"> Sem camarão na montagem</label>' : ""}
        ${item.pimenta ? '<label>Pimenta<select name="pimenta" aria-label="Pimenta"><option value="">À moda da casa</option><option>Sem pimenta</option><option>Com pimenta</option><option>Pimenta à parte</option></select></label>' : ""}
        ${(item.bebidas ?? []).map((rotulo) => `<label>${escapar(rotulo)}<select name="bebida" aria-label="${escapar(rotulo)}" required>${listaOpcoes(SABORES_COMBO, "Selecione o sabor")}</select></label>`).join("")}
        ${item.extras ? `<fieldset class="produto__opcoes"><legend>Adicionais por unidade</legend>${adicionaisDoItem(item).map((id) => {
          const extra = buscarItem(id);
          return `<label class="check"><input type="checkbox" name="extras" value="${id}"><span>${escapar(extra.nome)}</span><b>${formatarMoeda(extra.preco)}</b></label>`;
        }).join("")}</fieldset>` : ""}
        <label>Observações do item <small>(opcional)</small><textarea name="observacao" maxlength="120" rows="2"></textarea></label>
        <div class="qtd"><button type="button" data-produto-qtd="-1" aria-label="Diminuir quantidade">−</button>
          <b id="qtdProduto" role="status">${linha?.quantidade ?? 1}</b>
          <button type="button" class="mais" data-produto-qtd="1" aria-label="Aumentar quantidade">+</button></div>
      </form>`;
    const form = campo("formProduto");
    if (item.sabores) form.elements.sabor.value = opcoes.sabor;
    if (item.camarao) form.elements.semCamarao.checked = opcoes.semCamarao;
    if (item.pimenta) form.elements.pimenta.value = opcoes.pimenta;
    selecionarTodos("[name=bebida]", form).forEach((select, i) => { select.value = opcoes.bebidas[i]; });
    selecionarTodos("[name=extras]", form).forEach((input) => { input.checked = opcoes.extras.includes(input.value); });
    form.elements.observacao.value = opcoes.observacao;
    form.addEventListener("input", () => this.atualizarValorProduto());
    form.addEventListener("submit", (evento) => {
      evento.preventDefault();
      this.salvarProduto();
    });
    this.atualizarValorProduto();
    campo("produto").showModal();
  }

  opcoesDoProduto() {
    const dados = new FormData(campo("formProduto"));
    return normalizarOpcoes(this.produtoAberto.item, {
      sabor: dados.get("sabor"),
      semCamarao: dados.has("semCamarao"),
      pimenta: dados.get("pimenta"),
      bebidas: dados.getAll("bebida"),
      extras: dados.getAll("extras"),
      observacao: dados.get("observacao")
    });
  }

  atualizarValorProduto() {
    const quantidade = Number(campo("qtdProduto").textContent);
    const camarao = selecionar('[name="extras"][value="camarao-pequena"]', campo("formProduto"));
    if (camarao) {
      camarao.disabled = campo("formProduto").elements.semCamarao?.checked ?? false;
      if (camarao.disabled) camarao.checked = false;
    }
    campo("valorProduto").textContent = formatarMoeda(precoUnitario(this.produtoAberto.item, this.opcoesDoProduto()) * quantidade);
    selecionar('[data-produto-qtd="-1"]').disabled = quantidade <= 1;
    selecionar('[data-produto-qtd="1"]').disabled = quantidade >= 99;
  }

  salvarProduto() {
    const { item, origem, linha } = this.produtoAberto;
    const quantidade = Number(campo("qtdProduto").textContent);
    const opcoes = this.opcoesDoProduto();
    if (!opcoesCompletas(item, opcoes)) return;
    campo("produto").close();
    if (linha) {
      this.carrinho.alterar(item, linha.opcoes, -linha.quantidade);
      this.carrinho.alterar(item, opcoes, quantidade);
      this.carrinho.salvar();
      this.renderizarCarrinho();
      this.notificador.mostrar("Item atualizado.");
      return;
    }
    this.adicionar(item, opcoes, quantidade, origem);
  }

  adicionar(item, opcoes = {}, quantidade = 1, origem = null) {
    const foto = origem?.closest(".cartao")?.querySelector("img");
    this.carrinho.alterar(item, opcoes, quantidade);
    this.carrinho.salvar();
    this.renderizarCarrinho();
    this.animarSacola(foto);
    this.notificador.mostrar(`${item.nome} na sacola.`);
  }

  animarSacola(foto) {
    const sacola = campo("sacola");
    const pulsar = () => {
      sacola.classList.remove("pulo");
      requestAnimationFrame(() => sacola.classList.add("pulo"));
    };
    if (!foto?.complete || !foto.naturalWidth || campo("gaveta").open ||
        matchMedia("(prefers-reduced-motion: reduce)").matches || !foto.animate) {
      pulsar();
      return;
    }
    const saida = foto.getBoundingClientRect();
    const destino = sacola.getBoundingClientRect();
    const miniatura = foto.cloneNode();
    miniatura.className = "voo";
    miniatura.alt = "";
    miniatura.style.cssText = `left:${saida.left}px;top:${saida.top}px;width:${saida.width}px;height:${saida.height}px`;
    document.body.append(miniatura);
    const x = destino.left + destino.width / 2 - saida.left - saida.width / 2;
    const y = destino.top + destino.height / 2 - saida.top - saida.height / 2;
    const voo = miniatura.animate([
      { opacity: .9, transform: "translate(0, 0) scale(1)" },
      { opacity: .15, transform: `translate(${x}px, ${y}px) scale(.23)` }
    ], { duration: 330, easing: "ease-in-out" });
    voo.onfinish = () => { miniatura.remove(); pulsar(); };
    voo.oncancel = () => miniatura.remove();
  }

  alterarLinha(chave, variacao) {
    const linha = this.carrinho.linhas.get(chave);
    if (!linha) return;
    this.carrinho.alterar(buscarItem(linha.id), linha.opcoes, variacao);
    this.carrinho.salvar();
    this.renderizarCarrinho();
  }

  bairroEscolhido() { return CONFIG_LOJA.bairros.find(({ nome }) => nome === campo("campoBairro").value); }
  taxaDeEntrega() { return this.tipoDoPedido === "delivery" ? this.bairroEscolhido()?.taxa ?? 0 : 0; }
  total() { return this.carrinho.subtotal() + this.taxaDeEntrega(); }
  pagamentoEscolhido() { return campo("pagamento").value; }

  renderizarCarrinho() {
    const itens = this.carrinho.itens();
    const unidades = this.carrinho.unidades();
    const foco = document.activeElement;
    const acaoAnterior = foco?.closest("#listaCarrinho") && Object.keys(foco.dataset)[0];
    const chaveAnterior = acaoAnterior ? foco.dataset[acaoAnterior] : "";
    campo("barraCarrinho").hidden = !unidades;
    campo("contador").textContent = unidades;
    campo("textoItens").textContent = `${unidades} ${unidades === 1 ? "item" : "itens"}`;
    campo("carrinhoVazio").hidden = unidades > 0;
    campo("conteudoSacola").hidden = !unidades;
    campo("rodapeSacola").hidden = !unidades;
    campo("listaCarrinho").innerHTML = itens.map(({ chave, item, opcoes, quantidade, total }) => `
      <li class="linha">
        <div class="linha__nome">
          <b>${escapar(item.nome)}</b>
          ${detalhesDaLinha(item, opcoes).map((detalhe) => `<small>${escapar(detalhe)}</small>`).join("")}
          ${personalizado(item) ? `<button type="button" class="link" data-editar="${escapar(chave)}">Editar</button>` : ""}
        </div>
        <div class="qtd">
          <button type="button" data-carrinho-menos="${escapar(chave)}" aria-label="Diminuir quantidade de ${escapar(item.nome)}">−</button>
          <b>${quantidade}</b>
          <button type="button" data-carrinho-mais="${escapar(chave)}" aria-label="Aumentar quantidade de ${escapar(item.nome)}" ${quantidade >= 99 ? "disabled" : ""}>+</button>
        </div>
        <b class="linha__total">${formatarMoeda(total)}</b>
        <button type="button" class="linha__remover" data-remover="${escapar(chave)}" aria-label="Remover ${escapar(item.nome)}">×</button>
      </li>`).join("");
    if (acaoAnterior) {
      const botao = selecionarTodos("#listaCarrinho button").find((elemento) =>
        elemento.dataset[acaoAnterior] === chaveAnterior && !elemento.disabled);
      (botao ?? selecionar("#gaveta .fechar")).focus({ preventScroll: true });
    }
    this.atualizarTotais();
    this.atualizarControlesDosCartoes();
    campo("bannerRepetir").hidden = unidades > 0 || !Armazenamento.ler(CHAVES.ultimoPedido, null);
    this.atualizarLinkPedido();
  }

  atualizarTotais() {
    const entrega = this.tipoDoPedido === "delivery";
    const subtotal = this.carrinho.subtotal();
    const total = this.total();
    const valorDoTroco = lerCentavos(campo("campoTroco").value);
    campo("subtotal").textContent = campo("totalBarra").textContent = formatarMoeda(subtotal);
    campo("taxaEntrega").textContent = !entrega ? "Sem taxa" : this.bairroEscolhido()
      ? formatarMoeda(this.taxaDeEntrega()) : "Escolha o bairro";
    campo("total").textContent = formatarMoeda(total);
    campo("rotuloTotal").textContent = entrega && !this.bairroEscolhido() ? "Total parcial" : "Total";
    campo("avisoMinimo").hidden = subtotal === 0 || subtotal >= CONFIG_LOJA.pedidoMinimo;
    if (campo("semTroco").checked) campo("resultadoTroco").textContent = "Pagamento em valor exato.";
    else if (!campo("campoTroco").value.trim()) campo("resultadoTroco").textContent = "";
    else if (valorDoTroco === null) campo("resultadoTroco").textContent = "Digite um valor válido.";
    else if (entrega && !this.bairroEscolhido()) campo("resultadoTroco").textContent = "Escolha o bairro para calcular o troco.";
    else if (valorDoTroco < total) campo("resultadoTroco").textContent = `O valor deve ser igual ou maior que ${formatarMoeda(total)}.`;
    else campo("resultadoTroco").textContent = `Troco de ${formatarMoeda(valorDoTroco - total)}.`;
  }

  atualizarFormulario() {
    const entrega = this.tipoDoPedido === "delivery";
    const pagamento = this.pagamentoEscolhido();
    selecionarTodos("[data-tipo]").forEach((botao) => botao.setAttribute("aria-pressed", botao.dataset.tipo === this.tipoDoPedido));
    campo("blocoEntrega").hidden = !entrega;
    campo("avisoRetirada").hidden = entrega;
    campo("blocoPix").hidden = pagamento !== "pix";
    campo("blocoCartao").hidden = pagamento !== "cartao";
    campo("blocoTroco").hidden = pagamento !== "dinheiro";
    campo("campoTroco").disabled = campo("semTroco").checked;
    const chave = CONFIG_LOJA.pagamento.pix.chave;
    campo("textoPix").textContent = chave ? `Chave Pix: ${chave}` : `Pix na maquininha no momento da ${entrega ? "entrega" : "retirada"}.`;
    campo("botaoCopiarPix").hidden = !chave;
    selecionarTodos(".invalido").filter((elemento) => elemento.closest("[hidden]"))
      .forEach((elemento) => this.limparErro(elemento));
    this.atualizarTotais();
  }

  restaurarCliente() {
    const salvo = Armazenamento.ler(CHAVES.cliente, {});
    CAMPOS_CLIENTE.forEach((id) => {
      if (typeof salvo[id] === "string") campo(id).value = salvo[id];
    });
    this.tipoDoPedido = salvo.tipo === "retirada" ? "retirada" : "delivery";
    campo("semTroco").checked = salvo.semTroco === true;
  }

  salvarCliente() {
    const campos = Object.fromEntries(CAMPOS_CLIENTE.map((id) => [id, textoCampo(id)]));
    Armazenamento.gravar(CHAVES.cliente, {
      ...campos,
      tipo: this.tipoDoPedido,
      semTroco: campo("semTroco").checked
    });
  }

  limparDados() {
    Armazenamento.remover(CHAVES.cliente);
    Armazenamento.remover(CHAVES.enderecos);
    CAMPOS_CLIENTE.forEach((id) => { campo(id).value = ""; });
    campo("semTroco").checked = false;
    this.tipoDoPedido = "delivery";
    this.tentativa = null;
    this.limparGps();
    this.limparErros();
    this.renderizarEnderecos();
    this.atualizarFormulario();
    this.atualizarLinkPedido();
    this.notificador.mostrar("Dados salvos apagados.");
  }

  repetirUltimoPedido() {
    const ultimo = Armazenamento.ler(CHAVES.ultimoPedido, null);
    if (!ultimo) return;
    this.carrinho.substituir(ultimo.linhas);
    this.carrinho.salvar();
    this.tipoDoPedido = ultimo.tipo === "retirada" ? "retirada" : "delivery";
    campo("campoObservacao").value = ultimo.observacao ?? "";
    this.atualizarFormulario();
    this.renderizarCarrinho();
    this.salvarCliente();
    campo("gaveta").showModal();
    this.notificador.mostrar("Itens recuperados. Confira os dados do pedido.");
  }

  renderizarEnderecos() {
    const enderecos = Armazenamento.ler(CHAVES.enderecos, []);
    campo("blocoEnderecos").hidden = !enderecos.length;
    campo("listaEnderecos").innerHTML = enderecos.map((endereco, indice) => `
      <li class="endereco">
        <button type="button" data-endereco="${indice}"><b>${escapar(endereco.campoRua)}, ${escapar(endereco.campoNumero)}</b>
        <small>${escapar(endereco.campoBairro)}${endereco.campoReferencia ? ` · ${escapar(endereco.campoReferencia)}` : ""}</small></button>
        <button type="button" data-excluir-endereco="${indice}" aria-label="Excluir endereço salvo">×</button>
      </li>`).join("");
  }

  salvarEndereco() {
    const endereco = Object.fromEntries(CAMPOS_ENDERECO.map((id) => [id, textoCampo(id)]));
    const outros = Armazenamento.ler(CHAVES.enderecos, []).filter((salvo) =>
      !(salvo.campoBairro === endereco.campoBairro && salvo.campoNumero === endereco.campoNumero &&
        normalizar(salvo.campoRua ?? "") === normalizar(endereco.campoRua)));
    Armazenamento.gravar(CHAVES.enderecos, [endereco, ...outros].slice(0, 5));
    this.renderizarEnderecos();
  }

  usarEndereco(indice) {
    const endereco = Armazenamento.ler(CHAVES.enderecos, [])[indice];
    if (!endereco) return;
    CAMPOS_ENDERECO.forEach((id) => {
      campo(id).value = endereco[id] ?? "";
      this.limparErro(campo(id));
    });
    this.limparGps();
    this.atualizarFormulario();
    this.salvarCliente();
    this.atualizarLinkPedido();
    this.notificador.mostrar("Endereço preenchido.");
  }

  excluirEndereco(indice) {
    const enderecos = Armazenamento.ler(CHAVES.enderecos, []).filter((_, posicao) => indice !== posicao);
    Armazenamento.gravar(CHAVES.enderecos, enderecos);
    this.renderizarEnderecos();
    campo("campoBairro").focus({ preventScroll: true });
    this.notificador.mostrar("Endereço removido.");
  }

  limparGps() {
    this.versaoGps += 1;
    this.linkGps = "";
    campo("resultadoGps").textContent = "Opcional para facilitar a entrega.";
    campo("botaoGps").textContent = "Usar minha localização (GPS)";
    campo("botaoGps").disabled = false;
  }

  capturarGps() {
    if (!navigator.geolocation) {
      this.notificador.mostrar("GPS indisponível. Preencha o endereço manualmente.", "erro");
      return;
    }
    const versao = ++this.versaoGps;
    const botao = campo("botaoGps");
    botao.disabled = true;
    botao.textContent = "Obtendo localização…";
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (versao !== this.versaoGps) return;
      this.linkGps = `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`;
      const link = document.createElement("a");
      link.href = this.linkGps;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Conferir no mapa";
      campo("resultadoGps").replaceChildren("Localização capturada. ", link);
      botao.textContent = "Atualizar minha localização";
      botao.disabled = false;
      this.atualizarLinkPedido();
      this.notificador.mostrar("Localização capturada.");
    }, () => {
      if (versao !== this.versaoGps) return;
      botao.textContent = this.linkGps ? "Atualizar minha localização" : "Usar minha localização (GPS)";
      botao.disabled = false;
      this.notificador.mostrar("Não foi possível acessar o GPS. Você pode preencher o endereço manualmente.", "erro");
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }

  async copiarChavePix() {
    if (!CONFIG_LOJA.pagamento.pix.chave) return;
    try {
      await navigator.clipboard.writeText(CONFIG_LOJA.pagamento.pix.chave);
      this.notificador.mostrar("Chave Pix copiada.");
    } catch {
      this.notificador.mostrar("Selecione e copie a chave Pix manualmente.", "erro");
    }
  }

  formatarTelefone(input) {
    let digitos = input.value.replace(/\D/g, "");
    if (digitos.length > 11 && digitos.startsWith("55")) digitos = digitos.slice(2);
    digitos = digitos.slice(0, 11);
    if (digitos.length < 3) {
      input.value = digitos;
      return;
    }
    const divisao = digitos.length > 10 ? 7 : 6;
    input.value = `(${digitos.slice(0, 2)}) ${digitos.slice(2, divisao)}${digitos.length > divisao ? "-" + digitos.slice(divisao) : ""}`;
  }

  atualizarAvaliacao() {
    const nota = Armazenamento.ler(CHAVES.avaliacao, 0);
    campo("notaLoja").textContent = nota ? `${nota.toFixed(1).replace(".", ",")} de 5` : "Avaliação";
    campo("contagemNotas").textContent = nota ? "Sua avaliação neste navegador" : "Avalie o atendimento";
    campo("avaliacaoStatus").textContent = nota
      ? `Obrigado pelo retorno! Você avaliou com ${nota} ${nota === 1 ? "estrela" : "estrelas"}.`
      : "Sua avaliação fica salva neste navegador.";
    selecionarTodos("[data-nota]").forEach((botao) => {
      const valor = Number(botao.dataset.nota);
      botao.textContent = valor <= nota ? "★" : "☆";
      botao.setAttribute("aria-pressed", valor === nota);
    });
  }

  limparErro(elemento) {
    elemento.classList.remove("invalido");
    elemento.removeAttribute("aria-invalid");
  }

  limparErros() { selecionarTodos(".invalido").forEach((elemento) => this.limparErro(elemento)); }

  validar() {
    const vazio = (id) => !textoCampo(id);
    if (!this.carrinho.unidades()) return ["Adicione um produto à sacola.", "carrinhoVazio"];
    if (this.carrinho.subtotal() < CONFIG_LOJA.pedidoMinimo) return [
      `Adicione produtos até atingir o mínimo de ${formatarMoeda(CONFIG_LOJA.pedidoMinimo)}.`, "avisoMinimo"
    ];
    if (vazio("campoNome")) return ["Informe seu nome.", "campoNome"];
    if (!/^\d{10,11}$/.test(campo("campoCelular").value.replace(/\D/g, ""))) return ["Informe um celular com DDD.", "campoCelular"];
    if (this.tipoDoPedido === "delivery") {
      if (!this.bairroEscolhido()) return ["Selecione um bairro atendido.", "campoBairro"];
      if (vazio("campoRua")) return ["Informe a rua.", "campoRua"];
      if (vazio("campoNumero")) return ["Informe o número ou digite s/n.", "campoNumero"];
    }
    const pagamento = this.pagamentoEscolhido();
    if (!pagamento) return ["Escolha a forma de pagamento.", "pagamento"];
    if (pagamento === "cartao") {
      if (vazio("bandeira")) return ["Selecione a bandeira do cartão.", "bandeira"];
      if (vazio("modalidade")) return ["Selecione crédito ou débito.", "modalidade"];
    }
    if (pagamento === "dinheiro" && !campo("semTroco").checked) {
      const valor = lerCentavos(campo("campoTroco").value);
      if (valor === null || valor < this.total()) return ["Informe um valor suficiente ou marque pagamento em valor exato.", "campoTroco"];
    }
    return null;
  }

  montarMensagem() {
    const texto = (id) => limparDadosMensagem(textoCampo(id));
    const titulo = CONFIG_LOJA.demonstracao ? "PEDIDO DEMONSTRATIVO" : "PEDIDO";
    const apelido = texto("campoApelido");
    const linhas = [
      `*${titulo} · ${CONFIG_LOJA.nome.toUpperCase()}*`,
      `Cliente: ${texto("campoNome")}${apelido ? ` (${apelido})` : ""}`,
      `Celular: ${texto("campoCelular")}`
    ];
    if (this.tipoDoPedido === "delivery") {
      linhas.push(`Entrega: ${texto("campoBairro")}`, `Endereço: ${texto("campoRua")}, ${texto("campoNumero")}`);
      if (texto("campoReferencia")) linhas.push(`Referência: ${texto("campoReferencia")}`);
      if (this.linkGps) linhas.push(`GPS: ${this.linkGps}`);
    } else {
      linhas.push(`Retirada: ${CONFIG_LOJA.enderecoRetirada}`);
    }
    linhas.push("", "*Itens*");
    this.carrinho.itens().forEach(({ item, opcoes, quantidade, total }) => {
      linhas.push(`- ${quantidade}× ${item.nome} · ${formatarMoeda(total)}`);
      detalhesDaLinha(item, opcoes).forEach((detalhe) => linhas.push(`  ${limparDadosMensagem(detalhe)}`));
    });
    const pagamento = this.pagamentoEscolhido();
    let forma = CONFIG_LOJA.pagamento[pagamento]?.rotulo ?? "";
    if (pagamento === "cartao") forma += ` · ${texto("bandeira")} · ${texto("modalidade")}`;
    if (pagamento === "dinheiro") {
      const valor = lerCentavos(campo("campoTroco").value);
      forma += campo("semTroco").checked ? " · valor exato"
        : ` · paga com ${formatarMoeda(valor)} · troco de ${formatarMoeda(valor - this.total())}`;
    }
    linhas.push(
      "",
      `Subtotal: ${formatarMoeda(this.carrinho.subtotal())}`,
      `Taxa de entrega: ${formatarMoeda(this.taxaDeEntrega())}`,
      `*Total: ${formatarMoeda(this.total())}*`,
      `Pagamento: ${forma}`
    );
    if (texto("campoObservacao")) linhas.push(`Observações: ${texto("campoObservacao")}`);
    if (CONFIG_LOJA.demonstracao) linhas.push("", "Mensagem de demonstração. Sem cobrança.");
    return linhas.join("\n");
  }

  atualizarLinkPedido() {
    campo("envioAberto").hidden = !this.tentativa || this.tentativa.mensagem !== this.montarMensagem();
  }

  lembrarUltimoPedido() {
    this.salvarCliente();
    if (this.tipoDoPedido === "delivery") this.salvarEndereco();
    Armazenamento.gravar(CHAVES.ultimoPedido, {
      linhas: this.carrinho.exportar(),
      tipo: this.tipoDoPedido,
      observacao: textoCampo("campoObservacao")
    });
  }

  finalizar() {
    this.limparErros();
    const aberta = this.atualizarStatus();
    if (!aberta && !CONFIG_LOJA.demonstracao) {
      this.notificador.mostrar(campo("avisoFechado").textContent, "erro");
      return;
    }
    const erro = this.validar();
    if (erro) {
      const elemento = campo(erro[1]);
      if (elemento.matches("input, select, textarea")) {
        elemento.classList.add("invalido");
        elemento.setAttribute("aria-invalid", "true");
        elemento.focus({ preventScroll: true });
      }
      elemento.scrollIntoView({ block: "nearest" });
      this.notificador.mostrar(erro[0], "erro");
      return;
    }
    const mensagem = this.montarMensagem();
    if (this.tentativa?.mensagem !== mensagem) {
      const id = (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)).slice(0, 8).toUpperCase();
      this.tentativa = { mensagem, url: linkWhatsapp(`${mensagem}\nCódigo: ${id}`) };
    }
    campo("linkPedido").href = this.tentativa.url;
    this.atualizarLinkPedido();
    const janela = window.open("about:blank", "_blank");
    if (!janela) {
      campo("linkPedido").focus();
      this.notificador.mostrar("Use o link para abrir a mensagem no WhatsApp.", "info");
      return;
    }
    janela.opener = null;
    janela.location.href = this.tentativa.url;
    this.lembrarUltimoPedido();
    this.notificador.mostrar("Mensagem pronta. Confirme o envio no WhatsApp.", "info");
  }

  confirmarAcao(titulo, texto, acao) {
    campo("tituloConfirmacao").textContent = titulo;
    campo("textoConfirmacao").textContent = texto;
    this.acaoConfirmada = acao;
    campo("confirmacao").showModal();
  }

  esvaziarCarrinho() {
    this.carrinho.substituir([]);
    this.carrinho.salvar();
    campo("campoObservacao").value = "";
    this.tentativa = null;
    this.salvarCliente();
    this.renderizarCarrinho();
    selecionar("#gaveta .fechar").focus({ preventScroll: true });
    this.notificador.mostrar("Sacola esvaziada.");
  }

  registrarEventos() {
    document.addEventListener("click", (evento) => {
      if (evento.target.matches("dialog")) {
        const { left, right, top, bottom } = evento.target.getBoundingClientRect();
        if (evento.clientX < left || evento.clientX > right || evento.clientY < top || evento.clientY > bottom) evento.target.close();
      }
      const botao = evento.target.closest("button");
      if (!botao) return;
      const acao = botao.dataset;
      if (botao.hasAttribute("data-fechar")) botao.closest("dialog").close();
      if (botao.hasAttribute("data-abrir")) campo("gaveta").showModal();
      if (botao.hasAttribute("data-info")) campo("info").showModal();
      if (acao.categoria) { this.categoria = acao.categoria; this.filtrarProdutos(); }
      if (acao.adicionar) {
        const item = buscarItem(acao.adicionar);
        if (personalizado(item)) this.abrirProduto(item, botao);
        else this.adicionar(item, {}, 1, botao);
      }
      if (acao.diminuir) this.alterarLinha(acao.diminuir, -1);
      if (acao.extra) this.adicionar(buscarItem(acao.extra));
      if (acao.carrinhoMais) this.alterarLinha(acao.carrinhoMais, 1);
      if (acao.carrinhoMenos) this.alterarLinha(acao.carrinhoMenos, -1);
      if (acao.remover) this.alterarLinha(acao.remover, -this.carrinho.linhas.get(acao.remover).quantidade);
      if (acao.editar) {
        const linha = this.carrinho.linhas.get(acao.editar);
        this.abrirProduto(buscarItem(linha.id), botao, linha);
      }
      if (acao.produtoQtd) {
        const quantidade = Number(campo("qtdProduto").textContent) + Number(acao.produtoQtd);
        campo("qtdProduto").textContent = Math.min(99, Math.max(1, quantidade));
        this.atualizarValorProduto();
      }
      if (acao.tipo) {
        this.tipoDoPedido = acao.tipo;
        this.atualizarFormulario();
        this.salvarCliente();
        this.atualizarLinkPedido();
      }
      if (acao.endereco !== undefined) this.usarEndereco(Number(acao.endereco));
      if (acao.excluirEndereco !== undefined) this.excluirEndereco(Number(acao.excluirEndereco));
      if (acao.nota) {
        Armazenamento.gravar(CHAVES.avaliacao, Number(acao.nota));
        this.atualizarAvaliacao();
      }
    });
    campo("busca").addEventListener("input", () => this.filtrarProdutos());
    const formulario = campo("formularioPedido");
    formulario.addEventListener("input", (evento) => {
      const elemento = evento.target;
      if (elemento.id === "campoCelular") this.formatarTelefone(elemento);
      if (CAMPOS_ENDERECO.slice(0, 3).includes(elemento.id)) this.limparGps();
      this.limparErro(elemento);
      this.atualizarFormulario();
      this.salvarCliente();
      this.atualizarLinkPedido();
    });
    formulario.addEventListener("submit", (evento) => { evento.preventDefault(); this.finalizar(); });
    campo("botaoRepetir").addEventListener("click", () => this.repetirUltimoPedido());
    campo("botaoGps").addEventListener("click", () => this.capturarGps());
    campo("botaoCopiarPix").addEventListener("click", () => this.copiarChavePix());
    campo("linkPedido").addEventListener("click", () => this.lembrarUltimoPedido());
    campo("botaoLimparDados").addEventListener("click", () => this.confirmarAcao(
      "Limpar dados salvos?", "Seus dados de contato e endereços salvos serão apagados deste navegador.", () => this.limparDados()
    ));
    campo("botaoEsvaziar").addEventListener("click", () => this.confirmarAcao(
      "Esvaziar a sacola?", "Todos os produtos sairão da sacola.", () => this.esvaziarCarrinho()
    ));
    campo("novoPedido").addEventListener("click", () => {
      this.esvaziarCarrinho();
      campo("gaveta").close();
    });
    campo("confirmar").addEventListener("click", () => {
      campo("confirmacao").close();
      this.acaoConfirmada?.();
      this.acaoConfirmada = null;
    });
    document.addEventListener("error", (evento) => {
      const foto = evento.target.closest?.(".foto");
      if (!foto) return;
      foto.hidden = true;
      foto.closest(".cartao")?.classList.add("cartao--sem-foto");
    }, true);
    window.addEventListener("storage", (evento) => {
      if (evento.key === CHAVES.carrinho) {
        this.carrinho.substituir(Armazenamento.ler(CHAVES.carrinho, []));
        this.renderizarCarrinho();
      }
      if (evento.key === CHAVES.enderecos) this.renderizarEnderecos();
      if (evento.key === CHAVES.avaliacao) this.atualizarAvaliacao();
    });
  }
}

new AplicativoCardapio().iniciar();
