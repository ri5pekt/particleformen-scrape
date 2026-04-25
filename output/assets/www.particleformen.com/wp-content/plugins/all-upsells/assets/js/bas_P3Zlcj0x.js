jQuery(document).ready(function ($) {
    $(".btn-bas-add-to-cart").on("click", function () {
        var $button = $(this);
        var product_id = $button.data("id");
        var rule_index = $button.data("rule-index");
        var product_box = $button.closest(".cart-bundles-sets__item");
        var ab_variation_id = $button.data("bas-variation-id");

        $button.addClass("loading");

        $forms = $(".woocommerce-cart-form, .order-summary");
        $forms.block({
            message: null,
            overlayCSS: {
                background: "#fff",
                opacity: 0.6,
            },
        });

        $.ajax({
            url: data_obj.ajax_url, // Use WordPress AJAX URL
            type: "POST",
            data: {
                action: "add_bas_product_to_cart",
                product_id: product_id,
                rule_index: rule_index,
                ab_variation_id: ab_variation_id,
            },
            success: function (response) {
                console.log("responce");
                console.log(response);

                if (response.success) {
                    // Remove loading class and add open class to fixed bar on success
                    $button.removeClass("loading");
                    $(".add-to-cart-fixed-bar").addClass("open");

                    // Update cart quantity on icon
                    updateCartQuantity(1);

                    let $update = $('[name="update_cart"]');

                    if ($update.length > 0) {
                        $update.removeAttr("disabled");
                        $update.trigger("click");
                    }

                    $(product_box).fadeOut();
                } else {
                    console.log("Error adding to cart:", response.data.message);
                    $button.removeClass("loading");
                }
            },
            error: function (error) {
                console.log("AJAX error:", error);
                $button.removeClass("loading");
            },
        });
    });

    function updateCartQuantity(quantity) {
        var $cartQuantityElement = $(".shopping-basket__total");
        var currentQuantity = parseInt($cartQuantityElement.text());
        if (isNaN(currentQuantity)) currentQuantity = 0;
        var newQuantity = currentQuantity + parseInt(quantity);
        $cartQuantityElement.text(newQuantity);
    }
});

jQuery(document).ready(function ($) {
    var bas_product_button;
    $(".cart-bundles-sets__item .cart-bundles-sets__img").on("click", function (e) {
        var $container = $(this).closest(".cart-bundles-sets__item");
        var $popup_data = $(".popup-data", $container);

        bas_product_button = $container.find(".btn-bas-add-to-cart");

        openPopup($popup_data, $container);
    });

    $(".order-bump-popup__btn-close").on("click", function () {
        $(".order-bump-popup").removeClass("show");
    });

    $(".order-bump-popup").on("click", function (e) {
        if (!$(e.target).closest(".order-bump-popup__container").length) {
            $(".order-bump-popup").removeClass("show");
        }
    });

    $(".wfob-add-to-cart").on("click", function (e) {
        console.log("wfob-add-to-cart clicked");
        console.log(window.bas_product_button);
        e.preventDefault();
        $(".order-bump-popup").removeClass("show");

        $(bas_product_button).click();
    });

    function openPopup($popup_data, $container = null) {
        var $popup = $(".order-bump-popup");

        $(".order-bump-popup__head h2", $popup).text($(".title", $popup_data).text());
        $(".desc", $popup).html($(".description", $popup_data).html());
        $(".order-bump-popup__price", $popup).html($(".order-bump-popup__price", $popup_data).html());

        var product_id = $(".product-id", $popup_data).text();
        var product_key = $(".product-key", $popup_data).text();
        var wfob_id_id = $(".wfob_id-id", $popup_data).text();

        if ($container) {
            var parentButton = $(".wfob-add-to-cart", $container);
            var product_name = parentButton.data("product-name");
            var product_price = parentButton.data("price");
            var product_sku = parentButton.data("sku");

            // Move popup after the container in the DOM
            $popup.insertAfter($container);
        }

        $button = $(".order-bump-popup .wfob-add-to-cart");
        $button.attr("data-product_key", product_key);
        $button.attr("data-wfob_id", wfob_id_id);
        $button.attr("data-id", product_id);
        $button.attr("data-product-name", product_name);
        $button.attr("data-price", product_price);
        $button.attr("data-sku", product_sku);

        $(".order-bump-popup-slider").addClass("loading-spin");
        $.ajax({
            url: woocommerce_params.ajax_url,
            type: "POST",
            data: {
                action: "get_product_slider",
                product_id: product_id,
            },
            success: function (response) {
                $(".order-bump-popup-slider").html(response);
                $(".order-bump-popup-slider").removeClass("loading-spin");
                initSlider();
            },
        });

        $popup.addClass("show");
    }
    var mySwiper;
    function initSlider() {
        if (mySwiper) {
            // Check if mySwiper already exists
            mySwiper.destroy(); // Destroy the existing Swiper instance
        }
        mySwiper = new Swiper(".slider-product-popup", {
            slidesPerView: 1,
            spaceBetween: 0,
            loop: true,

            autoplay: {
                delay: 3000,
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
