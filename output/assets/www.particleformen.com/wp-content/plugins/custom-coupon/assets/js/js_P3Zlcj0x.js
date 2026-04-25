(function ($) {
    "use strict";

    $(function () {
        // Capture coupon code from URL hash (?code=) or query string (?coupon-code=)
        var hash = window.location.hash.split("?")[0].substr(1);
        var couponCode = new URLSearchParams(hash).get("code")
            || new URLSearchParams(window.location.search).get("coupon-code")
            || "";

        if (couponCode) {
            localStorage.setItem("coupon_code", couponCode);
        }

        var storedCode = localStorage.getItem("coupon_code");
        var isCart     = $("body").hasClass("woocommerce-cart");
        var isCheckout = $("body").hasClass("woocommerce-checkout");

        if (storedCode && (isCart || isCheckout)) {
            $.ajax({
                url: pfmCoupon.ajaxUrl,
                type: "POST",
                data: {
                    action:      "pfm_apply_coupon",
                    coupon_code: storedCode,
                    nonce:       pfmCoupon.nonce,
                },
                success: function (response) {
                    if (!response.success) { return; }

                    localStorage.removeItem("coupon_code");

                    if (response.data.already_applied) { return; }

                    if (isCart) {
                        var totalsHtml = response.data && response.data.cart_totals_html;
                        if (totalsHtml) {
                            $(".cart_totals").replaceWith(totalsHtml);
                            $(document.body).trigger("wc_fragments_refreshed");
                        } else {
                            window.location.reload();
                        }
                    } else {
                        $(document.body).trigger("update_checkout");
                    }
                },
            });
        }

        // Clean up localStorage once WooCommerce confirms the coupon is in the cart
        $(document.body).on("wc_fragments_refreshed", function () {
            var $dataCoupon = $("[data-coupon]");
            var stored      = localStorage.getItem("coupon_code");

            if ($dataCoupon.length > 0 && stored !== null
                && $dataCoupon.data("coupon") === stored.toLowerCase()) {
                localStorage.removeItem("coupon_code");
            }
        });
    });
})(jQuery);
