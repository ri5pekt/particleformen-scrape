/* global wc_cart_params */
jQuery(function ($) {
    var timeout;

    var get_url = function (endpoint) {
        return wc_cart_params.wc_ajax_url.toString().replace("%%endpoint%%", endpoint);
    };

    var show_notice = function (html_element, $target) {
        if (!$target || !$target.length) {
            $target = $(".custom-notices");
            if (!$target.length) $target = $(".woocommerce-notices-wrapper:first");
            if (!$target.length) $target = $(".cart-empty").closest(".woocommerce");
            if (!$target.length) $target = $(".woocommerce-cart-form");
        }
        $target.prepend(html_element);
    };

    var link_coupon_error_a11y = function () {
        var $input = $("#coupon_code");
        if (!$input.length) return;

        // Find the latest coupon error notice you just prepended
        var $notice = $(".custom-notices .woocommerce-error").first();
        if (!$notice.length) return;

        // Ensure it has an ID
        if (!$notice.attr("id")) {
            $notice.attr("id", "coupon_error_notice");
        }

        // Mark field invalid + link it
        $input.attr("aria-invalid", "true");

        var prev = ($input.attr("aria-describedby") || "").trim();
        var ids = prev ? prev.split(/\s+/) : [];
        if (ids.indexOf($notice.attr("id")) === -1) ids.push($notice.attr("id"));
        $input.attr("aria-describedby", ids.join(" "));

        // Bonus: helps screen readers announce immediately
        $input.trigger("focus");
    };

    var block = function ($node) {
        if (!is_blocked($node)) {
            $node.addClass("processing").block({
                message: null,
                overlayCSS: {
                    background: "#fff",
                    opacity: 0.6,
                },
            });
        }
    };

    var unblock = function ($node) {
        $node.removeClass("processing").unblock();
    };

    var is_blocked = function ($node) {
        return $node.is(".processing") || $node.parents(".processing").length;
    };

    $(document.body).on("click", ".cupon-code .button", function () {
        let $this = $(this),
            $form = $this.closest(".my-cart__wrapper"),
            $text_field = $("#coupon_code"),
            coupon_code = $text_field.val(),
            data = {
                security: wc_cart_params.apply_coupon_nonce,
                coupon_code: coupon_code,
            };

        //block( $form );
        let apply_coupon_response;
        function apply_coupon_response_after_update() {
            show_notice(apply_coupon_response);
            $(".order-table-sum__cupone").hide();
            $(document.body).off("updated_cart_totals", apply_coupon_response_after_update);
        }

        $(".cupon-code").addClass("loading");

        $.ajax({
            type: "POST",
            url: get_url("apply_coupon"),
            data: data,
            dataType: "html",
            success: function (response) {
                $(".woocommerce-error, .woocommerce-message, .woocommerce-info").remove();
                apply_coupon_response = response;

                show_notice(response);

                if (response.indexOf("woocommerce-error") !== -1) {
                    link_coupon_error_a11y();
                }

                $(document.body).trigger("applied_coupon", [coupon_code]);

                $(".cupon-code").removeClass("loading");
            },
            complete: function (response) {
                $(".cupon-code").removeClass("loading");
                let $update_cart = $('[name="update_cart"]');
                unblock($form);
                if (response.responseText.indexOf("woocommerce-error") === -1) {
                    $text_field.val("");
                }

                if (response.responseText.indexOf("error") === -1) {
                    //if (timeout !== undefined) clearTimeout(timeout);

                    $update_cart.removeAttr("disabled");
                    //$('.cupon-code').hide();

                    /*
					timeout = setTimeout(function() {
						$update_cart.trigger("click");
					}, 1000 );
					*/

                    $(".order-table-sum__cupone").hide();
                    $update_cart.trigger("click");

                    $(document.body).on("updated_cart_totals", apply_coupon_response_after_update);
                }
            },
        });
    });
});

jQuery(document).ready(function ($) {
    $(document).on("change", 'input[name="make_cart_a_sub"]', function () {
        $(".make-cart-subscription").addClass("loading");
        var isSub = $(this).is(":checked");

        // Slide down or up the .delivery element based on checkbox state
        if (isSub) {
            $(".delivery").slideDown();
        } else {
            $(".delivery").slideUp();
        }

        // Data to be sent in the AJAX request
        var dataToSend = {
            make_order_a_subscription: isSub ? "yes" : "no",
            action: "set_subscription_session",
        };

        function setSubscriptionSession(data, retryCount = 0) {
            $.ajax({
                type: "POST",
                url: wc_cart_fragments_params.ajax_url,
                data: data,
                success: function () {
                    checkSubscriptionSession(data, retryCount);
                },
            });
        }

        function checkSubscriptionSession(originalData, retryCount) {
            $.ajax({
                type: "POST",
                url: wc_cart_fragments_params.ajax_url,
                data: {
                    action: "get_subscription_session", // Ensure this action returns the 'make_order_a_subscription' session variable
                },
                success: function (response) {
                    var responseData = JSON.parse(response);
                    if (responseData.make_order_a_subscription == "reset")
                        responseData.make_order_a_subscription = "no";
                    if (responseData.make_order_a_subscription !== originalData.make_order_a_subscription) {
                        if (retryCount < 5) {
                            setSubscriptionSession(originalData, retryCount + 1);
                        } else {
                            console.error("Maximum retries reached. Session variable might not be set correctly.");
                        }
                    } else {
                        update_cart();
                    }
                },
            });
        }
        setSubscriptionSession(dataToSend);
    });

    function update_cart() {
        let $update_cart = $('[name="update_cart"]');
        $update_cart.removeAttr("disabled");
        $update_cart.trigger("click");
    }

    $(document).on("click", ".make-cart-subscription .delivery a", function (e) {
        e.preventDefault();
        $(".delivery a").removeClass("months--active");
        $(this).addClass("months--active");
        $(".make-cart-subscription").addClass("loading");

        var frequency = $(this).attr("frequency");
        var period = $(this).attr("period");
        var label = frequency > 1 ? frequency + " " + period + "s" : period;

        $(".make-cart-subscription .subscription-period").text(label);

        var dataToSend = {
            action: "set_subscription_session",
            frequency: frequency,
            period: period,
        };

        function setSessionData(data, retryCount = 0) {
            $.ajax({
                type: "POST",
                url: wc_cart_fragments_params.ajax_url,
                data: data,
                success: function () {
                    checkSessionData(data, retryCount);
                },
            });
        }

        function checkSessionData(originalData, retryCount) {
            $.ajax({
                type: "POST",
                url: wc_cart_fragments_params.ajax_url,
                data: {
                    action: "get_subscription_session",
                },
                success: function (response) {
                    var responseData = JSON.parse(response);

                    if (
                        responseData.frequency !== originalData.frequency ||
                        responseData.period !== originalData.period
                    ) {
                        if (retryCount < 5) {
                            setSessionData(originalData, retryCount + 1);
                        }
                    } else {
                        update_cart();
                    }
                },
            });
        }

        setSessionData(dataToSend);
    });

    function updateButtonState() {
        // Check if the input has any value
        if ($('input[name="coupon_code"]').val()) {
            // If there is a value, remove the 'disabled' attribute from the button
            $('button[name="apply_coupon"]').removeAttr("disabled");
        } else {
            // If the input is empty, add the 'disabled' attribute back to the button
            $('button[name="apply_coupon"]').attr("disabled", "disabled");
        }
    }

    $(document).on("input change", 'input[name="coupon_code"]', updateButtonState);
});
