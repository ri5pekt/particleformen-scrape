/**
 * login-on-checkout.js (lean)
 * - Uses ONLY the lightweight endpoint: /wp-content/plugins/woocommerce-my-account/app/public/login-check.php
 * - Debounced input, abortable fetch, cached last result
 * - Preserves your UI behaviors (banner, popup, cookie, phone fill, lock button)
 */

/* =========================
   CONFIG
   ========================= */
(() => {
    const LIGHT_ENDPOINT_URL = "/wp-content/plugins/woocommerce-my-account/app/login-check.php";
    const DEBOUNCE_MS = 450;
    const USER_EMAIL_COOKIE = "my_account_user_email";
    const USER_EMAIL_COOKIE_TTL = 18000; // 5h
    const AUTO_OPEN_POPUP_ON_MATCH = true;

    /* =========================
   UTILITIES
   ========================= */

    function removeTags(str = "") {
        const tmp = document.createElement("div");
        tmp.innerHTML = String(str);
        return tmp.textContent || tmp.innerText || "";
    }

    function validateEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).toLowerCase());
    }

    function debounce(fn, ms = 300) {
        let t;
        return (...args) => {
            clearTimeout(t);
            t = setTimeout(() => fn(...args), ms);
        };
    }

    function setCookie(name, value, maxAgeSeconds) {
        document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSeconds | 0};`;
    }
    function clearCookie(name) {
        document.cookie = `${name}=; path=/; max-age=0;`;
    }

    /* =========================
   REQUEST (light endpoint only)
   ========================= */

    function makeEmailChecker() {
        let abortCtrl = null;
        let lastEmail = "";
        let lastResult = null;

        return async function checkEmail(email) {
            if (!email) return null;
            if (email === lastEmail && lastResult) return lastResult;

            if (abortCtrl) abortCtrl.abort();
            abortCtrl = new AbortController();

            //console.log("Checking email...", email);
            try {
                const body = new URLSearchParams({ billing_email: email });
                const res = await fetch(LIGHT_ENDPOINT_URL, {
                    method: "POST",
                    headers: { "Content-Type": "application/x-www-form-urlencoded" },
                    body,
                    signal: abortCtrl.signal,
                });

                if (!res.ok) return null;

                // Expected: { ok: true, exists: boolean, user_phone?: string|null }
                const json = await res.json().catch(() => null);
                if (!json || json.ok !== true) return null;

                //console.log("Email check result:", json);
                const result = {
                    ok: true,
                    exists: !!json.exists,
                    user_phone: json.user_phone || "",
                };

                lastEmail = email;
                lastResult = result;
                return result;
            } catch {
                return null;
            }
        };
    }

    /* =========================
   UI
   ========================= */

    function setBanner({ exists, email, userPhone, loginOnCheckout, placeOrderDisabled, popup }) {
        if (exists) {
            if (AUTO_OPEN_POPUP_ON_MATCH) {
                popup?.classList.add("show");
            }
            // Default copy; override by setting data-* if you want per-locale text without server
            const defaultText = "This email is already registered. Use a different email or ";
            loginOnCheckout.innerHTML =
                (loginOnCheckout.dataset.customText || defaultText) +
                "<span>" +
                (loginOnCheckout.dataset.customLinkText || "sign-in here") +
                "</span>";

            loginOnCheckout.classList.add("show");
            placeOrderDisabled?.classList.add("active");

            const safeEmail = removeTags(email);
            const loginEmail = document.querySelector("#login #email");
            if (loginEmail) loginEmail.value = safeEmail;
            document.querySelectorAll(".user-email").forEach((el) => (el.textContent = safeEmail));

            if (userPhone) {
                const phoneEl = document.querySelector(".user-phone");
                if (phoneEl) phoneEl.innerHTML = ` and <span class='number'>${removeTags(userPhone)}</span>`;
            }

            setCookie(USER_EMAIL_COOKIE, safeEmail, USER_EMAIL_COOKIE_TTL);

            const cta = loginOnCheckout.querySelector("span");
            cta?.addEventListener(
                "click",
                (e) => {
                    e.preventDefault();
                    document.querySelector("#billing_email")?.blur();
                    popup?.classList.add("show");
                },
                { once: true }
            );
        } else {
            loginOnCheckout.classList.remove("show");
            placeOrderDisabled?.classList.remove("active");
            clearCookie(USER_EMAIL_COOKIE);
        }
    }

    /* =========================
   BOOTSTRAP
   ========================= */

    window.addEventListener("load", () => {
        const fieldBillingEmail = document.querySelector("#billing_email_field");
        if (!fieldBillingEmail) return;

        const loginOnCheckout = document.createElement("div");
        loginOnCheckout.classList.add("login-on-checkout");
        fieldBillingEmail.parentNode.insertBefore(loginOnCheckout, fieldBillingEmail.nextElementSibling);
        // Default inline copy (can be overridden via data-attrs)
        loginOnCheckout.innerHTML =
            '<div class="login-on-checkout">This email is already registered. Use a different email or <span>sign-in here</span></div>';

        const billingEmail = document.querySelector("#billing_email");
        const popup = document.querySelector(".my-account-popup");
        const placeOrderDisabled = document.querySelector(".place-order-disabled");
        const checkEmail = makeEmailChecker();

        const handleEmailEvent = async (emailRaw) => {
            clearCookie(USER_EMAIL_COOKIE);
            loginOnCheckout.classList.remove("show");

            const email = (emailRaw || "").trim().toLowerCase();
            const valid = validateEmail(email);

            if (!valid) {
                fieldBillingEmail.classList.remove("woocommerce-validated", "woocommerce-good");
                fieldBillingEmail.classList.add("woocommerce-invalid", "woocommerce-invalid-email");
                return;
            }

            fieldBillingEmail.classList.add("woocommerce-validated", "woocommerce-good");
            fieldBillingEmail.classList.remove("woocommerce-invalid", "woocommerce-invalid-email");

            const resp = await checkEmail(email);
            if (!resp || !resp.ok) return;

            setBanner({
                exists: !!resp.exists,
                email,
                userPhone: resp.user_phone || "",
                loginOnCheckout,
                placeOrderDisabled,
                popup,
            });
        };

        const debounced = debounce(() => handleEmailEvent(billingEmail.value), DEBOUNCE_MS);

        billingEmail?.addEventListener("input", debounced);
        billingEmail?.addEventListener("change", debounced);
        billingEmail?.addEventListener("blur", () => handleEmailEvent(billingEmail.value));

        if (loginOnCheckout && document.querySelector("#billing_email_field.validate-email") && billingEmail?.value) {
            debounced();
        }
    });

    document.addEventListener("click", (e) => {
        if (e.target.classList?.contains("place-order-disabled")) {
            document.querySelector(".login-on-checkout.show")?.scrollIntoView({
                block: "center",
                behavior: "smooth",
            });
        }
    });
})();
