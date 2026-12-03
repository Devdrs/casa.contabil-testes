

/* ==================================================
   CASA CONTABIL
   GERENCIAMENTO DE CONSENTIMENTO — V1.6
   ARQUIVO: cookies.js
   GOOGLE TAG MANAGER: GTM-TPCDC789
   GOOGLE ADS: AW-18609934866
   ================================================== */

(function () {

    "use strict";

    // ==========================================
    // 01. CONFIGURACOES
    // ==========================================

    const CONFIG = Object.freeze({

        chave: "cc_consentimento_v1",

        versao: "1.0",

        validadeDias: 180,

        politicaPrivacidade: "privacidade.html"

    });

    let preferenciaAtual = null;

    let elementoAnterior = null;

    // Evita inicializacao duplicada.

    if (window.ccCookiesInicializado) {

        return;

    }

    window.ccCookiesInicializado = true;

    // ==========================================
    // 02. GOOGLE CONSENT MODE
    // ==========================================

    window.dataLayer = window.dataLayer || [];

    window.gtag = window.gtag || function () {

        window.dataLayer.push(arguments);

    };

    function atualizarGoogleConsentimento(preferencia) {

        const publicidade =
            preferencia.publicidade
                ? "granted"
                : "denied";

        const analiticos =
            preferencia.analiticos
                ? "granted"
                : "denied";

        window.gtag("consent", "update", {

            ad_storage: publicidade,

            analytics_storage: analiticos,

            ad_user_data: publicidade,

            ad_personalization: publicidade,

            personalization_storage: "denied",

            functionality_storage: "granted",

            security_storage: "granted"

        });

        window.dataLayer.push({

            event: "cc_consentimento_atualizado",

            cc_consentimento_analitico:
                preferencia.analiticos,

            cc_consentimento_publicidade:
                preferencia.publicidade,

            cc_consentimento_versao:
                CONFIG.versao

        });

    }

    // ==========================================
    // 03. PREFERENCIAS PADRAO
    // ==========================================

    function criarPreferencia(
        analiticos,
        publicidade
    ) {

        return {

            versao: CONFIG.versao,

            necessarios: true,

            analiticos: analiticos === true,

            publicidade: publicidade === true,

            data: new Date().toISOString()

        };

    }

    // ==========================================
    // 04. RECUPERAR CONSENTIMENTO
    // ==========================================

    function recuperarPreferencia() {

        try {

            const conteudo =
                localStorage.getItem(CONFIG.chave);

            if (!conteudo) {

                return null;

            }

            const dados = JSON.parse(conteudo);

            if (

                !dados ||

                dados.versao !== CONFIG.versao ||

                dados.necessarios !== true ||

                typeof dados.analiticos !== "boolean" ||

                typeof dados.publicidade !== "boolean"

            ) {

                return null;

            }

            const dataRegistro =
                new Date(dados.data).getTime();

            const validade =
                CONFIG.validadeDias *
                24 * 60 * 60 * 1000;

            const idade =
                Date.now() - dataRegistro;

            if (

                !Number.isFinite(dataRegistro) ||

                idade < 0 ||

                idade >= validade

            ) {

                localStorage.removeItem(CONFIG.chave);

                return null;

            }

            return dados;

        } catch (erro) {

            console.warn(

                "Casa Contábil: preferências indisponíveis."

            );

            return null;

        }

    }

    // ==========================================
    // 05. SALVAR CONSENTIMENTO
    // ==========================================

    function salvarPreferencia(preferencia) {

        preferenciaAtual = preferencia;

        try {

            localStorage.setItem(

                CONFIG.chave,

                JSON.stringify(preferencia)

            );

        } catch (erro) {

            console.warn(

                "Casa Contábil: preferência válida apenas nesta página."

            );

        }

        atualizarGoogleConsentimento(preferencia);

    }

    // ==========================================
    // 06. CRIAR INTERFACE
    // ==========================================

    function criarInterface() {

        if (
            document.getElementById("cc-cookie-banner")
        ) {

            return;

        }

        const interfaceCookies =
            document.createElement("div");

        interfaceCookies.id =
            "cc-cookie-interface";

        interfaceCookies.innerHTML = `

            <section
                id="cc-cookie-banner"
                role="region"
                aria-labelledby="cc-cookie-titulo"
                hidden>

                <h2
                    id="cc-cookie-titulo"
                    class="cc-cookie-titulo">

                    Sua privacidade é importante

                </h2>

                <p class="cc-cookie-texto">

                    Utilizamos tecnologias necessárias
                    para o funcionamento do site.

                    Com sua autorização, também
                    utilizamos tecnologias para medir
                    o desempenho do site e dos anúncios.

                    Você pode aceitar, recusar ou
                    personalizar suas preferências.

                </p>

                <a
                    class="cc-cookie-link"
                    href="${CONFIG.politicaPrivacidade}">

                    Consultar aviso de privacidade

                </a>

                <div class="cc-cookie-acoes">

                    <button
                        id="cc-cookie-aceitar"
                        class="cc-cookie-btn cc-cookie-btn-principal"
                        type="button">

                        Aceitar todos

                    </button>

                    <button
                        id="cc-cookie-recusar"
                        class="cc-cookie-btn cc-cookie-btn-principal"
                        type="button">

                        Recusar opcionais

                    </button>

                    <button
                        id="cc-cookie-personalizar"
                        class="cc-cookie-btn cc-cookie-btn-secundario"
                        type="button">

                        Personalizar preferências

                    </button>

                </div>

            </section>

            <section
                id="cc-cookie-preferencias"
                role="dialog"
                aria-modal="true"
                aria-labelledby="cc-cookie-preferencias-titulo"
                hidden>

                <h2
                    id="cc-cookie-preferencias-titulo"
                    class="cc-cookie-titulo">

                    Preferências de privacidade

                </h2>

                <p class="cc-cookie-texto">

                    Escolha quais tecnologias opcionais
                    você deseja autorizar.

                </p>

                <div class="cc-cookie-opcao">

                    <div>

                        <strong>
                            Cookies necessários
                        </strong>

                        <p>

                            Permitem o funcionamento
                            do site, carrinho e recursos
                            essenciais de segurança.

                        </p>

                    </div>

                    <span class="cc-cookie-obrigatorio">

                        Sempre ativos

                    </span>

                </div>

                <label class="cc-cookie-opcao">

                    <div>

                        <strong>
                            Cookies analíticos
                        </strong>

                        <p>

                            Auxiliam na avaliação
                            do desempenho e da
                            utilização do site.

                        </p>

                    </div>

                    <input
                        id="cc-cookie-analiticos"
                        type="checkbox">

                </label>

                <label class="cc-cookie-opcao">

                    <div>

                        <strong>
                            Cookies de publicidade
                        </strong>

                        <p>

                            Auxiliam na medição
                            de conversões, atribuição
                            e personalização de anúncios.

                        </p>

                    </div>

                    <input
                        id="cc-cookie-publicidade"
                        type="checkbox">

                </label>

                <div class="cc-cookie-acoes">

                    <button
                        id="cc-cookie-salvar"
                        class="cc-cookie-btn cc-cookie-btn-principal"
                        type="button">

                        Salvar preferências

                    </button>

                    <button
                        id="cc-cookie-recusar-painel"
                        class="cc-cookie-btn cc-cookie-btn-principal"
                        type="button">

                        Recusar opcionais

                    </button>

                    <button
                        id="cc-cookie-fechar"
                        class="cc-cookie-btn cc-cookie-btn-secundario"
                        type="button">

                        Voltar

                    </button>

                </div>

            </section>

            <button
                id="cc-cookie-gerenciar"
                type="button"
                hidden>

                Preferências de cookies

            </button>

        `;

        document.body.appendChild(interfaceCookies);

    }

    // ==========================================
    // 07. CONTROLE DO BANNER
    // ==========================================

    function mostrarBanner() {

        document.getElementById(

            "cc-cookie-banner"

        ).hidden = false;

        document.getElementById(

            "cc-cookie-gerenciar"

        ).hidden = true;

    }

    function ocultarBanner() {

        document.getElementById(

            "cc-cookie-banner"

        ).hidden = true;

        document.getElementById(

            "cc-cookie-gerenciar"

        ).hidden = false;

    }

    // ==========================================
    // 08. PAINEL DE PREFERENCIAS
    // ==========================================

    function abrirPreferencias() {

        elementoAnterior =
            document.activeElement;

        const preferencia =
            preferenciaAtual ||
            criarPreferencia(false, false);

        document.getElementById(

            "cc-cookie-analiticos"

        ).checked = preferencia.analiticos;

        document.getElementById(

            "cc-cookie-publicidade"

        ).checked = preferencia.publicidade;

        document.getElementById(

            "cc-cookie-banner"

        ).hidden = true;

        document.getElementById(

            "cc-cookie-gerenciar"

        ).hidden = true;

        document.getElementById(

            "cc-cookie-preferencias"

        ).hidden = false;

        document.getElementById(

            "cc-cookie-analiticos"

        ).focus();

    }

    function fecharPreferencias() {

        document.getElementById(

            "cc-cookie-preferencias"

        ).hidden = true;

        if (preferenciaAtual) {

            ocultarBanner();

        } else {

            mostrarBanner();

        }

        if (

            elementoAnterior &&

            elementoAnterior.isConnected &&

            elementoAnterior.getClientRects().length

        ) {

            elementoAnterior.focus();

        } else if (preferenciaAtual) {

            document.getElementById(

                "cc-cookie-gerenciar"

            ).focus();

        }

    }

    // ==========================================
    // 09. APLICAR ESCOLHA DO VISITANTE
    // ==========================================

    function aplicarEscolha(
        analiticos,
        publicidade
    ) {

        const preferencia = criarPreferencia(

            analiticos,

            publicidade

        );

        salvarPreferencia(preferencia);

        fecharPreferencias();

    }

    // ==========================================
    // 10. CONFIGURAR BOTOES
    // ==========================================

    function configurarBotoes() {

        document.getElementById(

            "cc-cookie-aceitar"

        ).addEventListener("click", function () {

            aplicarEscolha(true, true);

        });

        document.getElementById(

            "cc-cookie-recusar"

        ).addEventListener("click", function () {

            aplicarEscolha(false, false);

        });

        document.getElementById(

            "cc-cookie-recusar-painel"

        ).addEventListener("click", function () {

            aplicarEscolha(false, false);

        });

        document.getElementById(

            "cc-cookie-personalizar"

        ).addEventListener(

            "click",

            abrirPreferencias

        );

        document.getElementById(

            "cc-cookie-gerenciar"

        ).addEventListener(

            "click",

            abrirPreferencias

        );

        document.getElementById(

            "cc-cookie-fechar"

        ).addEventListener(

            "click",

            fecharPreferencias

        );

        document.getElementById(

            "cc-cookie-salvar"

        ).addEventListener("click", function () {

            const analiticos =
                document.getElementById(

                    "cc-cookie-analiticos"

                ).checked;

            const publicidade =
                document.getElementById(

                    "cc-cookie-publicidade"

                ).checked;

            aplicarEscolha(

                analiticos,

                publicidade

            );

        });

    }

    // ==========================================
    // 11. ACESSIBILIDADE DO PAINEL
    // ==========================================

    document.addEventListener(

        "keydown",

        function (evento) {

            const painel =
                document.getElementById(

                    "cc-cookie-preferencias"

                );

            if (!painel || painel.hidden) {

                return;

            }

            if (evento.key === "Escape") {

                evento.preventDefault();

                fecharPreferencias();

                return;

            }

            if (evento.key !== "Tab") {

                return;

            }

            const elementos =
                painel.querySelectorAll(

                    "button:not([disabled]), input:not([disabled]), a[href]"

                );

            if (!elementos.length) {

                return;

            }

            const primeiro = elementos[0];

            const ultimo =
                elementos[elementos.length - 1];

            if (

                evento.shiftKey &&

                document.activeElement === primeiro

            ) {

                evento.preventDefault();

                ultimo.focus();

            } else if (

                !evento.shiftKey &&

                document.activeElement === ultimo

            ) {

                evento.preventDefault();

                primeiro.focus();

            }

        }

    );

    // ==========================================
    // 12. SINCRONIZACAO ENTRE ABAS
    // ==========================================

    window.addEventListener(

        "storage",

        function (evento) {

            if (

                evento.key !== CONFIG.chave &&

                evento.key !== null

            ) {

                return;

            }

            preferenciaAtual =
                recuperarPreferencia();

            atualizarGoogleConsentimento(

                preferenciaAtual ||

                criarPreferencia(false, false)

            );

            const painel =
                document.getElementById(

                    "cc-cookie-preferencias"

                );

            if (!painel) {

                return;

            }

            painel.hidden = true;

            if (preferenciaAtual) {

                ocultarBanner();

            } else {

                mostrarBanner();

            }

        }

    );

    // ==========================================
    // 13. INICIALIZACAO
    // ==========================================

    function iniciar() {

        criarInterface();

        configurarBotoes();

        preferenciaAtual =
            recuperarPreferencia();

        if (preferenciaAtual) {

            atualizarGoogleConsentimento(

                preferenciaAtual

            );

            ocultarBanner();

        } else {

            atualizarGoogleConsentimento(

                criarPreferencia(false, false)

            );

            mostrarBanner();

        }

        console.info(

            "Casa Contábil — Consentimento v1.6 inicializado."

        );

    }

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
   FIM DO ARQUIVO COOKIES.JS
   CASA CONTABIL — VERSAO 1.6
   ================================================== */
