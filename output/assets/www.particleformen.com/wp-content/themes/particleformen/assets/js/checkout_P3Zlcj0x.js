jQuery(document).ready(function ($) {
    // Target input fields within .form-checkout
    $(document).on("focus", ".form-checkout input", function () {
        // Add 'focused' class to .woocommerce-input-wrapper parent
        $(this).closest(".woocommerce-input-wrapper").addClass("focused");
    });

    $(document).on("blur", ".form-checkout input", function () {
        // Remove 'focused' class from .woocommerce-input-wrapper parent
        var wrapper = $(this).closest(".woocommerce-input-wrapper").removeClass("focused");
        updateHasValue(this); // Update value-based classes upon losing focus
    });

    $(document).on("input", ".form-checkout input", function () {
        // Update value-based classes upon input change
        updateHasValue(this);
    });

    function updateHasValue(input) {
        var wrapper = $(input).closest(".woocommerce-input-wrapper");
        if ($(input).val()) {
            wrapper.addClass("has-value");
            wrapper.removeClass("no-value");
        } else {
            wrapper.removeClass("has-value");
            wrapper.addClass("no-value");
        }
    }

    $(".form-checkout input").each(function () {
        updateHasValue(this);
    });
    setInterval(function () {
        $(".form-checkout input").each(function () {
            updateHasValue(this);
        });
    }, 500);
});

jQuery(document).ready(function ($) {
    var pfmShippingInfoTriggered = false;
    function pushShippingInfoEvent() {
        if (!pfmShippingInfoTriggered) {
            pfmShippingInfoTriggered = true;

            dataLayer.push({ ecommerce: null });
            var dataLayerObject = {
                event: "pfm_add_shipping_info",
                ecommerce: {
                    items: items_begin_checkout,
                },
            };
            window.dataLayer.push(dataLayerObject);
        }
    }

    if (typeof window.dataLayer !== "undefined" && typeof items_begin_checkout !== "undefined") {
        const billingAddressInput = $("#billing_address_1");
        if (billingAddressInput.length > 0 && billingAddressInput.val() && billingAddressInput.val().trim() !== "") {
            pushShippingInfoEvent();
        }
        billingAddressInput.one("input", function () {
            if ($(this).val() && $(this).val().trim() !== "") {
                pushShippingInfoEvent();
            }
        });
    }
});

jQuery(document).ready(function ($) {
    var pfmPaymentInfoTriggered = false;

    function pushPaymentInfoEvent() {
        if (!pfmPaymentInfoTriggered) {
            pfmPaymentInfoTriggered = true;
            dataLayer.push({ ecommerce: null });
            var dataLayerObject = {
                event: "pfm_add_payment_info",
                ecommerce: {
                    items: items_begin_checkout,
                },
            };
            window.dataLayer.push(dataLayerObject);
        }
    }

    if (typeof window.dataLayer !== "undefined" && typeof items_begin_checkout !== "undefined") {
        $(document).on("click", function (event) {
            var target = $(event.target);
            if (
                target.is("#place_order") ||
                target.closest(".gpay-card-info-placeholder-container").length ||
                target.closest(".apple-pay-button").length
            ) {
                pushPaymentInfoEvent();
            }
        });

        const observer = new MutationObserver((mutationsList) => {
            mutationsList.forEach((mutation) => {
                mutation.addedNodes.forEach((node) => {
                    if (node.nodeType === Node.ELEMENT_NODE && node.classList.contains("paypal-checkout-sandbox")) {
                        pushPaymentInfoEvent();
                    }
                });
            });
        });
        observer.observe(document.body, { childList: true });
    }
});

jQuery(document).ready(function ($) {
    if ($(".slider-testimonials").length > 0) {
        var mySwiper = new Swiper(".slider-testimonials", {
            slidesPerView: 1,
            spaceBetween: 50,
            loop: true,

            autoplay: {
                delay: 5000,
                disableOnInteraction: true,
            },

            speed: 1000,

            navigation: {
                nextEl: ".arrow-right",
                prevEl: ".arrow-left",
            },
        });
    }
});

jQuery(function ($) {
    function updateButtonState() {
        let hasValue = false;

        $('input[name="coupon_code"]:visible').each(function () {
            if ($(this).val().trim().length > 0) {
                hasValue = true;
                return false; // break loop
            }
        });

        $('button[name="apply_coupon"]').prop("disabled", !hasValue);
    }

    $(document).on("input change", 'input[name="coupon_code"]', updateButtonState);

    // Run once on load (important for AJAX cart refreshes)
    updateButtonState();
});

/**
 *  WooCommerce Checkout V1 Logic
 */
(function ($) {
    "use strict";

    /*** 1. APPLY COUPON LOGIC ***/
    $(document).on("click", 'button[name="apply_coupon"]', function (e) {
        e.preventDefault();

        const $row = $(this).closest(".order-table-sum__cupone");
        if (!$row.length) return;
        if ($row.hasClass("coupon-processing")) return;

        const $btn = $row.find('button[name="apply_coupon"]');
        const $couponField = $row.find(".cupon-code");
        $row.addClass("coupon-processing");
        $couponField.addClass("loading");
        $btn.prop("disabled", true);

        const couponCode = ($row.find("#coupon_code").val() || "").trim();
        const billingEmail = ($("form.checkout").find('input[name="billing_email"]').val() || "").trim();

        if (!couponCode) {
            $row.removeClass("coupon-processing");
            $couponField.removeClass("loading");
            $btn.prop("disabled", false);
            return;
        }

        const data = {
            security: wc_checkout_params.apply_coupon_nonce,
            coupon_code: couponCode,
            billing_email: billingEmail,
        };

        $.ajax({
            type: "POST",
            url: wc_checkout_params.wc_ajax_url.toString().replace("%%endpoint%%", "apply_coupon"),
            data: data,
            dataType: "html",
            success: function (response) {
                $(".woocommerce-error, .woocommerce-message").remove();
                $row.removeClass("coupon-processing");
                $couponField.removeClass("loading");
                $btn.prop("disabled", false);

                if (response) {
                    $row.before(response);

                    const isError = response.indexOf("woocommerce-error") !== -1;
                    if (!isError) {
                        $(document.body).trigger("applied_coupon_in_checkout", [data.coupon_code]);
                        $(document.body).trigger("update_checkout", { update_shipping_method: false });
                    }
                }
            },
            error: function () {
                $row.removeClass("coupon-processing");
                $couponField.removeClass("loading");
                $btn.prop("disabled", false);
            },
        });
    });

})(jQuery);
