// login.js
window.addEventListener("load", () => {
    /**************************************************************************
     * Small DOM helpers
     **************************************************************************/
    const qs = (sel, root = document) => root.querySelector(sel);
    const qsa = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    /**************************************************************************
     * AJAX: tiny XHR wrapper
     **************************************************************************/
    function ajaxPost(url, data, onStart, onEnd, onSuccess, onError) {
        const http = new XMLHttpRequest();

        http.onloadstart = () => typeof onStart === "function" && onStart();
        http.onloadend = () => typeof onEnd === "function" && onEnd();

        http.onreadystatechange = function () {
            if (this.readyState !== 4) return;

            if (this.status === 200) {
                try {
                    const json = JSON.parse(this.responseText);
                    typeof onSuccess === "function" && onSuccess(json);
                } catch (err) {
                    console.error("JSON parse error:", err);
                    typeof onError === "function" && onError(err);
                }
            } else {
                console.error("HTTP error:", this.status);
                typeof onError === "function" && onError(this.status);
            }
        };

        http.open("POST", url, true);
        http.setRequestHeader("Content-type", "application/x-www-form-urlencoded");
        http.send(data);
    }

    /**************************************************************************
     * Messaging helpers
     **************************************************************************/
    function showMessage(message, isInfo = false) {
        qsa(".login_error_message").forEach((el) => {
            el.classList.toggle("blue", !!isInfo);
            el.innerHTML = message;
            el.style.display = "block";
        });
    }

    function hideAllMessages() {
        qsa(".login_error_message").forEach((el) => {
            el.classList.remove("blue");
            el.innerHTML = "";
            el.style.display = "none";
        });
    }

    /**************************************************************************
     * Global loading UI (centralized control)
     **************************************************************************/
    function startGlobalLoading() {
        qs(".login-form")?.classList.add("loading");
        const btn = qs(".button-login");
        if (btn) {
            btn.classList.add("active");
            btn.setAttribute("disabled", "disabled");
        }
    }

    function stopGlobalLoading() {
        qs(".login-form")?.classList.remove("loading");
        const btn = qs(".button-login");
        if (btn) {
            btn.classList.remove("active");
            btn.removeAttribute("disabled");
        }
    }

    /**************************************************************************
     * Unified cooldown (Email + SMS share the SAME timer)
     **************************************************************************/
    const COOLDOWN_DURATION = 60_000; // 1 minute (ms)
    let lastResendTime = 0;

    function canResend() {
        const now = Date.now();
        return lastResendTime === 0 || now - lastResendTime >= COOLDOWN_DURATION;
    }
    function secondsLeft() {
        const now = Date.now();
        return Math.max(0, Math.ceil((COOLDOWN_DURATION - (now - lastResendTime)) / 1000));
    }

    function setResendDisabled(disabled) {
        const btn = qs(".resend-code");
        if (!btn) return;
        if (disabled) {
            btn.classList.add("disabled");
            btn.setAttribute("aria-disabled", "true");
            btn.style.pointerEvents = "none";
            btn.style.opacity = "0.6";
        } else {
            btn.classList.remove("disabled");
            btn.removeAttribute("aria-disabled");
            btn.style.pointerEvents = "";
            btn.style.opacity = "";
        }
    }

    function startCountdownUI() {
        const el = qs(".resend-countdown");
        if (!el) return;

        const tick = () => {
            const left = secondsLeft();
            if (left > 0) {
                el.style.display = "inline-block";
                el.style.fontSize = "0.75em";
                el.textContent = ` (${left})`;
                setTimeout(tick, 1000);
            } else {
                el.style.display = "none";
                el.textContent = "";
                setResendDisabled(false);
            }
        };

        setResendDisabled(true);
        tick();
    }

    /**************************************************************************
     * Value getters (robust before/after UI switch)
     **************************************************************************/
    function getEmailValue() {
        const fromLogin = qs("#login #email");
        const fromVerify = qs("#verification #email");
        const urlParam = new URLSearchParams(window.location.search).get("email");
        return (fromLogin?.value || fromVerify?.value || urlParam || "").trim();
    }
    function getRequestUrlValue() {
        const fromLogin = qs("#login #request_url");
        const fromVerify = qs("#verification #request_url");
        return (fromLogin?.value || fromVerify?.value || "/my-account/").trim();
    }

    /**************************************************************************
     * Senders (with UI fully controlled by caller)
     **************************************************************************/
    const AJAX_ENDPOINT = "/wp-content/plugins/woocommerce-my-account/app/LoginAjax.php";

    // EMAIL
    function sendCodeViaEmail(resend, afterSuccess, afterFail) {
        const emailValue = getEmailValue();
        const requestUrlValue = getRequestUrlValue();

        const data =
            `action=send_verification_code` +
            `&user_email=${encodeURIComponent(emailValue)}` +
            `&request_url=${encodeURIComponent(requestUrlValue)}` +
            `&resend=${resend}`;

        ajaxPost(
            AJAX_ENDPOINT,
            data,
            /* onStart */ null,
            /* onEnd */ null,
            (json) => {
                if (!json?.data) {
                    console.warn("Email endpoint returned no data:", json);
                    typeof afterFail === "function" && afterFail();
                    return;
                }

                if (json.data.status) {
                    // Switch to verification UI (no messages here, to avoid text swapping)
                    const hiddenEmail = qs("#verification #email");
                    if (hiddenEmail) hiddenEmail.value = json.data.email || emailValue;

                    qs("#login")?.remove();
                    qs("#verification")?.classList.add("show");
                    qs("input.code-input")?.focus();

                    // Update “shown to user” fields (no messages)
                    if (json.data.email && qs(".user-email")) qs(".user-email").textContent = json.data.email;
                    if (json.data.phone && qs(".user-phone")) {
                        qs(".user-phone").innerHTML = " and " + "<span class='number'>" + json.data.phone + "</span>";
                        const didntReceive = qs(".didnt-receive");
                        if (didntReceive) {
                            didntReceive.textContent = "Didn't receive the email or SMS?";
                        }
                    }

                    typeof afterSuccess === "function" && afterSuccess(json);
                } else {
                    // Validation error
                    if (json?.data?.error) showMessage(json.data.error);
                    typeof afterFail === "function" && afterFail();
                }
            },
            (err) => {
                console.error("Error sending code via Email:", err);
                typeof afterFail === "function" && afterFail();
            }
        );
    }

    /**************************************************************************
     * Unified resend flow
     * - Start spinner immediately on click (before any network).
     * - Do NOT change messages mid-flight.
     * - When all attempts complete (email + optional SMS), show exactly ONE message.
     **************************************************************************/
    function unifiedResend() {
        if (!canResend()) {
            showMessage(`You're trying too often. Please wait ${secondsLeft()} more second(s) before resending.`);
            return;
        }

        clearVerificationInputs();

        lastResendTime = Date.now();
        startCountdownUI();
        hideAllMessages();
        startGlobalLoading();

        sendCodeViaEmail(
            true,
            (json) => {
                stopGlobalLoading();
                if (json?.data?.status) {
                    showMessage("Code sent successfully.", true);
                } else {
                    showMessage("Failed to send code. Please try again.");
                }
            },
            () => {
                stopGlobalLoading();
                showMessage("Failed to send code. Please try again.");
            }
        );
    }

    /**************************************************************************
     * Initial "Get verification code" (first send) flow
     * - Spinner controlled here as well (no intermediate messages).
     **************************************************************************/
    function initialSend() {
        const emailInput = qs("#login #email");
        if (!emailInput) return;

        hideAllMessages();

        if (!emailInput.value) {
            emailInput.style.borderColor = "red";
            return;
        }

        startGlobalLoading();

        sendCodeViaEmail(
            false,
            (json) => {
                stopGlobalLoading();

                // start cooldown right away so resend is locked
                lastResendTime = Date.now();
                startCountdownUI();

                // no showMessage here — user is already in verification view
            },
            () => {
                stopGlobalLoading();
            }
        );
    }

    function clearVerificationInputs() {
        qsa("input.code-input").forEach((input) => {
            input.value = "";
        });
    }

    /**************************************************************************
     * Event listeners
     **************************************************************************/
    qs("#get_verification_code")?.addEventListener("click", (e) => {
        e.preventDefault();
        initialSend();
    });

    qs("#login #email")?.addEventListener("input", (e) => {
        e.currentTarget.style.borderColor = "#274A99";
    });

    qs(".resend-code")?.addEventListener("click", (e) => {
        e.preventDefault();
        unifiedResend();
    });

    qs("#login")?.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            initialSend();
        }
    });
});
