(function ($, window, document) {
    "use strict";

    var _bundleDecision = null; // "pending" | "accepted" | "declined" | null
    var _upsellDecision = null; // "pending" | "accepted" | "declined" | null
    var _pfmAtc = null; // { btn: jQuery, form: jQuery }
    var _boParam = getUrlParameter_v1("bo"); // "2a" | "2b" | "2" | ""
    var _csAtcAb = getUrlParameter_v1("csatc") === "1"; // A/B: upsell slides with add-to-cart buttons

    function openModal($el) {
        $el.addClass("active").attr("aria-hidden", "false");
    }
    function closeModal($el) {
        $el.removeClass("active").attr("aria-hidden", "true");
    }

    function getQty($form) {
        var q = parseInt($form.find('[name="quantity"]').val() || "1", 10);
        return isNaN(q) ? 1 : q;
    }

    function swapBundleImageByQty(qty) {
        var $img = $("#bundleUpsell .bundle-upsell-image img");
        if (!$img.length) return;
        var s1 = $img.attr("src");
        var s2 = $img.attr("src-x2") || s1;
        var s3 = $img.attr("src-x3") || s2;
        $img.attr("src", qty >= 3 ? s3 : qty === 2 ? s2 : s1);
    }

    function collectFormFields($form) {
        var variation_id = $form.find('[name="variation_id"]').val() || 0;
        if (!$form.find(".delivery.attribute").hasClass("delivery--active")) variation_id = 0;

        return {
            product_id: $form.find('[name="product_id"]').val(),
            variation_id: variation_id,
            quantity: $form.find('[name="quantity"]').val() || 1,
            custom_sub: $form.find('[name="custom_sub"]').val() || "",
            custom_sub_product_page: $form.find('[name="custom_sub_product_page"]').val() || "",
            sub_frequency: $form.find('[name="sub_frequency"]').val() || "",
            sub_period: $form.find('[name="sub_period"]').val() || "",
            special_gifts: $form.find('[name="special_gifts"]').val() || "",
            gift_variation: $form.find('[name="gift_variation"]').val() || "",
            custom_price: $form.find('[name="custom_price"]').val() || "",
            plan_index: $form.find('[name="plan-index"]').val() || "",
            add_bundle_product: $form.find('[name="add_bundle_product"]').val() || "",
            bundle_product_id: $form.find('[name="bundle_product_id"]').val() || "",
            ref: $form.find('[name="ref"]').val() || "",
            original_price:
                typeof window.original_current_currency_price !== "undefined"
                    ? window.original_current_currency_price
                    : "",
            redirect_url: $form.find('[name="redirect_url"]').val() || "",
        };
    }

    function buildCorePayload(f) {
        return {
            action: "cs_add_product_to_cart",
            security: ajax_object.nonce,
            product_id: f.product_id,
            variation_id: f.variation_id,
            quantity: f.quantity,
            custom_sub: f.custom_sub,
            custom_sub_product_page: f.custom_sub_product_page,
            sub_frequency: f.sub_frequency,
            sub_period: f.sub_period,
            special_gifts: f.special_gifts,
            gift_variation: f.gift_variation,
            plan_index: f.plan_index,
            original_price: f.original_price,
            custom_price: f.custom_price,
            add_bundle_product: f.add_bundle_product,
            bundle_product_id: f.bundle_product_id,
            ref: f.ref,
        };
    }

    // A/B extras are appended later to keep the core payload stable
    function getABExtras($form) {
        var upsell_product_id = $form.find('[name="upsell_product_id"]').val() || "";
        var upsell_product_price = $form.find('[name="upsell_product_price"]').val() || "";
        var with_sidebar_html = $form.find('[name="with_sidebar_html"]').val() || "1";
        return {
            upsell_product_id: upsell_product_id,
            upsell_product_price: upsell_product_price,
            with_sidebar_html: with_sidebar_html,
        };
    }

    // 2b (bundle) modal handlers
    $(document).on("click", "#acceptBundle", function () {
        if (!_pfmAtc) return;
        var $form = _pfmAtc.form;

        var bundleId = $form.find('[name="bundle_product_id"]').val() || $(this).data("bundle-id");
        if (bundleId) {
            $form.find('[name="add-to-cart"]').val(bundleId);
            $form.find('[name="product_id"]').val(bundleId);
            $form.find('[name="custom_price"]').remove();
        }

        _bundleDecision = "accepted";
        closeModal($("#bundleUpsell"));
        _pfmAtc.btn.trigger("click");
    });

    $(document).on("click", "#declineBundle, #bundleUpsell [data-close]", function () {
        if (!_pfmAtc) return;
        _bundleDecision = "declined";
        closeModal($("#bundleUpsell"));
        _pfmAtc.btn.trigger("click");
    });

    // 2a (single upsell) modal handlers
    $(document).on("click", "#acceptUpsellSingle", function () {
        if (!_pfmAtc) return;
        var $form = _pfmAtc.form;

        var upsellId = $(this).data("upsell-id") || $form.find('[name="upsell_product_id"]').val();
        var $priceEl = $form.find('[name="upsell_product_price"]');
        var upsellPrice = $priceEl.val() || $(this).data("upsell-price") || "";

        if (upsellId) {
            $form.find('[name="upsell_product_id"]').val(upsellId);
        }
        if (upsellPrice) {
            $priceEl.val(upsellPrice);
        }

        _upsellDecision = "accepted";
        closeModal($("#upsellSingleModal"));
        _pfmAtc.btn.trigger("click");
    });

    $(document).on("click", "#declineUpsellSingle, #upsellSingleModal [data-close]", function () {
        if (!_pfmAtc) return;
        var $form = _pfmAtc.form;

        $form.find('[name="upsell_product_id"]').val("");
        $form.find('[name="upsell_product_price"]').val("");

        _upsellDecision = "declined";
        closeModal($("#upsellSingleModal"));
        _pfmAtc.btn.trigger("click");
    });

    // cart sidebar controls (delegated so it works for dynamically injected HTML)
    $(document).on(
        "click",
        ".cart-sidebar .close-button, .cart-sidebar .bg, .cart-sidebar .button-shopping",
        function (e) {
            e.preventDefault();
            closeCartSidebar();
            $(".single_add_to_cart_button").removeClass("loading");
        },
    );

    $(document).on("keydown", function (e) {
        if (e.key === "Escape" && jQuery(".cart-sidebar").hasClass("open")) {
            closeCartSidebar();
            $(".single_add_to_cart_button").removeClass("loading");
        }
    });

    $(document).on("click", ".cart-sidebar .button-cart", function () {
        $(this).addClass("loading");
    });

    // Add to Cart (AJAX)
    $(document).on("click", ".single_add_to_cart_button", function (e) {
        e.preventDefault();
        e.stopImmediatePropagation();

        var $btn = $(this).addClass("loading");
        var $form = $btn.closest("form");

        // 2b gate
        if (_boParam === "2b" && !_bundleDecision) {
            swapBundleImageByQty(getQty($form));
            _bundleDecision = "pending";
            _pfmAtc = { btn: $btn, form: $form };
            $btn.removeClass("loading");
            openModal($("#bundleUpsell"));
            return false;
        }

        // 2a gate
        if (_boParam === "2a" && !_upsellDecision) {
            _upsellDecision = "pending";
            _pfmAtc = { btn: $btn, form: $form };
            $btn.removeClass("loading");
            openModal($("#upsellSingleModal"));
            return false;
        }

        var fields = collectFormFields($form);
        var data = buildCorePayload(fields);

        // A/B extras appended after core payload is formed
        $.extend(data, getABExtras($form));

        if (_csAtcAb) {
            data.ab_sidebar_atc = "1";
        }

        $.ajax({
            type: "POST",
            url: ajax_object.ajax_url,
            data: data,
            success: function (response) {
                if (response && response.success) {
                    var data = response.data || {};

                    // 1) Inject or rebuild sidebar HTML if backend provided it
                    if (data.sidebar_html) {
                        // remove any existing sidebar + minutes block
                        jQuery(".cart-sidebar, .cart-sidebar-minutes-option").remove();
                        // append fresh HTML from server
                        jQuery("body").append(data.sidebar_html);

                        _pfmSwiper = null;
                    }

                    // 2) Update main product image/title as before
                    jQuery(".box-product.main-product .image img").attr("src", data.product_image_src);
                    jQuery(".box-product.main-product .title").text(data.product_title);

                    // 3) Open sidebar / swiper / counters – same logic as you already have
                    if (typeof window.do_not_open_sidebar === "undefined" || !window.do_not_open_sidebar) {
                        if (fields.redirect_url) {
                            window.location.href = fields.redirect_url;
                        } else {
                            $btn.removeClass("loading");
                            initCartSidebarSwiper();
                            openCartSidebar();
                        }

                        var $qtyEl = jQuery(".shopping-basket__total");
                        var currQ = parseInt($qtyEl.text(), 10);
                        if (isNaN(currQ)) currQ = 0;
                        $qtyEl.text(currQ + parseInt(fields.quantity, 10));

                        try {
                            triggerAddToCartEvent(response);
                        } catch (err) {}
                        try {
                            startCounting();
                        } catch (err) {}
                    } else {
                        window.location.href = jQuery(".shopping-basket").attr("href");
                    }
                } else {
                    console.error(
                        response && response.data && response.data.message ? response.data.message : response,
                    );
                }
            },
        });

        e.stopImmediatePropagation();
    });

    // A/B variant: "Add to Cart" buttons on upsell slides inside the sidebar
    $(document).on("click", ".cs-upsell-atc-btn", function (e) {
        e.preventDefault();
        e.stopPropagation();

        var $btn = $(this).addClass("loading");
        var productId = $btn.data("product-id");
        var isAbMode = _csAtcAb || jQuery(".cart-sidebar").data("ab-atc") == 1;

        $.ajax({
            type: "POST",
            url: ajax_object.ajax_url,
            data: {
                action: "cs_add_product_to_cart",
                security: ajax_object.nonce,
                product_id: productId,
                quantity: 1,
                ref: "cart-sidebar",
                with_sidebar_html: "1",
                ab_sidebar_atc: isAbMode ? "1" : "",
            },
            success: function (response) {
                $btn.removeClass("loading");
                if (response && response.success) {
                    var data = response.data || {};

                    if (data.sidebar_html) {
                        jQuery(".cart-sidebar, .cart-sidebar-minutes-option").remove();
                        jQuery("body").append(data.sidebar_html);
                        _pfmSwiper = null;
                    }

                    var $qtyEl = jQuery(".shopping-basket__total");
                    var currQ = parseInt($qtyEl.text(), 10);
                    if (isNaN(currQ)) currQ = 0;
                    $qtyEl.text(currQ + 1);

                    initCartSidebarSwiper();
                    openCartSidebar();

                    try {
                        triggerAddToCartEvent(response);
                    } catch (err) {}
                    try {
                        startCounting();
                    } catch (err) {}
                } else {
                    console.error(
                        response && response.data && response.data.message ? response.data.message : response,
                    );
                }
            },
        });
    });
})(jQuery, window, document);

// Lazy Swiper instance for the cart sidebar
var _pfmSwiper = null;

function initCartSidebarSwiper() {
    if (_pfmSwiper) return _pfmSwiper; // already created
    var $slider = jQuery(".slider-products-sidebar");
    if (!$slider.length) return null; // nothing to init
    if (typeof Swiper === "undefined") {
        // lib not loaded
        console.warn("Swiper not loaded; sidebar slider skipped.");
        return null;
    }

    var isAbAtc = jQuery(".cart-sidebar").data("ab-atc") == 1;

    _pfmSwiper = new Swiper(".slider-products-sidebar", {
        slidesPerView: isAbAtc ? 1 : 2,
        spaceBetween: isAbAtc ? 0 : 35,
        loop: true,
        autoplay: { delay: 3000, disableOnInteraction: true },
        speed: 1000,
        navigation: { nextEl: ".arrow-right", prevEl: ".arrow-left" },
        a11y: {
            enabled: true,
            prevSlideMessage: "Previous slide",
            nextSlideMessage: "Next slide",
        },
        breakpoints: { 0: { spaceBetween: 35 }, 1360: { spaceBetween: 35 } },
        on: {
            init: function () {
                // Remove tabindex Swiper sets on custom nav buttons
                var prev = document.querySelector(".arrow-left");
                var next = document.querySelector(".arrow-right");
                if (prev) prev.removeAttribute("tabindex");
                if (next) next.removeAttribute("tabindex");
                // Downgrade Swiper's built-in assertive notification to polite
                var notif = document.querySelector(".cart-sidebar .swiper-notification");
                if (notif) notif.setAttribute("aria-live", "polite");
                // Slide links are navigated via Prev/Next buttons, not Tab
                updateSlideFocus();
            },
            slideChange: function () {
                updateSlideFocus();
                announceActiveSlide();
            },
        },
    });

    return _pfmSwiper;
}

var countdownInterval;

function startCounting() {
    if (countdownInterval) clearInterval(countdownInterval);

    var $minutes = jQuery("#counter_minutes");
    var $seconds = jQuery("#counter_seconds");

    var resetMinutes = parseFloat(jQuery(".cart-sidebar-minutes-option").text());
    if (!resetMinutes) resetMinutes = 25;

    var minutes = resetMinutes;
    var seconds = 0;

    $minutes.text(String(minutes).padStart(2, "0"));
    $seconds.text(String(seconds).padStart(2, "0"));

    countdownInterval = setInterval(function () {
        if (seconds === 0) {
            if (minutes === 0) {
                minutes = resetMinutes;
                seconds = 0;
            } else {
                minutes--;
                seconds = 59;
            }
        } else {
            seconds--;
        }
        $minutes.text(String(minutes).padStart(2, "0"));
        $seconds.text(String(seconds).padStart(2, "0"));
    }, 1000);
}

function getUrlParameter_v1(name) {
    name = name.replace(/[\[]/, "\\[").replace(/[\]]/, "\\]");
    var regex = new RegExp("[\\?&]" + name + "=([^&#]*)");
    var results = regex.exec(location.search);
    return results === null ? "" : decodeURIComponent(results[1].replace(/\+/g, " "));
}

function triggerAddToCartEvent(responseData) {
    const data = responseData && responseData.data ? responseData.data : {};

    // EdgeTag tracking
    if (typeof edgetag !== "undefined") {
        const contents = [
            {
                id: data.product_id || "",
                quantity: data.quantity || 1,
                item_price: data.item_price || 0,
                title: data.product_title || "Unknown Product",
                category: data.category || "Uncategorized",
                image: data.product_image_src || "",
                url: data.url || "",
            },
        ];

        edgetag("tag", "AddToCart", {
            currency: jQuery("body").data("currency") || "USD",
            value: data.value || 0,
            contents: contents,
            checkoutUrl: data.checkoutUrl || "",
        });
    } else {
        console.error("edgetag is not defined.");
    }

    // Google Analytics dataLayer
    if (window.dataLayer && data) {
        var item_purchase_type = data.custom_sub ? "subscription" : "one time";
        var item_variant = data.custom_sub ? data.sub_frequency || "" : data.quantity || "";

        window.dataLayer.push({ ecommerce: null });
        window.dataLayer.push({
            event: "pfm_add_to_cart",
            event_location: "PDP",
            ecommerce: {
                items: [
                    {
                        item_name: data.product_title || "Unknown Product",
                        item_id: String(data.product_id || ""),
                        item_sku: String(data.sku || ""),
                        item_variant: String(item_variant || ""),
                        item_stock_level: "in stock",
                        item_location: "PDP",
                        price: data.item_price || 0,
                        quantity: data.quantity || 1,
                        item_purchase_type: item_purchase_type,
                        currency: jQuery("body").data("currency") || "USD",
                    },
                ],
            },
        });
    }
}

// Remove slide links from tab order — users navigate slides with Prev/Next buttons.
// Cloned slides in loop mode would otherwise cause Tab to cycle endlessly.
// The active slide link is still reachable by pressing Enter on the focused nav button
// to advance the slide, then Tab once to jump to the active slide link.
function updateSlideFocus() {
    jQuery(".cart-sidebar .swiper-slide a").attr("tabindex", "-1");
    jQuery(".cart-sidebar .swiper-slide-active a, .cart-sidebar .swiper-slide-next a")
        .attr("tabindex", "0");
}

function announceActiveSlide() {
    var $title = jQuery(".cart-sidebar .swiper-slide-active .box-product .title");
    if (!$title.length) return;
    var name = $title.text().trim().replace(/\s+/g, " ");
    jQuery(".swiper-status").text(name);
}

var _cartSidebarPreviousFocus = null;
var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function openCartSidebar() {
    _cartSidebarPreviousFocus = document.activeElement;
    jQuery(".cart-sidebar").addClass("open");

    // Move focus into sidebar after CSS transition starts
    setTimeout(function () {
        var $sidebar = jQuery(".cart-sidebar .sidebar");
        var $first = $sidebar.find(FOCUSABLE).filter(":visible").first();
        if ($first.length) $first.focus();
        enableFocusTrap($sidebar[0]);
    }, 50);
}

function closeCartSidebar() {
    var $sidebar = jQuery(".cart-sidebar .sidebar");
    disableFocusTrap($sidebar[0]);
    jQuery(".cart-sidebar").removeClass("open");

    // Return focus to the element that triggered the sidebar
    if (_cartSidebarPreviousFocus) {
        _cartSidebarPreviousFocus.focus();
        _cartSidebarPreviousFocus = null;
    }
}

function enableFocusTrap(container) {
    container.addEventListener("keydown", _focusTrapHandler);
}

function disableFocusTrap(container) {
    container.removeEventListener("keydown", _focusTrapHandler);
}

function _focusTrapHandler(e) {
    if (e.key !== "Tab") return;
    var $sidebar = jQuery(".cart-sidebar .sidebar");
    var focusable = $sidebar.find(FOCUSABLE).filter(":visible").toArray();
    if (!focusable.length) return;

    var first = focusable[0];
    var last = focusable[focusable.length - 1];

    if (e.shiftKey) {
        if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
        }
    } else {
        if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }
}
