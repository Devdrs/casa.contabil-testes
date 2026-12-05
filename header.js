
/* ==========================================================
   CASA CONTABIL
   ARQUIVO: header.js
   VERSAO: 3.1.0

   NAVEGACAO COMPARTILHADA
   MENU RESPONSIVO
   SINCRONIZACAO DO CARRINHO
   ACESSIBILIDADE

   DEPENDENCIAS:
   config.js (opcional)
   header.css

   INTEGRACOES FUTURAS:
   auth.js
   cliente.html
   admin.html
   documentos.html

   Este arquivo nao autentica usuarios,
   nao autoriza pagamentos e nao concede
   permissoes administrativas.
   ========================================================== */

"use strict";

(function () {

    /* ======================================================
       01. CONFIGURACOES
       ====================================================== */

    const VERSAO = "3.1.0";

    const CHAVE_PADRAO = "cc_carrinho_v2";

    const LIMITE_DESKTOP = 1200;

    const EVENTO_CARRINHO =
        "cc:carrinho-atualizado";

    const SELETOR_CONTADORES =
        "[data-cart-count], #quantidade-carrinho";

    const LIMITE_REGISTRO = 1048576;

    let iniciado = false;


    /* ======================================================
       02. PROTECAO CONTRA DUPLICIDADE
       ====================================================== */

    if (window.CCHeader) {
        return;
    }


    /* ======================================================
       03. CONFIGURACAO CENTRAL
       ====================================================== */

    function obterChaveCarrinho() {

        const chave =
            window.CC_CONFIG
                ?.armazenamento
                ?.carrinho;

        if (
            typeof chave === "string" &&
            chave.trim().length > 0 &&
            chave.length <= 128
        ) {

            return chave;

        }

        return CHAVE_PADRAO;

    }


    /* ======================================================
       04. LEITURA SEGURA DO ARMAZENAMENTO

       O header trabalha somente com leitura.

       Nao altera precos.
       Nao remove produtos.
       Nao modifica o carrinho.
       Nao grava dados pessoais.
       ====================================================== */

    function lerArmazenamento(tipo, chave) {

        try {

            const armazenamento = window[tipo];

            return armazenamento.getItem(chave);

        } catch {

            return null;

        }

    }


    /* ======================================================
       05. INTERPRETAR REGISTRO DO CARRINHO
       ====================================================== */

    function interpretarRegistro(registro) {

        if (
            typeof registro !== "string" ||
            registro.length === 0 ||
            registro.length > LIMITE_REGISTRO
        ) {

            return null;

        }

        try {

            const dados = JSON.parse(registro);

            if (Array.isArray(dados)) {

                return dados;

            }

            if (
                dados &&
                typeof dados === "object" &&
                Array.isArray(dados.itens)
            ) {

                return dados.itens;

            }

            return null;

        } catch {

            return null;

        }

    }


    /* ======================================================
       06. CONSULTAR CARRINHO

       Prioridade:

       1. localStorage
       2. sessionStorage, quando nao existir
          registro no localStorage.

       Um carrinho vazio valido nao deve
       recuperar uma selecao antiga da sessao.
       ====================================================== */

    function consultarCarrinho() {

        const chave = obterChaveCarrinho();

        const registroLocal =
            lerArmazenamento(
                "localStorage",
                chave
            );

        if (registroLocal !== null) {

            return (
                interpretarRegistro(registroLocal)
                ?? []
            );

        }

        const registroSessao =
            lerArmazenamento(
                "sessionStorage",
                chave
            );

        return (
            interpretarRegistro(registroSessao)
            ?? []
        );

    }


    /* ======================================================
       07. VALIDAR ITEM PARA CONTAGEM

       Esta validacao serve exclusivamente
       para o contador visual.

       A validacao comercial e financeira
       permanece sob responsabilidade
       do servidor.
       ====================================================== */

    function itemValido(item) {

        if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item)
        ) {

            return false;

        }

        if (
            typeof item.codigo !== "string" ||
            item.codigo.length === 0 ||
            item.codigo.length > 100
        ) {

            return false;

        }

        if (
            !/^[a-zA-Z0-9_-]+$/.test(item.codigo)
        ) {

            return false;

        }

        if (item.ativo === false) {

            return false;

        }

        if (
            item.quantidade !== undefined &&
            item.quantidade !== 1
        ) {

            return false;

        }

        return true;

    }


    /* ======================================================
       08. QUANTIDADE DE SERVICOS

       Cada codigo representa um servico.

       Registros duplicados nao aumentam
       artificialmente o contador.

       O contador nao representa quantidade
       de pagamentos ou contratos.
       ====================================================== */

    function obterQuantidadeCarrinho() {

        const itens = consultarCarrinho();

        const codigos = new Set();

        for (const item of itens) {

            if (!itemValido(item)) {

                continue;

            }

            codigos.add(item.codigo);

        }

        return codigos.size;

    }


    /* ======================================================
       09. DESCRICAO ACESSIVEL
       ====================================================== */

    function obterDescricaoCarrinho(quantidade) {

        if (quantidade === 0) {

            return "Carrinho vazio";

        }

        if (quantidade === 1) {

            return "1 serviço no carrinho";

        }

        return `${quantidade} serviços no carrinho`;

    }


    /* ======================================================
       10. ATUALIZAR CONTADORES

       Compativel com:

       data-cart-count
       quantidade-carrinho

       Nenhum HTML recebido do armazenamento
       sera inserido na pagina.
       ====================================================== */

    function atualizarCarrinho() {

        const quantidade =
            obterQuantidadeCarrinho();

        const descricao =
            obterDescricaoCarrinho(quantidade);

        const contadores =
            document.querySelectorAll(
                SELETOR_CONTADORES
            );

        contadores.forEach(elemento => {

            const texto = String(quantidade);

            if (elemento.textContent !== texto) {

                elemento.textContent = texto;

            }

            elemento.hidden = quantidade === 0;

            elemento.setAttribute(
                "aria-label",
                descricao
            );

            elemento.setAttribute(
                "aria-live",
                "polite"
            );

            elemento.setAttribute(
                "aria-atomic",
                "true"
            );

            const link = elemento.closest("a");

            if (link) {

                link.setAttribute(
                    "aria-label",
                    `Meu carrinho — ${descricao}`
                );

            }

        });

        return quantidade;

    }


    /* ======================================================
       11. IDENTIFICAR TELA MOBILE
       ====================================================== */

    function telaMobile() {

        return window.matchMedia(
            `(max-width: ${LIMITE_DESKTOP}px)`
        ).matches;

    }


    /* ======================================================
       12. MENU RESPONSIVO
       ====================================================== */

    function iniciarMenu() {

        const botao =
            document.getElementById("navToggle");

        const menu =
            document.getElementById("main-nav");

        if (!botao || !menu) {

            return;

        }

        if (
            botao.dataset.ccHeaderIniciado === "true"
        ) {

            return;

        }

        botao.dataset.ccHeaderIniciado = "true";


        /* --------------------------------------------------
           Estado centralizado do menu
           -------------------------------------------------- */

        function definirEstado(
            aberto,
            devolverFoco = false
        ) {

            const deveAbrir =
                Boolean(aberto) && telaMobile();

            menu.classList.toggle(
                "is-open",
                deveAbrir
            );

            botao.setAttribute(
                "aria-expanded",
                String(deveAbrir)
            );

            botao.setAttribute(
                "aria-controls",
                menu.id
            );

            botao.setAttribute(
                "aria-label",
                deveAbrir
                    ? "Fechar menu de navegação"
                    : "Abrir menu de navegação"
            );

            if (telaMobile()) {

                menu.toggleAttribute(
                    "inert",
                    !deveAbrir
                );

            } else {

                menu.removeAttribute("inert");

            }

            if (
                devolverFoco &&
                telaMobile()
            ) {

                botao.focus();

            }

        }


        /* --------------------------------------------------
           Consultar estado atual
           -------------------------------------------------- */

        function menuAberto() {

            return menu.classList.contains(
                "is-open"
            );

        }


        /* --------------------------------------------------
           Abrir e fechar pelo botao
           -------------------------------------------------- */

        botao.addEventListener("click", () => {

            definirEstado(!menuAberto());

        });


        /* --------------------------------------------------
           Fechar ao selecionar uma pagina

           Delegacao de eventos permite
           adicionar novos links futuramente.
           -------------------------------------------------- */

        menu.addEventListener("click", evento => {

            if (!(evento.target instanceof Element)) {

                return;

            }

            const link =
                evento.target.closest("a[href]");

            if (
                link &&
                menu.contains(link) &&
                telaMobile()
            ) {

                definirEstado(
                    false,
                    menu.contains(document.activeElement)
                );

            }

        });


        /* --------------------------------------------------
           Fechar com a tecla Escape
           -------------------------------------------------- */

        document.addEventListener(
            "keydown",
            evento => {

                if (
                    evento.key === "Escape" &&
                    menuAberto()
                ) {

                    evento.preventDefault();

                    definirEstado(false, true);

                }

            }
        );


        /* --------------------------------------------------
           Fechar ao clicar fora do menu
           -------------------------------------------------- */

        document.addEventListener(
            "click",
            evento => {

                if (!menuAberto()) {

                    return;

                }

                if (!(evento.target instanceof Node)) {

                    return;

                }

                const clicouNoMenu =
                    menu.contains(evento.target);

                const clicouNoBotao =
                    botao.contains(evento.target);

                if (
                    !clicouNoMenu &&
                    !clicouNoBotao
                ) {

                    definirEstado(
                        false,
                        menu.contains(document.activeElement)
                    );

                }

            }
        );


        /* --------------------------------------------------
           Fechar quando o foco sair do menu
           -------------------------------------------------- */

        document.addEventListener(
            "focusin",
            evento => {

                if (
                    !telaMobile() ||
                    !menuAberto()
                ) {

                    return;

                }

                if (!(evento.target instanceof Node)) {

                    return;

                }

                if (
                    !menu.contains(evento.target) &&
                    !botao.contains(evento.target)
                ) {

                    definirEstado(false);

                }

            }
        );


        /* --------------------------------------------------
           Alteracao do tamanho da tela

           Executar somente quando mudar
           entre desktop e mobile.
           -------------------------------------------------- */

        const consultaTela = window.matchMedia(
            `(max-width: ${LIMITE_DESKTOP}px)`
        );

        function ajustarTela() {

            const focoNoMenu =
                menu.contains(document.activeElement);

            definirEstado(
                false,
                consultaTela.matches && focoNoMenu
            );

        }

        if (
            typeof consultaTela.addEventListener
                === "function"
        ) {

            consultaTela.addEventListener(
                "change",
                ajustarTela
            );

        } else if (
            typeof consultaTela.addListener
                === "function"
        ) {

            consultaTela.addListener(
                ajustarTela
            );

        }


        /* --------------------------------------------------
           Retorno pelo historico do navegador
           -------------------------------------------------- */

        window.addEventListener(
            "pageshow",
            () => {

                definirEstado(false);

            }
        );


        /* --------------------------------------------------
           Estado inicial
           -------------------------------------------------- */

        definirEstado(false);

    }


    /* ======================================================
       13. SINCRONIZACAO ENTRE ABAS

       O evento storage e disparado quando
       outra aba altera o armazenamento.

       Ignorar alteracoes sem relacao
       com o carrinho.
       ====================================================== */

    function tratarAlteracaoArmazenamento(evento) {

        const chave = obterChaveCarrinho();

        if (
            evento.key === null ||
            evento.key === chave
        ) {

            atualizarCarrinho();

        }

    }


    /* ======================================================
       14. SINCRONIZACAO NA MESMA PAGINA

       atendimento.js e checkout.js poderao
       comunicar alteracoes utilizando:

       window.dispatchEvent(
           new CustomEvent(
               "cc:carrinho-atualizado"
           )
       );

       O header nao confia em valores
       financeiros recebidos pelo evento.

       A quantidade sera consultada novamente
       no armazenamento.
       ====================================================== */

    function tratarAlteracaoCarrinho() {

        atualizarCarrinho();

    }


    /* ======================================================
       15. RETORNO A PAGINA

       Atualizar o contador quando o usuario
       retornar pelo historico do navegador.
       ====================================================== */

    function tratarRetornoPagina() {

        atualizarCarrinho();

    }


    /* ======================================================
       16. RETORNO A ABA ATIVA
       ====================================================== */

    function tratarVisibilidade() {

        if (
            document.visibilityState === "visible"
        ) {

            atualizarCarrinho();

        }

    }


    /* ======================================================
       17. INTEGRACAO FUTURA COM AUTENTICACAO

       O auth.js sera responsavel por:

       - Autenticacao Supabase.
       - Validacao da sessao.
       - Confirmacao de e-mail.
       - Identificacao do usuario.
       - Vinculo com cliente e empresa.
       - Consulta de permissoes.
       - Encerramento da sessao.
       - Redirecionamento autorizado.

       O header nao deve:

       - Ler tokens diretamente.
       - Armazenar senhas.
       - Determinar se o usuario e administrador.
       - Confiar em permissoes do localStorage.
       - Liberar acesso a documentos.
       - Autorizar operacoes financeiras.

       Os links administrativos somente
       deverao ser apresentados conforme
       a futura integracao com auth.js.

       A ocultacao de links nao substitui
       a seguranca do servidor.
       ====================================================== */


    /* ======================================================
       18. INTEGRACAO FUTURA COM PRECIFICACAO

       MODULO ADMINISTRATIVO:

       PRECIFICACAO E CONTROLADORIA

       Responsabilidades futuras:

       - Cadastro de servicos.
       - Ativacao e inativacao.
       - Tabelas anuais de honorarios.
       - Reajustes programados.
       - Promocoes e cupons.
       - Centros de custos.
       - Margens de contribuicao.
       - Historico de precos.
       - Auditoria administrativa.

       O header permanece independente
       dos valores comerciais.

       A alteracao de precos nao deve
       exigir modificacoes neste arquivo.
       ====================================================== */


    /* ======================================================
       19. INICIALIZACAO
       ====================================================== */

    function iniciar() {

        if (iniciado) {

            return;

        }

        iniciado = true;

        iniciarMenu();

        atualizarCarrinho();

        window.addEventListener(
            "storage",
            tratarAlteracaoArmazenamento
        );

        window.addEventListener(
            EVENTO_CARRINHO,
            tratarAlteracaoCarrinho
        );

        window.addEventListener(
            "pageshow",
            tratarRetornoPagina
        );

        document.addEventListener(
            "visibilitychange",
            tratarVisibilidade
        );

    }


    /* ======================================================
       20. INTERFACE PUBLICA

       Outros arquivos podem solicitar
       a atualizacao visual do contador.

       Nenhum metodo desta interface
       concede permissoes administrativas.
       ====================================================== */

    window.CCHeader = Object.freeze({

        versao: VERSAO,

        atualizarCarrinho,

        obterQuantidadeCarrinho

    });


    /* ======================================================
       21. CARREGAMENTO SEGURO
       ====================================================== */

    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            iniciar,
            { once: true }
        );

    } else {

        iniciar();

    }

})();


/* ==========================================================
   FIM DO ARQUIVO header.js
   VERSAO: 3.1.0

   NAVEGACAO COMPARTILHADA
   CONTADOR DO CARRINHO
   PREPARACAO PARA AUTENTICACAO
   ========================================================== */
