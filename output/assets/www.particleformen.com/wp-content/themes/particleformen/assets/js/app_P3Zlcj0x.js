if (!String.prototype.padStart) {
    String.prototype.padStart = function padStart(targetLength, padString) {
        targetLength = targetLength >> 0;
        padString = String(padString || " ");
        if (this.length > targetLength) {
            return String(this);
        } else {
            targetLength = targetLength - this.length;
            if (targetLength > padString.length) {
                padString += padString.repeat(targetLength / padString.length);
            }
            return padString.slice(0, targetLength) + String(this);
        }
    };
}

(function ($) {
    $(function () {
        $(document.body).on("click", ".lp-button.big-button", function () {
            document.cookie =
                "wpe-us=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=." + window.location.hostname;
        });

        $(document.body).on("wc_cart_emptied", function () {
            window.location.href = window.location.href + "?removed";
        });

        $(".language .language-sub-menu li a").on("click", function () {
            let $this = $(this);

            Cookies.set("wpe-us", $this.find("span").text().trim(), {
                expires: 1,
                domain: "." + window.location.hostname.replace("www.", ""),
            });

            Cookies.set("wpe-us", $this.find("span").text().trim(), {
                expires: 1,
                domain: "." + window.location.hostname,
            });

            Cookies.set("wp-wpml_current_language", $this.find("span").text().trim(), {
                expires: 1,
                domain: window.location.hostname,
            });

            Cookies.set("wp-wpml_current_language", $this.find("span").text().trim(), {
                expires: 1,
                domain: "." + window.location.hostname,
            });
        });

        function syncPaymentButtons() {
            var method = $("input[name=payment_method]:checked").val();
            var $placeOrderRow = $(".form-row.place-order");
            var $paypalContainer = $placeOrderRow.find(".wc-braintree-paypal-button-container");
            var $gpayDiv = $placeOrderRow.find("#gpay-button-online-api-id").closest("div");
            if (!$gpayDiv.length && !$paypalContainer.length) return;

            if (method === "braintree_googlepay") {
                $gpayDiv.css("display", "block");
                $paypalContainer.css("display", "none");
            } else if (method === "braintree_paypal") {
                $gpayDiv.css("display", "none");
            } else {
                $gpayDiv.css("display", "none");
                $paypalContainer.css("display", "none");
            }
        }

        $(document.body).on("update_checkout", function () {
            $(document.body).removeClass("checkout_place_order");
            checkApplepay();
        });

        $(document.body).on("updated_checkout", function () {
            $(document.body).removeClass("checkout_place_order");
            checkApplepay();
            setTimeout(syncPaymentButtons, 200);
        });

        $(document.body).on("checkout_error", function () {
            $(document.body).removeClass("checkout_place_order");
            checkApplepay();
        });

        // Restore current-menu-item highlight after nav menu HTML caching.
        // The cached HTML has no active classes; we match by pathname so WPML
        // language prefixes (/de/, /ja/, etc.) are handled automatically.
        (function () {
            var currentPath = window.location.pathname.replace(/\/$/, '') || '/';
            $('.menu-topmenu-container .menu > li > a').each(function () {
                var linkPath = $(this).attr('href') || '';
                try { linkPath = new URL(linkPath).pathname; } catch (e) {}
                linkPath = linkPath.replace(/\/$/, '') || '/';
                if (linkPath === currentPath) {
                    $(this).closest('li').addClass('current-menu-item');
                }
            });
        })();

        let $user_time = $("#user_time");
        if ($user_time.length > 0) {
            setInterval(function () {
                let $date = new Date(),
                    $y = "" + $date.getFullYear(),
                    $m = "" + ($date.getMonth() + 1),
                    $d = "" + $date.getDate(),
                    $h = "" + $date.getHours(),
                    $min = "" + $date.getMinutes(),
                    $s = "" + $date.getSeconds(),
                    $z = "" + $date.toString().match(/([-\+][0-9]+)\s/)[1];
                $user_time.val(
                    $y +
                        "-" +
                        $m.padStart(2, "0") +
                        "-" +
                        $d.padStart(2, "0") +
                        "T" +
                        $h.padStart(2, "0") +
                        ":" +
                        $min.padStart(2, "0") +
                        ":" +
                        $s.padStart(2, "0") +
                        ".000" +
                        $z[0] +
                        $z[1] +
                        $z[2] +
                        ":00",
                );
            }, 500);
        }

        function checkForm(addInvalidClass = true) {
            let $elements = $(".validate-required"),
                $boolean = true;
            if ($elements.length > 0) {
                $elements.each(function () {
                    let $this = $(this),
                        $div = $this.closest(".shipping_address"),
                        $need = true;
                    if ($div.length > 0) {
                        if (!$("#ship-to-different-address-checkbox").prop("checked")) {
                            $need = false;
                        }
                    }

                    if ($boolean && $need) {
                        if ($this.hasClass("woocommerce-invalid")) {
                            $boolean = false;
                            this.scrollIntoView({ block: "center", inline: "center" });
                        } else {
                            $this.find("input, select").each(function () {
                                let $el_this = $(this);
                                if (!$el_this.val()) {
                                    if (addInvalidClass) $el_this.closest("p").addClass("woocommerce-invalid");
                                    $boolean = false;
                                    this.scrollIntoView({ block: "center", inline: "center" });
                                } else {
                                    $el_this.closest("p").removeClass("woocommerce-invalid");
                                }
                            });
                        }
                    }
                });
            }

            return $boolean;
        }

        $(document.body).on("change", "input[name=payment_method]", function () {
            let $this = $(this);
            let method = $this.val();

            if (method === "braintree_venmo") {
                $(".custom-payment_methods").hide();
            } else {
                $(".custom-payment_methods").show();
            }

            syncPaymentButtons();
        });

        $(document.body).on("click", "#payment #place_order, #woo_pp_ec_button_checkout", function () {
            if (!checkForm()) {
                return false;
            }
        });

        ["billing", "shipping"].forEach(function (type) {
            let input = $("#" + type + "_phone");

            if (input.length > 0 && typeof window.intlTelInput === "function") {
                window["iti_" + type] = window.intlTelInput(input.get(0), {
                    geoIpLookup: function (callback) {
                        $.ajax({
                            url: "/wp-content/themes/particleformen/lib/ipinfo.php?" + new Date().getTime(),
                            success: function (response) {
                                let $country = $("#" + type + "_country"),
                                    countryCode = response.code.toUpperCase();

                                if ($country.length > 0 && !$country.val()) {
                                    $country.val(countryCode);
                                    $country.trigger("change");
                                }
                                callback(countryCode);
                            },
                        });
                    },
                    initialCountry: "auto",
                    preferredCountries: ["us", "gb", "fr", "es", "ca", "de", "il"],
                    utilsScript: "/wp-content/themes/particleformen/assets/int-phone/utils.js",
                });
            }
        });

        $(document.body).on("click", function (e) {
            let $div = $(e.target);
            if ($div.hasClass("need-check")) {
                checkForm();
            }
        });

        $(document.body).on("click", ".wc_payment_methods.payment_methods.methods li", function () {
            let userAgent = navigator.userAgent,
                $isSafari =
                    /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) &&
                    /AppleWebKit/i.test(navigator.userAgent) &&
                    !/CriOS|Chrome|FxiOS/i.test(navigator.userAgent),
                $applepay = $("li.payment_method_braintree_applepay"),
                $button = $(".apple-pay-button");

            if ($button.length > 0) {
                $button = $button.closest("div");
            }
            if ($isSafari && $applepay.length > 0) {
                if (!checkForm()) {
                    $applepay.addClass("need-check");
                    $button.addClass("need-check");
                }
            }

        });

        function checkApplepay() {
            let userAgent = navigator.userAgent,
                $isSafari =
                    /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) &&
                    /AppleWebKit/i.test(navigator.userAgent) &&
                    !/CriOS|Chrome|FxiOS/i.test(navigator.userAgent),
                $applepay = $("li.payment_method_braintree_applepay"),
                $googlepay = $("li.payment_method_braintree_googlepay"),
                $gpay_button = $(".gpay-card-info-container"),
                $button = $(".apple-pay-button");

            if ($gpay_button.length > 0) {
                $gpay_button = $gpay_button.closest("div");
            }
            if ($button.length > 0) {
                $button = $button.closest("div");
            }

            if (!$isSafari) {
                if ($googlepay.length > 0) {
                    if (!checkForm(false)) {
                        $googlepay.addClass("need-check");
                        $gpay_button.addClass("need-check");
                    } else {
                        $googlepay.removeClass("need-check");
                        if ($googlepay.find("input").is(":checked")) {
                            $gpay_button.removeClass("need-check");
                        }
                    }
                } else {
                    $googlepay.addClass("need-check");
                    $gpay_button.addClass("need-check");
                }
            } else {
                $googlepay.addClass("need-hide");
            }

            if ($applepay.length > 0 && !$isSafari) {
                $applepay.addClass("need-hide");
            } else {
                if ($applepay.length > 0 && $isSafari) {
                    if ($applepay.find("input").is(":checked")) {
                        if (!checkForm()) {
                            $applepay.addClass("need-check");
                            $button.addClass("need-check");
                        } else {
                            $applepay.removeClass("need-check");
                            $button.removeClass("need-check");
                        }
                    }
                } else {
                    $applepay.addClass("need-check");
                }
            }

            let isAndroid = /Android/i.test(userAgent),
                isiOS = /iPhone|iPad|iPod/i.test(userAgent),
                androidIosBlock = $(".payment_method_braintree_venmo");

            if (androidIosBlock.length > 0) {
                if (!isAndroid && !isiOS) {
                    androidIosBlock.hide();
                } else {
                    androidIosBlock.show();
                }

                if (androidIosBlock.find("input").is(":checked")) {
                    $(".custom-payment_methods").hide();
                } else {
                    $(".custom-payment_methods").show();
                }
            }
        }

        $(document.body).on("change", ".validate-required", function () {
            checkApplepay();
        });

        $(document.body).on("update_checkout", function () {
            let $country = $("#billing_country").val();

            if ($.inArray($country, ["US", "UK", "GB", "CA", "AU"]) > -1) {
                $("#kl_sms_consent_checkbox_field").addClass("show");
                if ($("#kl_sms_consent_checkbox").is(":checked")) {
                    $("#klavio-settings-sms").addClass("show");
                }
            } else {
                $("#kl_sms_consent_checkbox_field").removeClass("show");
                $("#klavio-settings-sms").removeClass("show");
            }
        });

        $(document.body).on("change", "#kl_sms_consent_checkbox", function () {
            let $country = $("#billing_country").val(),
                $this = $(this);

            if ($.inArray($country, ["US", "UK", "GB", "CA", "AU"]) > -1) {
                if ($this.is(":checked")) {
                    $("#klavio-settings-sms").addClass("show");
                } else {
                    $("#klavio-settings-sms").removeClass("show");
                }
            }
        });

        $(document).ajaxSuccess(function (event, request, settings) {
            if (settings.url == "/?wc-ajax=wfob_add_order_bump" || settings.url == "/?wc-ajax=wfob_remove_order_bump") {
                $(document.body).trigger("update_checkout");
            }
        });

        $("form.describe").on("submit", function (e) {
            e.preventDefault();

            const form = $(this);
            const button = form.find("button.submit");
            const formData = new FormData(form[0]);

            // Remove any old messages
            form.find(".success-message, .error-message").remove();

            // Insert empty live regions into the DOM BEFORE the AJAX call.
            // Screen readers register aria-live regions when they are mounted;
            // text changes that happen after mounting reliably trigger announcements.
            // Setting text on an unmounted element and then inserting it does NOT.
            const successMessage = $('<p class="success-message" role="status" aria-live="polite" aria-atomic="true"></p>');

            const errorMessage   = $('<p class="error-message" role="alert" aria-live="assertive" aria-atomic="true"></p>');
            button.after(errorMessage).after(successMessage);

            if (typeof woocommerce_params !== "undefined") {
                button.addClass("loading");

                $.ajax({
                    url: woocommerce_params.ajax_url,
                    data: formData,
                    type: "POST",
                    contentType: false,
                    processData: false,
                    cache: false,
                    dataType: "json",

                    success: function (data) {
                        form.get(0).reset();
                        // Text change on a mounted live region triggers announcement
                        successMessage.text("Subscribed successfully!");

                        setTimeout(() => {
                            successMessage.fadeOut(400, () => successMessage.remove());
                        }, 3000);
                    },

                    error: function (xhr) {
                        const msg =
                            (xhr.responseJSON && (xhr.responseJSON.data || xhr.responseJSON.message)) ||
                            "Something went wrong. Please try again.";
                        errorMessage.text(msg);

                        setTimeout(() => {
                            errorMessage.fadeOut(400, () => errorMessage.remove());
                        }, 5000);
                    },

                    complete: function () {
                        button.removeClass("loading");
                    },
                });
            }

            return false;
        });

        $(document.body).on("wc_fragments_refreshed", function () {
            selectInit();
        });

        if ($("square-placement").length > 0 && typeof $afterpay_paragraph !== "undefined") {
            $.ajax({
                url: "/wp-content/themes/particleformen/lib/ipinfo.php?" + new Date().getTime(),
                success: function (response) {
                    let $country_code = response.code;
                    if ($.inArray($country_code.toUpperCase(), $afterpay_paragraph) === -1) {
                        $("square-placement").hide();
                    } else {
                        $("square-placement").show();
                    }
                },
            });
        }

        selectInit();

        function selectInit() {
            $("select.custom-select").each(function () {
                let $this = $(this),
                    classes = $this.attr("class"),
                    template = '<div class="' + classes + '">',
                    $parent = $this.parent(),
                    $custom = $parent.find("div.custom-select");

                if ($custom.length > 0) {
                    $custom.remove();
                }

                if (typeof $this.attr("value") != "undefined") {
                    const currentVal = $this.attr("value");
                    template +=
                        '<button class="custom-select-trigger btn-reset"' +
                        ' aria-haspopup="listbox"' +
                        ' aria-expanded="false"' +
                        ' aria-label="Select quantity: ' + currentVal + '">' +
                        currentVal + "</button>";
                    template += '<div class="custom-options" role="listbox" aria-label="Quantity">';
                    $this.find("option").each(function () {
                        const value = $(this).attr("value");
                        const text = $(this).text();
                        const isSelected = value === currentVal;

                        // singular / plural logic
                        const unitLabel = value === "1" ? "unit" : "units";

                        template +=
                            '<button class="custom-option btn-reset" ' +
                            'role="option" ' +
                            'aria-selected="' + isSelected + '" ' +
                            'data-value="' +
                            value +
                            '" ' +
                            'aria-label="' +
                            text +
                            " " +
                            unitLabel +
                            '">' +
                            text +
                            "</button>";
                    });
                    template += "</div></div>";

                    if (!$this.closest(".custom-select-wrapper").length) {
                        $this.wrap('<div class="custom-select-wrapper"></div>');
                    }
                    $this.hide();
                    $this.after(template);
                }
            });
        }

        $(".custom-option:first-of-type").hover(
            function () {
                $(this).parents(".custom-options").addClass("option-hover");
            },
            function () {
                $(this).parents(".custom-options").removeClass("option-hover");
            },
        );

        $(document.body).on("click", ".custom-select-trigger", function (e) {
            e.preventDefault();
            const $trigger = $(this);
            const $select = $trigger.parents(".custom-select");
            $("html").one("click", function () {
                $(".custom-select").removeClass("opened");
                $(".custom-select-trigger").attr("aria-expanded", "false");
            });
            $select.toggleClass("opened");
            $trigger.attr("aria-expanded", $select.hasClass("opened") ? "true" : "false");
            e.stopPropagation();
        });

        $(document.body).on("click", ".review-scroll", function () {
            let id = $(this).attr("href");
            if (id.length > 1) {
                let $id = $(id);
                if (!$id.length) {
                    return;
                }

                let pos = $id.offset().top;
                $("body, html").animate({
                    scrollTop: pos - 150,
                });
            }
            return false;
        });

        $(document.body).on("click", ".custom-option", function () {
            const $option = $(this);

            // ────── Subscription Plan Handling ──────
            if ($option.hasClass("custom-option-subscription")) {
                const $select = $option.closest(".pfm-sub-plan-select");
                $.post(
                    wc_cart_fragments_params.ajax_url,
                    {
                        action: "pfm_update_subscription_plan",
                        cart_item_key: $select.data("cart-key"),
                        subscription_frequency: $option.data("frequency"),
                        subscription_period: $option.data("period"),
                    },
                    () => console.log("✅ Subscription updated."),
                );

                const $subTrigger = $option.closest(".custom-select").find(".custom-select-trigger");
                $subTrigger.text($option.text()).attr("aria-expanded", "false");
                $option.attr("aria-selected", "true").siblings("[role='option']").attr("aria-selected", "false");
                return;
            }

            // ────── Quantity Change Handling ──────
            const $wrapper = $option.closest(".custom-select-wrapper");
            const $select = $wrapper.find("select");
            const $tr = $option.closest(".woocommerce-cart-form__cart-item");
            const $updateBtn = $('[name="update_cart"]');

            const oldQty = parseInt($select.val(), 10);
            const newQty = parseInt($option.data("value"), 10);
            const cartKey = ($select.attr("name").match(/cart\[([a-f0-9]+)\]\[qty\]/) || [])[1];

            if (!cartKey || oldQty === newQty) return;

            // Update UI
            $select.val(newQty);
            $option.addClass("selection").siblings().removeClass("selection");
            $option.attr("aria-selected", "true").siblings("[role='option']").attr("aria-selected", "false");
            const $customSelect = $option.closest(".custom-select");
            $customSelect.removeClass("opened")
                .find(".custom-select-trigger")
                .text(newQty)
                .attr("aria-expanded", "false")
                .attr("aria-label", "Select quantity: " + newQty);

            if (newQty > oldQty) sendQuantityToDataLayer($tr, newQty - oldQty);

            const triggerUpdate = () => $updateBtn.prop("disabled", false).trigger("click");

            // If decreasing quantity, do silent backend update first

            triggerUpdate();
        });

        let $placeholder = $(".tabs-placeholder");
        if ($placeholder.length > 0) {
            $placeholder.on("click", function (e) {
                $cont = $(this).closest(".tabs-mobile");
                $cont.toggleClass("open");
                $(".tabs-list__ul").toggle();
            });

            $(".tabs-list__ul li").on("click", function (e) {
                e.preventDefault();
                if ($(this).hasClass("is-title")) return;

                let index = $(this).parent().index();

                $(".tabs-placeholder span").text($(this).text()).css("opacity", "1");

                //$(".tabs-list__ul").find("li").eq(index).prependTo(".tabs-list__ul");
                $(".tabs-list__ul").toggle();
            });

            $("select").on("change", function (e) {
                $(".tabs-placeholder span").text(this.value);
                $(this).animate({ width: $(".tabs-placeholder").width() + "px" });
            });
        }

        $(".header .sub-menu li").hover(function () {
            $(this).addClass("item-menu--active").siblings().removeClass("item-menu--active");
        });

        $(document.body).on("click", ".drd-head", function (e) {
            e.preventDefault();
            $(this).toggleClass("drd-head--active");
            var expanded = $(this).hasClass("drd-head--active");
            $(this).attr("aria-expanded", expanded ? "true" : "false");

            $(".drd-body").slideToggle();
        });

        //slider reviews

        if (document.querySelector(".helpful-review-slider")) {
            const swiperReview = new Swiper(".helpful-review-slider", {
                spaceBetween: 20,
                pagination: {
                    el: ".helpful-pagination",
                },

                // Navigation arrows
                navigation: {
                    nextEl: ".helpful-next",
                    prevEl: ".helpful-prev",
                },
            });
        }

        if (document.querySelector(".swiper-press")) {
            const swiperPress = new Swiper(".swiper-press", {
                spaceBetween: 20,
                pagination: {
                    el: ".press-pagination",
                },

                // Navigation arrows
                navigation: {
                    nextEl: ".press-next",
                    prevEl: ".press-prev",
                },

                breakpoints: {
                    320: {
                        slidesPerView: 1.05,
                    },
                    992: {
                        slidesPerView: 1.5,
                    },
                    1200: {
                        slidesPerView: 2.23,
                    },
                },
            });
        }

        if (document.querySelector(".slider-press-mobile")) {
            new Swiper(".slider-press-mobile", {
                loop: true,
                pagination: {
                    el: ".press-mobile-pagination",
                },
                navigation: {
                    nextEl: ".press-mobile-next",
                    prevEl: ".press-mobile-prev",
                },
            });
        }
        var $ing_swiper;
        var $reasons_swiper;
        if ($(".ingredients__wrapper.mobile").length > 0) {
            $ing_swiper = new Swiper(".ingredients__wrapper.mobile", {
                loop: true,
                slidesPerView: 1,
                pagination: {
                    el: ".ingredients-pagination",
                },
            });
        }

        if ($(".reasons__wrapper.mobile").length > 0) {
            $reasons_swiper = new Swiper(".reasons__wrapper.mobile", {
                loop: true,
                slidesPerView: 1,
                spaceBetween: 30,
                pagination: {
                    el: ".reasons-pagination",
                },
            });
        }

        if ($(".how-use__wrapper.mobile").length > 0) {
            new Swiper(".how-use__wrapper.mobile", {
                loop: true,
                slidesPerView: 1,
                spaceBetween: 30,
                pagination: {
                    el: ".how-use-pagination",
                },
            });
        }
        var $more_swiper;
        if (document.querySelector(".slider-more-product")) {
            $more_swiper = new Swiper(".slider-more-product", {
                speed: 400,
                spaceBetween: 30,
                pagination: {
                    el: ".more-product-pagination",
                },
                breakpoints: {
                    320: {
                        slidesPerView: 1,
                    },
                    1200: {
                        slidesPerView: 2,
                    },
                },
            });
        }

        $(document.body).on("click", ".order-table-sum__cupone .show-coupon-btn", function (e) {
            e.preventDefault();
            $(this).hide();
            $(".cupon-code").show();
        });

        $(".language > li button.language-toggle").on("click", function () {
            var $btn = $(this);
            var expanded = $btn.attr("aria-expanded") === "true";
            $btn.attr("aria-expanded", expanded ? "false" : "true");
            $btn.closest(".language").toggleClass("language--active", !expanded);
        });

        $(window).on("load", function () {
            $(document.body).trigger("update_checkout");
        });

        // Your existing array of Swiper instances, some of which might be undefined
        const swipers = [$ing_swiper, $reasons_swiper, $more_swiper];

        // Filter out undefined swiper instances
        const definedSwipers = swipers.filter((swiper) => swiper !== undefined);

        // Function to start/stop autoplay based on visibility
        const toggleAutoplay = (entries, observer) => {
            entries.forEach((entry) => {
                const swiper = definedSwipers.find((s) => s.el === entry.target);
                if (swiper) {
                    if (entry.isIntersecting) {
                        swiper.autoplay.start();
                        swiper.params.autoplay = {
                            delay: 3000,
                            disableOnInteraction: false,
                        };
                    } else {
                        swiper.autoplay.stop();
                    }
                }
            });
        };

        // Create an IntersectionObserver only if there are defined swipers
        if (definedSwipers.length > 0) {
            const observer = new IntersectionObserver(toggleAutoplay, {
                root: null, // observing for viewport
                threshold: 0.1, // percentage of target's visibility
            });

            definedSwipers.forEach((swiper) => observer.observe(swiper.el));
        }
    });
})(jQuery);

// burger – minimal + a11y-safe
const burger = document.querySelector(".burger");
const mobileMenu = document.querySelector(".mobile-menu");
const closeMenu = document.querySelector(".close-menu");

if (burger && mobileMenu && closeMenu) {
    // initial state: hidden = not focusable
    mobileMenu.setAttribute("inert", "");
    mobileMenu.setAttribute("aria-hidden", "true");

    burger.addEventListener("click", () => {
        mobileMenu.classList.add("mobile-menu--open");
        burger.classList.add("burger--open");
        document.body.style.overflowY = "hidden";

        // enable interaction
        mobileMenu.removeAttribute("inert");
        mobileMenu.setAttribute("aria-hidden", "false");
    });

    closeMenu.addEventListener("click", () => {
        mobileMenu.classList.remove("mobile-menu--open");
        burger.classList.remove("burger--open");
        document.body.style.overflowY = "auto";

        // disable interaction
        mobileMenu.setAttribute("inert", "");
        mobileMenu.setAttribute("aria-hidden", "true");
    });
}

//scroll menu

let scrollpos = window.scrollY;
const header = document.querySelector(".header");
const header_height = 15;

const add_class_on_scroll = () => header.classList.add("header__fixed");
const remove_class_on_scroll = () => header.classList.remove("header__fixed");

window.addEventListener("scroll", function () {
    scrollpos = window.scrollY;

    const topstrip = document.querySelector(".topstrip");
    if (topstrip) {
        if (scrollpos >= header_height) {
            add_class_on_scroll();
            topstrip.classList.add("hidden");
        } else {
            remove_class_on_scroll();
            topstrip.classList.remove("hidden");
        }
    }
});

// tabs
const tabs = document.querySelector(".tabs");
const tabsBtn = document.querySelectorAll(".tabs__btn");
const tabsContent = document.querySelectorAll(".tabs__content");

if (tabs) {
    tabs.addEventListener("click", (e) => {
        if (e.target.classList.contains("tabs__btn")) {
            const tabsPath = e.target.dataset.tabsPath;

            tabsBtn.forEach((el) => {
                el.classList.remove("tabs__btn--active");
            });

            document.querySelector(`[data-tabs-path="${tabsPath}"]`).classList.add("tabs__btn--active");

            e.target.classList.add("tabs__btn--active");

            tabsHandler(tabsPath);
        }
    });
}

const tabsHandler = (tabsPath) => {
    tabsContent.forEach((el) => {
        el.classList.remove("tabs__content--active");
    });
    document.querySelector(`[data-tabs-target="${tabsPath}"]`).classList.add("tabs__content--active");
};

const accordItems = document.querySelectorAll(".accordion__top");

accordItems.forEach((item) => {
    item.addEventListener("click", function () {
        const bottomContent = item.parentNode.querySelector(".accordion__bottom");

        item.toggleAttribute("data-accordion-open");
        item.toggleAttribute("data-accordion-close");
        bottomContent.classList.toggle("accordion__bottom--active");
        item.setAttribute("aria-expanded", item.hasAttribute("data-accordion-open") ? "true" : "false");
    });
});

//dropdown open

const drpDown = document.querySelectorAll(".drp-down");

drpDown.forEach((elem) => {
    elem.addEventListener("click", () => {
        elem.classList.toggle("opened");
    });
});

//dropdown form

//input date

var $_date = document.getElementById("input-date");

if ($_date) {
    function checkValue(str, max) {
        if (str.charAt(0) !== "0" || str == "00") {
            var num = parseInt(str);
            if (isNaN(num) || num <= 0 || num > max) num = 1;
            str = num > parseInt(max.toString().charAt(0)) && num.toString().length == 1 ? "0" + num : num.toString();
        }
        return str;
    }

    $_date.addEventListener("input", function (e) {
        this.type = "text";
        var input = this.value;
        if (/\D\/$/.test(input)) input = input.substring(0, input.length - 3);
        var values = input.split("/").map(function (v) {
            return v.replace(/\D/g, "");
        });
        if (values[0]) values[0] = checkValue(values[0], 12);
        var output = values.map(function (v, i) {
            return v.length == 2 && i < 2 ? v + " / " : v;
        });

        this.value = output.join("").substring(0, 7);
    });

    $_date.addEventListener("blur", function (e) {
        this.type = "text";
        var input = this.value;
        var values = input.split("/").map(function (v, i) {
            return v.replace(/\D/g, "");
        });
        var output = "";

        if (values.length == 2) {
            var year = values[1].length !== 1 ? parseInt(values[1]) + 2000 : parseInt(values[1]);
            var month = parseInt(values[0]) - 1;
            var d = new Date(year, month);
            if (!isNaN(d)) {
                var dates = [d.getMonth() + 1, d.getFullYear()];
                output = dates
                    .map(function (v) {
                        v = v.toString();
                        return v.length == 1 ? "0" + v : v;
                    })
                    .join(" / ");
            }
        }
        this.value = output;
    });
}

document.addEventListener("DOMContentLoaded", function () {
    var emailField = document.getElementById("billing_email");
    if (emailField) {
        var originalEmailValue = emailField.value; // Store the initial email value
        var isUserEditing = false;

        var setUserEditing = function () {
            isUserEditing = true; // User starts editing
        };

        emailField.addEventListener("click", setUserEditing);

        emailField.addEventListener("input", function () {
            if (isUserEditing) {
                originalEmailValue = this.value;
            } else {
                this.value = originalEmailValue;
            }
        });

        emailField.addEventListener("blur", function () {
            isUserEditing = false; // Reset the editing flag on blur
        });
    }
});

document.addEventListener("DOMContentLoaded", function () {
    // Select all video containers and play buttons
    var videoContainers = document.querySelectorAll("section.product-video-block .video");
    var playButtons = document.querySelectorAll("section.product-video-block .play-button");

    if (videoContainers.length === 0) return;

    // Initialize an array to keep track of initialized videos
    var videosInitialized = Array(videoContainers.length).fill(false);

    function initializeVideo(videoContainer, videoUrl, index) {
        var video = document.createElement("video");
        video.setAttribute("loop", "");
        video.setAttribute("playsinline", "");
        video.id = "product-video-block-video-" + index;
        video.src = videoUrl;

        // Set initial style for smooth transition
        video.style.position = "absolute";
        video.style.opacity = "0";
        video.style.width = "100%";
        video.muted = true;
        video.setAttribute("muted", "");

        // Append video without removing placeholder image
        videoContainer.appendChild(video);

        // Mark video as initialized to prevent multiple initializations
        videosInitialized[index] = true;

        // Event listener for when video data is loaded
        video.addEventListener("loadeddata", function () {
            var placeholderImage = videoContainer.querySelector("img");
            if (placeholderImage) {
                videoContainer.removeChild(placeholderImage);
            }
            video.style.position = "static";
            video.style.opacity = "1";
        });

        return video;
    }

    // Use IntersectionObserver so full-screen sections also trigger correctly.
    // The old scroll+getBoundingClientRect approach required 100% visibility,
    // which is impossible for a full-screen element. 50% threshold works for any size.
    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            var videoContainer = entry.target;
            var index = Array.prototype.indexOf.call(videoContainers, videoContainer);
            var playButton = playButtons[index];
            var ratio = Math.round(entry.intersectionRatio * 100);

            if (entry.isIntersecting) {
                // Initialize video on first visibility
                if (!videosInitialized[index]) {
                    var videoUrl = videoContainer.getAttribute("video-src");
                    if (!videoUrl) {
                        console.warn("[product-video-block] Container", index, "has no video-src attribute");
                        return;
                    }
                    initializeVideo(videoContainer, videoUrl, index);
                }

                var video = document.getElementById("product-video-block-video-" + index);
                if (video && video.paused) {
                    video.play().catch(function (err) {
                        console.warn("[product-video-block] play() failed for video", index, "-", err.message);
                    });
                    if (playButton) playButton.style.display = "none";
                }
            } else {
                if (videosInitialized[index]) {
                    var video = document.getElementById("product-video-block-video-" + index);
                    if (video && !video.paused) {
                        video.pause();
                    }
                }
            }
        });
    }, {
        root: null,
        threshold: 0.5 // trigger when at least 50% of the container is visible
    });

    videoContainers.forEach(function (videoContainer, index) {
        observer.observe(videoContainer);
    });
});

jQuery(function ($) {
    if ($("form.checkout").length > 0) {
        $("form.checkout").on("checkout_place_order", function () {
            $("html").addClass("checkout-processing");
        });

        $(document.body).on("checkout_error updated_checkout", function () {
            $("html").removeClass("checkout-processing");
        });
    }
});

jQuery(document).ready(function ($) {
    function updateBasketAriaLabel($basket) {
        var count = parseInt($basket.find(".shopping-basket__total").text().trim(), 10) || 0;
        var label = count === 0
            ? "Cart, empty"
            : "Cart, " + count + (count === 1 ? " item" : " items");
        $basket.attr("aria-label", label);
    }

    // WC cart-fragments applies cached fragments synchronously during its own
    // document.ready (before ours), so wc_fragments_refreshed events and
    // child-level observers are missed. Observe the stable .header__content
    // ancestor with childList+subtree — element replacements (outerHTML swaps)
    // are childList mutations, so characterData is not needed here and would
    // fire unnecessarily on every nav text node change.
    var ancestor = document.querySelector(".header__content") || document.body;
    new MutationObserver(function () {
        var $basket = $(".shopping-basket");
        if ($basket.length) updateBasketAriaLabel($basket.first());
    }).observe(ancestor, { childList: true, subtree: true });

    // Initial pass and belt-and-suspenders for late WC events
    $(".shopping-basket").each(function () { updateBasketAriaLabel($(this)); });
    $(document.body).on("wc_fragments_refreshed added_to_cart removed_from_cart", function () {
        $(".shopping-basket").each(function () { updateBasketAriaLabel($(this)); });
    });

    $(".shopping-basket").on("click", function (e) {
        var total = $(this).find(".shopping-basket__total").text().trim();
        if (total === "0" || total === "") {
            e.preventDefault();
            $(this).find(".message").removeAttr("hidden").addClass("visible");
        }
    });

    $(document).on("click", function (e) {
        if (!$(e.target).closest(".shopping-basket").length) {
            $(".shopping-basket .message").removeClass("visible").attr("hidden", "");
        }
    });
});

jQuery(document).ready(function ($) {
    var currentPageUrl = window.location.href.split("?")[0]; // Base URL without query parameters
    var searchParams = new URLSearchParams(window.location.search);
    var layout = searchParams.get("layout");
    var gv = searchParams.get("gv");

    var purchaseType = searchParams.get("purchase-type");
    var isSubscription = purchaseType === "subscription";

    if (purchaseType === "subscription") {
        updatePageContent("");
    }

    // Creating a unique Local Storage key using the base URL
    var localStorageKey = "layout_gifts_" + encodeURIComponent(currentPageUrl);

    function updatePageContent(layout) {
        $(".section-gifts-placeholder").remove();
        if (layout === "gifts") {
            if ($("section.product-cart-regular.tabs-layout").length) {
                // tabs-layout already renders the gift buy box — leave it visible
                $("section.product-cart-gifts").remove();
            } else {
                $("section.product-cart-gifts").show();
                $("section.product-cart-regular").remove();
            }
        } else {
            $("section.product-cart-gifts").remove();
            $("section.product-cart-regular").show();
        }
    }

    // Perform operations only if 'section.product-cart-gifts' exists on the page
    if ($("section.product-cart-gifts").length > 0 && !isSubscription) {
        if (layout === "gifts") {
            var expiration = new Date();
            expiration.setTime(expiration.getTime() + 48 * 60 * 60 * 1000); // Setting the clock for 48 hours into the future
            var giftLayoutData = { expires: expiration.toISOString(), gv: gv || "" };
            localStorage.setItem(localStorageKey, JSON.stringify(giftLayoutData));
            updatePageContent(layout);
        } else {
            var storedData = localStorage.getItem(localStorageKey);

            if (storedData) {
                var data = JSON.parse(storedData);
                var now = new Date();
                var expirationDate = new Date(data.expires);

                if (now < expirationDate) {
                    var restoredUrl = currentPageUrl + "?layout=gifts";
                    if (data.gv) restoredUrl += "&gv=" + encodeURIComponent(data.gv);

                    if (data.gv) {
                        // gv requires PHP to re-render the gift blocks — force a full reload
                        window.location.replace(restoredUrl);
                    } else {
                        // No variation: pre-rendered section is correct, just update URL
                        history.pushState(null, "", restoredUrl);
                        updatePageContent("gifts");
                    }
                } else {
                    updatePageContent(""); // Default layout when not 'gifts'
                }
            } else {
                updatePageContent(""); // Default layout when no data in Local Storage
            }
        }
    }

    if ($(".slider-product-cart-regular .swiper-product-thumbs").length > 0) {
        let swiperProductThumbs = new Swiper(".slider-product-cart-regular .swiper-product-thumbs", {
            slidesPerView: 4,
            spaceBetween: 14,
            freeMode: true,
            watchSlidesProgress: true,
            navigation: {
                nextEl: ".product-thumbs-prev",
                prevEl: ".product-thumbs-next",
            },
            breakpoints: {
                769: {
                    spaceBetween: 17,
                    direction: "vertical",
                },
            },
        });

        let swiperProductFull = new Swiper(".slider-product-cart-regular .swiper-product", {
            spaceBetween: 10,
            loop: true,
            autoHeight: true,
            calculateHeight: true,
            pagination: {
                el: ".product-cat-pagination",
                clickable: true,
            },
            thumbs: {
                swiper: swiperProductThumbs,
            },
            breakpoints: {
                769: {
                    autoHeight: false,
                    spaceBetween: 17,
                    direction: "vertical",
                },
            },
        });

        swiperProductFull.on("slideChange", function (swiper) {
            setTimeout(function () {
                let $currentSlide = $(swiper.el).find(".swiper-slide-active");
                let videoSrc = $currentSlide.attr("slide-video-src");
                if (videoSrc) {
                    $currentSlide.find("img").remove();

                    let videoElement = $("<video />", {
                        src: videoSrc,
                        autoplay: true,
                        controls: true,
                        height: "auto",
                        width: "100%",
                    }).appendTo($currentSlide);
                    $currentSlide.removeAttr("slide-video-src");
                }

                let $el = $(swiper.el),
                    $video_act = $el.find(".swiper-slide-active video"),
                    $video = $el.find("video");

                if ($video_act.length > 0) {
                    $video_act.get(0).play();
                } else if ($video.length > 0) {
                    $video.get(0).pause();
                }
            }, 10);
        });

        // Add keyboard accessibility for thumbnails
        $(".slider-product-cart-regular .swiper-product-thumbs .swiper-slide").each(function (index) {
            $(this)
                .attr("tabindex", "0")
                .attr("role", "button")
                .attr("aria-label", "View image " + (index + 1));

            $(this).on("keydown", function (e) {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    swiperProductFull.slideTo(index);
                }
            });
        });
    }

    if ($(".slider-product-cart-gifts .swiper-product-thumbs").length > 0) {
        const swiperProductThumbs = new Swiper(".slider-product-cart-gifts .swiper-product-thumbs", {
            slidesPerView: 4,
            spaceBetween: 14,
            freeMode: true,
            watchSlidesProgress: true,
            breakpoints: {
                769: {
                    spaceBetween: 17,
                    direction: "vertical",
                },
            },
        });

        let $pr_swipe = new Swiper(".slider-product-cart-gifts .swiper-product", {
            spaceBetween: 10,
            loop: true,
            autoHeight: true,
            calculateHeight: true,
            breakpoints: {
                769: {
                    autoHeight: false,
                    spaceBetween: 17,
                    direction: "vertical",
                },
            },
            thumbs: {
                swiper: swiperProductThumbs,
            },
            pagination: {
                el: ".swiper-pagination",
                clickable: true,
            },
        });

        $pr_swipe.on("slideChange", function (swiper) {
            setTimeout(function () {
                let $currentSlide = $(swiper.el).find(".swiper-slide-active");
                let videoSrc = $currentSlide.attr("slide-video-src");
                if (videoSrc) {
                    $currentSlide.find("img").remove();

                    let videoElement = $("<video />", {
                        src: videoSrc,
                        autoplay: true,
                        controls: true,
                        height: "auto",
                        width: "100%",
                    }).appendTo($currentSlide);
                    $currentSlide.removeAttr("slide-video-src");
                }

                let $el = $(swiper.el),
                    $video_act = $el.find(".swiper-slide-active video"),
                    $video = $el.find("video");

                if ($video_act.length > 0) {
                    $video_act.get(0).play();
                } else if ($video.length > 0) {
                    $video.get(0).pause();
                }
            }, 10);
        });

        // Add keyboard accessibility for thumbnails
        $(".slider-product-cart-gifts .swiper-product-thumbs .swiper-slide").each(function (index) {
            $(this)
                .attr("tabindex", "0")
                .attr("role", "button")
                .attr("aria-label", "View image " + (index + 1));

            $(this).on("keydown", function (e) {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    $pr_swipe.slideTo(index);
                }
            });
        });
    }
});

jQuery(document).ready(function ($) {
    // Check window width
    if ($(window).width() < 950) {
        // If window width is less than 950 pixels, add click event listener
        $(".faq-bluedark h4").on("click", function (e) {
            // Find the closest parent `.faq-bluedark__item`
            var closestItem = $(this).closest(".faq-bluedark__item");
            // Toggle the <p> element inside the found `.faq-bluedark__item`
            closestItem.toggleClass("open");
            closestItem.find("p").slideToggle();
        });
    }
});

jQuery(document).ready(function ($) {
    if ($("form.radio-buttons-p1").length === 0) return;

    $(".radio-buttons-p1 .wrapper-options .option").click(function () {
        $(this).addClass("active").siblings().removeClass("active");
        var activeIndex = $(this).index();
        var selectedQty = $(this).data("qty");
        $(this).closest("form").find('input[name="quantity"]').val(selectedQty);

        // Desktop behavior
        if ($(".tabs-info").length) {
            $(".tabs-info").animate({ opacity: 0 }, 500, function () {
                $(".tabs-info .tab").removeClass("active");
                $(".tabs-info .tab").eq(activeIndex).addClass("active");
                $(".tabs-info").animate({ opacity: 1 }, 500);
            });
        }

        // Mobile behavior
        if ($(this).find(".tab").length) {
            var $thisOption = $(this);
            var $thisTab = $thisOption.find(".tab");
            $(".radio-buttons-p1 .wrapper-options .option .tab").not($thisTab).slideUp();
            $thisTab.slideDown(function () {
                var headerHeight = $(".header__container").outerHeight(); // Adjust selector to match your fixed header
                window.scrollTo({
                    top: $thisOption.offset().top - headerHeight,
                    behavior: "smooth",
                });
            });
        }
    });
});

jQuery(document).ready(function ($) {
    if ($("form.radio-buttons-p2").length === 0) return;

    $(".radio-buttons-p2 .wrapper-options .option").click(function () {
        $(this).addClass("active").siblings().removeClass("active");

        var selectedQty = $(this).data("qty");
        var pricePerUnit = $(this).data("price-per-unit");
        var totalPrice = selectedQty * pricePerUnit;

        // Remove the decimal part if the total price is a whole number
        var displayPrice = totalPrice % 1 === 0 ? totalPrice : totalPrice.toFixed(2);

        $(this).closest("form").find('input[name="quantity"]').val(selectedQty);

        // Update the button price
        $(this).closest("form").find(".single_add_to_cart_button .price .price-number").text(displayPrice);
    });
});

jQuery(document).ready(function ($) {
    if ($(".price-block-regular").length === 0) return;
    const addToCartButton = document.querySelector(".single_add_to_cart_button.disabled");
    if (addToCartButton) {
        addToCartButton.addEventListener("click", (e) => {
            if (addToCartButton.classList.contains("disabled")) {
                e.preventDefault();
                addToCartButton.classList.add("show-tooltip");
            }
        });
    }

    // Select all elements with the class '.radio-buttons-style'
    const radioButtonsBlocks = document.querySelectorAll(".radio-buttons-style");

    const updateAllBlocks = (selectedQty, selectedSpecialPrice = "") => {
        radioButtonsBlocks.forEach((radioButtonsBlock) => {
            const priceBlocks = radioButtonsBlock.querySelectorAll(".th-products .th-products__item:not(.item-title)");

            priceBlocks.forEach((item) => {
                const qty = item.getAttribute("data-qty");
                if (qty === selectedQty) {
                    item.classList.add("active");
                    item.setAttribute("aria-checked", "true");
                    item.setAttribute("tabindex", "0");
                } else {
                    item.classList.remove("active");
                    item.setAttribute("aria-checked", "false");
                    item.setAttribute("tabindex", "-1");
                }
            });

            const qtyInput = radioButtonsBlock.querySelector('input[name="quantity"]');
            if (qtyInput) {
                qtyInput.value = selectedQty;
            }
            if (selectedSpecialPrice) {
                const spInput = radioButtonsBlock.querySelector('input[name="custom_price"]');
                if (spInput) {
                    spInput.value = selectedSpecialPrice;
                }
            }

            const addToCartButton = radioButtonsBlock.querySelector(".single_add_to_cart_button.disabled");
            if (addToCartButton) {
                addToCartButton.classList.remove("show-tooltip", "disabled");
            }
        });
    };

    // Add event listeners to all '.radio-buttons-style' elements
    radioButtonsBlocks.forEach((radioButtonsBlock) => {
        const priceBlocks = radioButtonsBlock.querySelectorAll(".th-products .th-products__item:not(.item-title)");

        priceBlocks.forEach((item) => {
            item.addEventListener("click", function (e) {
                e.preventDefault();
                e.stopPropagation();

                const selectedQty = item.getAttribute("data-qty");
                const selectedSpecialPrice = item.getAttribute("data-special-price");

                if (item.dataset.productId) {
                    document.querySelector('input[name="add-to-cart"]').value = item.dataset.productId;
                    document.querySelector('input[name="product_id"]').value = item.dataset.productId;
                }

                updateAllBlocks(selectedQty, selectedSpecialPrice);

                if (selectedQty == 999) {
                    document.querySelector('input[name="quantity"]').value = 1;
                }
            });
        });

        // Arrow key navigation for the radiogroup
        const group = radioButtonsBlock.querySelector(".th-products");
        if (group) {
            group.addEventListener("keydown", function (e) {
                const items = Array.from(group.querySelectorAll(".th-products__item:not(.item-title)"));
                const currentIndex = items.indexOf(document.activeElement);
                if (currentIndex === -1) return;

                let newIndex = -1;
                if (e.key === "ArrowRight" || e.key === "ArrowDown") {
                    newIndex = (currentIndex + 1) % items.length;
                } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
                    newIndex = (currentIndex - 1 + items.length) % items.length;
                }

                if (newIndex >= 0) {
                    e.preventDefault();
                    items[newIndex].click();
                    items[newIndex].focus();
                }
            });
        }
    });
});

jQuery(document).ready(function ($) {
    if (window.initThreeJS)
        window.initThreeJS("app", "https://particlestage.wpengine.com/wp-content/themes/particleformen/assets/3d/");
});

jQuery(document).ready(function ($) {
    if ($(".plans-layout-form").length === 0) return;

    $(".plans-layout-wrapper .plan-item").on("click", function () {
        var cont = $(this).closest(".plan-items");
        $(".plan-item", cont).removeClass("active");
        $(this).addClass("active");

        // Get the form that contains the hidden fields
        var form = $(this).closest("form");

        // Get the selected plan's values
        var purchaseType = $(this).data("purchase-type");
        var quantity = $(this).data("quantity");
        var planIndex = $(this).data("plan-index");
        var frequency = $(this).data("frequency");
        var period = $(this).data("period");

        // Update the hidden fields with the selected plan's values
        form.find('input[name="plan-index"]').val(planIndex);
        form.find('input[name="quantity"]').val(quantity);
        form.find('input[name="custom_sub"]').val(purchaseType === "subscription" ? 1 : "");
        form.find('input[name="custom_sub_product_page"]').val(purchaseType === "subscription" ? 1 : "");
        form.find('input[name="sub_frequency"]').val(frequency);
        form.find('input[name="sub_period"]').val(period);
    });
});

// DataLayerEvents
jQuery(document).ready(function ($) {
    $(".cart-bundles-sets__btn a.wfob-add-to-cart").click(function (e) {
        var $this = $(this);
        var productName = $this.data("product-name");
        var productId = $this.data("id");
        var productSku = $this.data("sku");
        var price = $this.data("price");
        var quantity = $this.data("qty") || 1;

        if (window.dataLayer) {
            // Clear previous ecommerce data
            dataLayer.push({ ecommerce: null });

            // Build the dataLayer object
            var dataLayerObject = {
                event: "pfm_add_to_cart",
                event_location: "Bundle and Save",
                ecommerce: {
                    items: [
                        {
                            item_name: productName || "Unknown Product",
                            item_id: (productId || "").toString(),
                            item_sku: (productSku || "").toString(),
                            item_variant: quantity.toString(),
                            item_stock_level: "in stock",
                            item_location: "Bundle and Save",
                            price: price || 0,
                            quantity: quantity,
                            item_purchase_type: "one time",
                            currency: jQuery("body").data("currency") || "USD",
                        },
                    ],
                },
            };

            window.dataLayer.push(dataLayerObject);
        } else {
            console.error("dataLayer is not defined.");
        }
    });

    $(".order-bump-popup .wfob-add-to-cart").click(function (e) {
        var $this = $(this);
        var productName = $this.data("product-name");
        var productId = $this.data("id");
        var productSku = $this.data("sku");
        var price = $this.data("price");
        var quantity = $this.data("qty") || 1;

        if ($this.hasClass("btn-popup-view-more")) item_location = "Bundle And Save Popup";
        else item_location = "Order Bump Popup";
        if (window.dataLayer) {
            // Clear previous ecommerce data
            dataLayer.push({ ecommerce: null });

            // Build the dataLayer object
            var dataLayerObject = {
                event: "pfm_add_to_cart",
                event_location: item_location,
                ecommerce: {
                    items: [
                        {
                            item_name: productName || "Unknown Product",
                            item_id: (productId || "").toString(),
                            item_sku: (productSku || "").toString(),
                            item_variant: quantity.toString(),
                            item_stock_level: "in stock",
                            item_location: item_location,
                            price: price || 0,
                            quantity: quantity,
                            item_purchase_type: "one time",
                            currency: jQuery("body").data("currency") || "USD",
                        },
                    ],
                },
            };

            // Push to dataLayer
            window.dataLayer.push(dataLayerObject);
        } else {
            console.error("dataLayer is not defined.");
        }
    });
});

function sendQuantityToDataLayer(tr, dif) {
    if (window.dataLayer) {
        dataLayer.push({ ecommerce: null });

        var productName = tr.data("product-name");
        var productId = tr.data("product-id");
        var productSku = tr.data("sku");
        var price = tr.data("price");
        var quantity = dif || 1;

        var dataLayerObject = {
            event: "pfm_add_to_cart",
            event_location: "Cart Quantity Increased",
            ecommerce: {
                items: [
                    {
                        item_name: productName || "Unknown Product",
                        item_id: (productId || "").toString(),
                        item_sku: (productSku || "").toString(),
                        item_variant: quantity.toString(),
                        item_stock_level: "in stock",
                        item_location: "Cart Quantity Increased",
                        price: price || 0,
                        quantity: quantity,
                        item_purchase_type: "one time",
                        currency: jQuery("body").data("currency") || "USD",
                    },
                ],
            },
        };

        // Push to dataLayer
        window.dataLayer.push(dataLayerObject);
    }
}

jQuery(document).ready(function ($) {
    $(document).on("click", ".checkout-button", function () {
        $(this).addClass("loading");
    });

    $(document).on("click", ".ec-upsell-add", function () {
        $(this).addClass("loading");
    });
});

jQuery(document).ready(function ($) {
    $(document.body).on("click", ".hero-video .button", function () {
        let pos = $(".product-cart").offset().top;
        $("body, html").animate({
            scrollTop: pos - 70,
        });
    });

    if ($(".hero-video").length && $(window).width() < 950) {
        function setHeroHeight() {
            $(".hero-video").css("height", `calc(${window.innerHeight}px - 100px)`);
        }
        setHeroHeight();
        $(window).on("resize orientationchange", function () {
            if ($(window).width() < 950) setHeroHeight();
        });
    }
});

jQuery(document).ready(function ($) {
    $(".anchor-link").on("click", function (e) {
        e.preventDefault(); // Prevent default link behavior

        // Get the target element ID from the class, removing "scroll-to-" to get the target's ID
        var targetClass = $(this)
            .attr("class")
            .split(" ")
            .find(function (cls) {
                return cls.startsWith("scroll-to-");
            });

        if (targetClass) {
            var target = "#" + targetClass.replace("scroll-to-", "");
            var offset = 100; // Adjust this offset as needed

            $("html, body").animate(
                {
                    scrollTop: $(target).offset().top - offset,
                },
                800,
            ); // Adjust the duration (800 ms) as needed
        }
    });
});

// ==== Countdown in a top stripe =====
document.addEventListener("DOMContentLoaded", function () {
    const countdownTimer = document.getElementById("countdown-timer");

    if (!countdownTimer) return;

    const endDateStr = countdownTimer.getAttribute("data-end-date");
    const initialDays = parseInt(countdownTimer.getAttribute("data-days"), 10) || 0;
    const initialHours = parseInt(countdownTimer.getAttribute("data-hours"), 10) || 0;
    const initialMinutes = parseInt(countdownTimer.getAttribute("data-minutes"), 10) || 0;
    const initialSeconds = parseInt(countdownTimer.getAttribute("data-seconds"), 10) || 0;

    let endDate;

    function calculateEndDate() {
        if (endDateStr) {
            const [day, month, year] = endDateStr.split("/").map(Number);
            return new Date(year, month - 1, day);
        } else if (initialDays || initialHours || initialMinutes || initialSeconds) {
            const now = new Date();
            now.setDate(now.getDate() + initialDays);
            now.setHours(now.getHours() + initialHours);
            now.setMinutes(now.getMinutes() + initialMinutes);
            now.setSeconds(now.getSeconds() + initialSeconds);
            return now;
        }
        return null;
    }

    function saveEndDateToLocalStorage() {
        localStorage.setItem("countdownEndTime", endDate.getTime());
    }

    function getEndDateFromLocalStorage() {
        const storedEndTime = localStorage.getItem("countdownEndTime");
        return storedEndTime ? new Date(parseInt(storedEndTime)) : null;
    }

    function updateCountdown() {
        const now = new Date();
        const timeRemaining = endDate - now;

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            countdownTimer.style.display = "none";
            localStorage.removeItem("countdownEndTime"); // Clear storage when finished
            return;
        }

        const days = Math.floor(timeRemaining / (1000 * 60 * 60 * 24));
        const hours = Math.floor((timeRemaining % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const minutes = Math.floor((timeRemaining % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((timeRemaining % (1000 * 60)) / 1000);

        countdownTimer.innerHTML = `
            <span class="countdown-days">
                <span class="countdown-value">${String(days).padStart(2, "0")}</span>
                <span class="countdown-label">DAY</span>
            </span>
            <span class="countdown-hours">
                <span class="countdown-value">${String(hours).padStart(2, "0")}</span>
                <span class="countdown-label">HRS</span>
            </span>
            <span class="countdown-minutes">
                <span class="countdown-value">${String(minutes).padStart(2, "0")}</span>
                <span class="countdown-label">MIN</span>
            </span>
            <span class="countdown-seconds">
                <span class="countdown-value">${String(seconds).padStart(2, "0")}</span>
                <span class="countdown-label">SEC</span>
            </span>
        `;
    }

    // Get end date from localStorage or calculate a new one
    const storedEndDate = getEndDateFromLocalStorage();
    if (storedEndDate && storedEndDate > new Date()) {
        endDate = storedEndDate;
    } else {
        endDate = calculateEndDate();
        if (endDate) {
            saveEndDateToLocalStorage();
        }
    }

    if (!endDate) {
        countdownTimer.style.display = "none";
        return;
    }

    updateCountdown();
    const timerInterval = setInterval(updateCountdown, 1000);
});

jQuery(document).ready(function ($) {
    $(".content-block .read-more-btn").on("click", function () {
        var $this = $(this);
        var $hiddenContent = $this.siblings(".hidden-content");

        if ($hiddenContent.is(":visible")) {
            $hiddenContent.slideUp();
            $this.text("Read More");
        } else {
            $hiddenContent.slideDown();
            $this.text("Show Less");
        }
    });
});

function EndlessMarqueeTop(el) {
    var _this = this;

    this.el = el;
    this.originalSpeed = 0.05;
    this.speed = this.originalSpeed;
    this.direction = -1;
    this.originalContentWidth = this.el.scrollWidth;
    this.updateInterval = 5000; // Interval in milliseconds to update the width

    var originalContent = this.el.innerHTML;
    this.el.innerHTML += originalContent;

    this.currentPosition = this.direction === 1 ? -this.originalContentWidth : 0;
    this.lastFrameTime = Date.now();

    this.animate = function () {
        var now = Date.now();
        var deltaTime = now - _this.lastFrameTime;
        _this.lastFrameTime = now;

        _this.currentPosition += _this.speed * deltaTime * _this.direction;

        if (_this.direction === 1 && _this.currentPosition + _this.speed >= 0) {
            _this.currentPosition = -_this.originalContentWidth;
        } else if (_this.direction === -1 && _this.currentPosition <= -_this.originalContentWidth) {
            _this.currentPosition = 0;
        }

        _this.el.style.transform = "translateX(" + _this.currentPosition + "px)";
    };

    this.updateWidth = function () {
        var newWidth = _this.el.scrollWidth / 2; // Assuming content is duplicated
        if (newWidth !== _this.originalContentWidth) {
            _this.originalContentWidth = newWidth + 10;
        }
    };

    this.render = function () {
        _this.animate();
        window.requestAnimationFrame(_this.render);
    };

    setInterval(this.updateWidth, this.updateInterval);
    this.render();
}

document.addEventListener("DOMContentLoaded", function () {
    var elements = document.querySelectorAll(".u-messaging-bar .loop-container");
    for (var i = 0; i < elements.length; i++) {
        new EndlessMarqueeTop(elements[i]);
    }
});

jQuery(document).ready(function ($) {
    if ($(".swiper-story").length > 0) {
        var swiperStory = new Swiper(".swiper-story", {
            slidesPerView: 1,
            spaceBetween: 0,
            loop: true,
            watchSlidesProgress: true,
            effect: "fade",
            fadeEffect: {
                crossFade: true,
            },
            autoplay: {
                delay: 3000,
                disableOnInteraction: false,
            },
            speed: 1000,
            pagination: {
                el: ".swiper-pagination",
                clickable: true,
            },
            on: {
                init: function (swiper) {
                    handleVideoSlide(swiper); // same function as used in slideChange
                },
                slideChange: function (swiper) {
                    updateBulletStyles(swiper);
                    handleVideoSlide(swiper);
                },
            },
            breakpoints: {
                0: {},
                1360: {},
            },
        });

        function handleVideoSlide(swiper) {
            setTimeout(function () {
                let $el = $(swiper.el),
                    $video_act = $el.find(".swiper-slide-active video"),
                    $video = $el.find("video");

                if ($video_act.length > 0) {
                    $video_act.get(0).play();
                } else if ($video.length > 0) {
                    $video.get(0).pause();
                }
            }, 10);
        }

        function updateBulletStyles() {
            const bullets = document.querySelectorAll(".swiper-story .swiper-pagination-bullet");
            bullets.forEach((bullet) => bullet.classList.remove("before-active"));
            const activeIndex = [...bullets].findIndex((bullet) =>
                bullet.classList.contains("swiper-pagination-bullet-active"),
            );

            bullets.forEach((bullet, index) => {
                if (index < activeIndex) {
                    bullet.classList.add("before-active");
                }
            });
        }
    }

    $(".head .tab").click(function () {
        var index = $(this).index();

        $(".head .tab").removeClass("active").attr("aria-selected", "false").attr("tabindex", "-1");
        $(this).addClass("active").attr("aria-selected", "true").attr("tabindex", "0");

        $(".body .tab:visible").fadeOut(200, function () {
            $(".body .tab").eq(index).fadeIn(200);
        });
    });

    $(".head[role='tablist']").on("keydown", ".tab", function (e) {
        var $tabs = $(".head .tab");
        var currentIndex = $tabs.index(this);
        var newIndex = -1;

        if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            newIndex = (currentIndex + 1) % $tabs.length;
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            newIndex = (currentIndex - 1 + $tabs.length) % $tabs.length;
        } else if (e.key === "Home") {
            newIndex = 0;
        } else if (e.key === "End") {
            newIndex = $tabs.length - 1;
        }

        if (newIndex >= 0) {
            e.preventDefault();
            $tabs.eq(newIndex).trigger("click").focus();
        }
    });
});

// =========== Mobile menu version(/?mobile_version=2) ========
document.addEventListener("DOMContentLoaded", function () {
    const categoryTitles = document.querySelectorAll(".top-nav .category-title");

    if (categoryTitles.length > 0) {
        const firstCategory = categoryTitles[0];
        const firstCategoryItems = firstCategory.nextElementSibling;
        firstCategory.classList.add("active");
        firstCategoryItems.classList.add("visible");

        categoryTitles.forEach((title) => {
            title.addEventListener("click", function () {
                document.querySelectorAll(".top-nav .category-title").forEach((t) => t.classList.remove("active"));
                document
                    .querySelectorAll(".top-nav .category-items")
                    .forEach((items) => items.classList.remove("visible"));

                this.classList.add("active");
                this.nextElementSibling.classList.add("visible");
            });
        });
    }
});

jQuery(document).ready(function ($) {
    $(".buy-box-p4 .th-products__item.cart").on("click", function () {
        let qty = $(this).attr("data-qty");
        let priceTotal = $(this).attr("price-total");

        $(".button-block .price span").text(priceTotal);
        $(".button-block .units span").text(qty);

        let unitText = qty == "1" ? "unit" : "units";
        $(".button-block .units .un").text(unitText);
    });
});

jQuery(document).ready(function ($) {
    if ($(".single-image-layout").length > 0 && $(window).width() > 950) {
        var $image = $(".part-image .image");
        var $parent = $(".part-image");
        var offset = 100; // Offset to prevent overlap from the fixed header

        var parentOffsetTop = $parent.offset().top;
        var parentHeight = $parent.outerHeight();
        var imageHeight = $image.outerHeight();
        // Correct stop position without adding the offset
        var stopPosition = parentHeight - imageHeight + 60;

        $(window).scroll(function () {
            var scrollTop = $(window).scrollTop();
            var translateY = 0;

            if (scrollTop > parentOffsetTop - offset) {
                translateY = scrollTop - parentOffsetTop + offset;

                // Stop exactly when the bottom of the image reaches the bottom of the parent
                translateY = Math.min(translateY, stopPosition);
            }

            $image.css("transform", "translateY(" + translateY + "px)");
        });
    }
});

jQuery(document).ready(function ($) {
    const initialStock = 60;
    const $quantityElement = $(".product-quantity .quantity");
    const $bar = $(".columns-block .bar");
    const $thumb = $bar.find(".thumb");
    let odometer;

    if (!$quantityElement.length) return;

    const updateTumbWidth = (quantity) => {
        $thumb.css("width", `${(quantity / initialStock) * 100}%`);
    };

    const initializeOdometer = () => {
        if (typeof Odometer === "undefined") {
            console.warn("Odometer library is missing. Skipping odometer initialization.");
            return;
        }
        const currentQuantity = parseInt($quantityElement.attr("akhi")) || initialStock;
        $quantityElement.text(currentQuantity);
        odometer = new Odometer({
            el: $quantityElement[0],
            value: currentQuantity,
            duration: 2000,
            theme: "default",
        });
        odometer.render();
        updateTumbWidth(currentQuantity);
    };

    const randomInterval = () => Math.floor(Math.random() * (20000 - 10000 + 1) + 10000);

    const updateQuantity = () => {
        if (!odometer) return;
        let currentQuantity = parseInt($quantityElement.attr("akhi")) || initialStock;
        if (currentQuantity > 5) {
            currentQuantity--;
            $quantityElement.attr("akhi", currentQuantity);
            odometer.update(currentQuantity);
            updateTumbWidth(currentQuantity);
        }
    };

    const startRandomUpdates = () => {
        setTimeout(function runUpdate() {
            updateQuantity();
            setTimeout(runUpdate, randomInterval());
        }, randomInterval());
    };

    // ✅ Initialize and start random updates
    initializeOdometer();
    startRandomUpdates();
});

jQuery(document).ready(function ($) {
    window.addEventListener("klaviyoForms", function (e) {
        if (e.detail.type == "open" || e.detail.type == "embedOpen") {
            window.dataLayer = window.dataLayer || [];
            window.dataLayer.push({
                event: "klaviyo_form_viewed",
                form_id: e.detail.formId,
            });
        }
    });
});

jQuery(document).ready(function ($) {
    var urlParams = new URLSearchParams(window.location.search);
    var taboolaId = urlParams.get("taboola_click_id");
    var echoId = urlParams.get("echo_id");

    if (taboolaId) {
        localStorage.setItem("taboola_click_id", taboolaId);
    }

    if (echoId) {
        localStorage.setItem("echo_id", echoId);
    }
});

jQuery(document).ready(function ($) {
    // Only run this on WooCommerce checkout page
    if ($("form.checkout").length > 0) {
        // START: Before checkout refresh
        $(document.body).on("update_checkout", function () {
            $("body").addClass("checkout-updating");
        });

        // END: After checkout refresh
        $(document.body).on("updated_checkout", function () {
            $("body").removeClass("checkout-updating");
        });
    }
});

(() => {
    "use strict";

    if (!document.body.classList.contains("single-product")) return;

    const key = "recently_viewed_product_ids";
    const max = 10;

    // Get product ID from body class: postid-123
    const m = document.body.className.match(/\bpostid-(\d+)\b/);
    if (!m) return;

    const id = parseInt(m[1], 10);
    if (!id) return;

    let list = [];
    try {
        list = JSON.parse(localStorage.getItem(key) || "[]");
    } catch (e) {
        list = [];
    }

    list = Array.isArray(list) ? list : [];
    list = list.map(Number).filter((n) => n > 0 && n !== id);

    // Put current product FIRST
    list.unshift(id);

    // Trim to max
    list = list.slice(0, max);

    localStorage.setItem(key, JSON.stringify(list));
})();


