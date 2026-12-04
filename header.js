
/* ==================================================
   CASA CONTABIL
   HEADER.JS
   VERSAO 3.0.0

   NAVEGACAO COMPARTILHADA
   CONTADOR DO CARRINHO
   ================================================== */

"use strict";

(function () {

    const VERSAO = "3.0.0";

    const CHAVE_CARRINHO = "cc_carrinho_v2";

    const LIMITE_DESKTOP = 1200;

    /* ==============================================
       01. CONSULTAR CARRINHO
       SOMENTE LEITURA
       ============================================== */

    function consultarCarrinho() {

        try {

            const config = window.CONFIG;

            const chave =
                config?.storage?.carrinho ||
                CHAVE_CARRINHO;

            const registro =
                localStorage.getItem(chave) ??
                sessionStorage.getItem(chave);

            if (!registro) {
                return [];
            }

            const dados = JSON.parse(registro);

            if (Array.isArray(dados)) {
                return dados;
            }

            if (
                dados &&
                Array.isArray(dados.itens)
            ) {
                return dados.itens;
            }

            return [];

        } catch {

            return [];

        }
    }

    /* ==============================================
       02. ATUALIZAR CONTADOR
       ============================================== */

    function atualizarCarrinho() {

        const itens = consultarCarrinho();

        const quantidade = itens.length;

        const contadores =
            document.querySelectorAll(
                "[data-cart-count]"
            );

        contadores.forEach(elemento => {

            elemento.textContent =
                String(quantidade);

            elemento.hidden =
                quantidade === 0;

            elemento.setAttribute(
                "aria-label",
                `${quantidade} serviços no carrinho`
            );

        });

    }

    /* ==============================================
       03. MENU RESPONSIVO
       ============================================== */

    function iniciarMenu() {

        const botao =
            document.getElementById("navToggle");

        const menu =
            document.getElementById("main-nav");

        if (!botao || !menu) {
            return;
        }

        if (botao.dataset.ccHeaderIniciado === "true") {
            return;
        }

        botao.dataset.ccHeaderIniciado = "true";

        function definirEstado(aberto) {

            menu.classList.toggle(
                "is-open",
                aberto
            );

            botao.setAttribute(
                "aria-expanded",
                String(aberto)
            );

            botao.setAttribute(
                "aria-label",
                aberto
                    ? "Fechar menu"
                    : "Abrir menu"
            );

        }

        botao.addEventListener("click", () => {

            const aberto =
                menu.classList.contains("is-open");

            definirEstado(!aberto);

        });

        menu.querySelectorAll("a")
            .forEach(link => {

                link.addEventListener("click", () => {

                    definirEstado(false);

                });

            });

        document.addEventListener(
            "keydown",
            evento => {

                if (
                    evento.key === "Escape" &&
                    menu.classList.contains("is-open")
                ) {

                    definirEstado(false);

                    botao.focus();

                }

            }
        );

        document.addEventListener(
            "click",
            evento => {

                if (
                    !menu.contains(evento.target) &&
                    !botao.contains(evento.target)
                ) {

                    definirEstado(false);

                }

            }
        );

        window.addEventListener("resize", () => {

            if (window.innerWidth > LIMITE_DESKTOP) {

                definirEstado(false);

            }

        });

    }

    /* ==============================================
       04. INICIALIZACAO
       ============================================== */

    function iniciar() {

        iniciarMenu();

        atualizarCarrinho();

        window.addEventListener(
            "storage",
            atualizarCarrinho
        );

        window.addEventListener(
            "cc:carrinho-atualizado",
            atualizarCarrinho
        );

        window.addEventListener(
            "pageshow",
            atualizarCarrinho
        );

        document.addEventListener(
            "visibilitychange",
            atualizarCarrinho
        );

    }

    /* ==============================================
       05. INTERFACE COMPARTILHADA
       ============================================== */

    window.CCHeader = Object.freeze({

        versao: VERSAO,

        atualizarCarrinho

    });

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

/* ==================================================
   FIM - HEADER.JS V3.0.0
   ================================================== */

