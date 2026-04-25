jQuery(document).ready(function($){

    $(".cart-bundles-sets__item .cart-bundles-sets__img").on("click", function(){

        var $container = $(this).closest(".cart-bundles-sets__item");
        var $popup_data = $(".popup-data", $container);

        openPopup($popup_data, $container);
    });

    $(".order-bump-popup__btn-close").on("click", function(){
        $(".order-bump-popup").removeClass("show");
    });


    $(".order-bump-popup").on("click", function(e){
        if (!$(e.target).closest('.order-bump-popup__container').length) {
            $(".order-bump-popup").removeClass("show");
        }
    });


    $(".wfob-add-to-cart").on("click", function(e){
        $(".order-bump-popup").removeClass("show");
    });
    
    function openPopup($popup_data, $container=null) {
        var $popup = $(".order-bump-popup");
    
        $(".order-bump-popup__head h2", $popup).text($(".title", $popup_data).text());
        $(".desc", $popup).html($(".description", $popup_data).html());
        $(".order-bump-popup__price", $popup).html($(".order-bump-popup__price", $popup_data).html());
    
        var product_id = $(".product-id", $popup_data).text();
        var product_key = $(".product-key", $popup_data).text();
        var wfob_id_id = $(".wfob_id-id", $popup_data).text();
       
        if($container) {
            var parentButton = $(".wfob-add-to-cart", $container);
            var product_name = parentButton.data("product-name");
            var product_price = parentButton.data("price");
            var product_sku = parentButton.data("sku")
        }

        $button = $(".order-bump-popup .wfob-add-to-cart");
        $button.attr("data-product_key", product_key);
        $button.attr("data-wfob_id", wfob_id_id);
        $button.attr("data-id", product_id);
        $button.attr("data-product-name", product_name);
        $button.attr("data-price", product_price);
        $button.attr("data-sku", product_sku);

        $('.order-bump-popup-slider').addClass("loading-spin");
        $.ajax({
            url: woocommerce_params.ajax_url,
            type: 'POST',
            data: {
                action: 'get_product_slider',
                product_id: product_id
            },
            success: function(response) {
                $('.order-bump-popup-slider').html(response);
                $('.order-bump-popup-slider').removeClass("loading-spin");
                initSlider();
            }
        });



    
        $popup.addClass("show");
    }
    var mySwiper;
    function initSlider() {
        if (mySwiper) { // Check if mySwiper already exists
            mySwiper.destroy(); // Destroy the existing Swiper instance
        }
        mySwiper = new Swiper('.slider-product-popup', {
            slidesPerView: 1,
            spaceBetween: 0,
            loop: true,
    
            autoplay: {
                delay: 3000,
                disableOnInteraction: true,
            },
            speed: 1000,
            navigation: {
                nextEl: '.arrow-right',
                prevEl: '.arrow-left',
            },
        });
    }
});

