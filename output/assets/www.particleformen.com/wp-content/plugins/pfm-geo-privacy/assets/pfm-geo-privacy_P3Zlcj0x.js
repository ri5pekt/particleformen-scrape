(function () {
    "use strict";

    const ctx = window.PFM_GEO_PRIVACY_CTX || {};
    const GEO_ENDPOINT = ctx.geoEndpoint || null;
    const WP_USER_ID = ctx.wpUserId ?? null;

    /* ===============================
     * CONFIG
     * =============================== */
    const GEO_KEY = "pfm_geo_cache"; // single shared geo cache
    const GEO_TTL = 6 * 60 * 60 * 1000; // 6 hours

    // Opt-out widget
    const OPT_OUT_LS_KEY = "opt-out";
    const MOBILE_BREAKPOINT = 950;
    const TARGET_STATES = new Set(["CA", "VA", "CO", "CT", "UT"]);

    // Hotjar triggers
    const HOTJAR_AVOID = ["/cart-page", "/checkout", "/thank-you"];

    /* ===============================
     * HELPERS
     * =============================== */
    function isMobile() {
        return window.innerWidth < MOBILE_BREAKPOINT;
    }

    function safeJsonParse(str) {
        try {
            return JSON.parse(str);
        } catch (e) {
            return null;
        }
    }

    function normalizeGeo(raw) {
        const country = (raw?.country || "").toUpperCase();
        const state = (raw?.state || "").toUpperCase();
        const city = raw?.city ?? null;
        return { country, state, city };
    }

    function hasGpcEnabled() {
        return navigator.globalPrivacyControl === true;
    }

    function isOptedOut() {
        try {
            return localStorage.getItem(OPT_OUT_LS_KEY) === "1";
        } catch (e) {
            return false;
        }
    }

    function setOptedOut(on) {
        try {
            if (on) localStorage.setItem(OPT_OUT_LS_KEY, "1");
            else localStorage.removeItem(OPT_OUT_LS_KEY);
        } catch (e) {}
    }

    function getAnonId() {
        try {
            return (localStorage.hj_anon_id ||= "g_" + Math.random().toString(36).slice(2) + Date.now().toString(36));
        } catch (e) {
            return "g_" + Math.random().toString(36).slice(2);
        }
    }

    /* ===============================
     * GEO: load once, reuse everywhere
     * =============================== */
    async function loadGeo() {
        // cache hit
        const cached = safeJsonParse(localStorage.getItem(GEO_KEY));
        if (cached && cached.ts && Date.now() - cached.ts < GEO_TTL) {
            return normalizeGeo(cached);
        }

        if (!GEO_ENDPOINT) return null;

        try {
            const res = await fetch(`${GEO_ENDPOINT}?ts=${Date.now()}`, {
                cache: "no-store",
                credentials: "same-origin",
            });
            if (!res.ok) return null;

            const data = await res.json();
            const geo = normalizeGeo(data);

            try {
                localStorage.setItem(
                    GEO_KEY,
                    JSON.stringify({
                        ...geo,
                        ts: Date.now(),
                    }),
                );
            } catch (e) {}

            return geo;
        } catch (e) {
            return null;
        }
    }

    /* ===============================
     * OPT-OUT widget feature
     * =============================== */
    function shouldShowWidget(geo) {
        if (!geo) return false;
        if (geo.country !== "US") return false;
        return TARGET_STATES.has(geo.state);
    }

    function maybeApplyCaliforniaGpc(geo) {
        if (!geo) return;

        if (geo.country === "US" && geo.state === "CA" && hasGpcEnabled()) {
            const wasOptedOut = isOptedOut();
            setOptedOut(true);

            console.log("[Opt-Out] CA + GPC detected → opt-out auto-applied");

            if (!wasOptedOut) {
                fireCcpaOncePerSession("gpc_opt_out");
            } else {
                // still ensure we only fire once per session if you want it even when already opted out:
                // fireCcpaOncePerSession("gpc_opt_out");
            }
        }
    }

    function createPrivacyChoicesLink() {
        const a = document.createElement("a");
        a.className = "privacy-choices-link";
        a.href = "https://www.particleformen.com/your-privacy-choices/";
        a.textContent = "Your Privacy Choices";

        return a;
    }

    function alreadyInserted() {
        return document.querySelector(".privacy-choices-link");
    }

    function insertDesktop() {
        const container = document.querySelector(".footer-info");
        if (!container) return false;
        container.appendChild(createPrivacyChoicesLink());
        return true;
    }

    function insertMobile() {
        const menu = document.querySelector(".footer-sub-menu.copyright_links");
        if (!menu) return false;

        const li = document.createElement("li");
        li.appendChild(createPrivacyChoicesLink());
        menu.appendChild(li);
        return true;
    }

    function runOptOutWidget(geo) {
        if (alreadyInserted()) return;

        if (geo) {
            console.log("[Opt-Out] Country:", geo.country);
            console.log("[Opt-Out] State:", geo.state);
        } else {
            console.log("[Opt-Out] Geo unavailable");
        }

        // CA GPC rule before render
        maybeApplyCaliforniaGpc(geo);

        if (!shouldShowWidget(geo)) {
            console.log("[Opt-Out] Link not shown (state not targeted)");
            return;
        }

        if (isMobile()) insertMobile();
        else insertDesktop();
    }

    /* ===============================
     * OPT-OUT SWITCH (for shortcode)
     * =============================== */
    function initOptOutSwitch() {
        const switchElement = document.querySelector(".pfm-opt-out-switch");
        if (!switchElement) return;

        const link = switchElement.querySelector("a");
        if (!link) return;

        if (isOptedOut()) link.classList.add("active");

        function toggle(e) {
            e.preventDefault();
            const wasOptedOut = link.classList.contains("active");
            const next = !wasOptedOut;

            link.classList.toggle("active", next);
            setOptedOut(next);

            if (!wasOptedOut && next) {
                fireCcpaOncePerSession("banner_opt_out");
            }
        }

        link.addEventListener("click", toggle);
        link.addEventListener("keydown", function (e) {
            if (e.key === "Enter" || e.key === " ") {
                toggle(e);
            }
        });
    }

    /* ===============================
     * INIT
     * =============================== */
    async function init() {
        const geo = await loadGeo();

        runOptOutWidget(geo);
        initOptOutSwitch();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

    function sendCcpaEvent(eventName) {
        fetch("https://ss.particleformen.com/ccpa", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ event_name: eventName }),
            keepalive: true, // helps when navigation happens right after
        }).catch((e) => console.error("CCPA Tracking Error:", e));
    }

    function fireCcpaOncePerSession(eventName) {
        const key = "pfm_ccpa_fired_" + eventName;
        try {
            if (sessionStorage.getItem(key) === "1") return;
            sessionStorage.setItem(key, "1");
        } catch (e) {
            // If sessionStorage is blocked, worst case it may fire more than once.
        }
        sendCcpaEvent(eventName);
    }
})();
