
jQuery(document).ready(function($) {
    var mySwiper;

    // Modal Open Click Event
    $('.modal-open').on('click', function(e) {
        e.preventDefault();
        e.stopPropagation();  // Prevent the click from bubbling up

        var $container = $(this).closest('.popup-data');

        // 1. Try to grab the hidden pop-up description
        var popUpDescriptionContent = $('.hidden-description', $container).html().trim();

        // 2. If empty, fallback to the main product description (or excerpt)
        if (!popUpDescriptionContent) {
            popUpDescriptionContent = $('.product-description', $container).html().trim();
        }

        openPopup($container, popUpDescriptionContent);
    });

    // Open Modal and Populate Content
    function openPopup($popup_data, popupDescription) {
        var $popup = $('.order-bump-popup');

        // Set product title
        $('.modal-product-title', $popup).text($('.product-title', $popup_data).text());

        // Set description content
        $(".desc", $popup).html(popupDescription);

        var product_id = $('.modal-open', $popup_data).data('product-id');

        // If still empty, attempt to get it via AJAX
        if (!popupDescription || popupDescription.trim() === '') {
            $.ajax({
                url: woocommerce_params.ajax_url,
                type: 'POST',
                data: {
                    action: 'get_product_description',
                    product_id: product_id
                },
                success: function(response) {
                    if (response.success && response.data.description) {
                        $(".desc", $popup).html(response.data.description);
                    } else {
                        $(".desc", $popup).html('<p>Description not available.</p>');
                    }
                },
                error: function() {
                    $(".desc", $popup).html('<p>Error loading description.</p>');
                }
            });
        }

        // Show the modal
        $popup.fadeIn().css('display', 'flex');

        // Slider Loading Spinner
        $('.order-bump-popup-slider').addClass('loading-spin');

        // Fetch Product Slider via AJAX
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

                if ($('.slider-product-popup .swiper-slide').length > 0) {
                    initSlider();
                } else {
                    console.log('No slides found in response');
                }
            }
        });
    }

    // Initialize Swiper Slider
    function initSlider() {
        var sliderElement = document.querySelector('.slider-product-popup');

        if (sliderElement) {
            // Destroy old swiper if it exists
            if (sliderElement.swiper) {
                sliderElement.swiper.destroy(true, true);
            }

            mySwiper = new Swiper(sliderElement, {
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
    }

    // Close modal (button click)
    $('.order-bump-popup__btn-close').on('click', function() {
        closeModal();
    });

    // Close Modal on Click Outside Container
    $(document).on('click', function(e) {
        // Only close if modal is visible and click is outside the container
        if (!$(e.target).closest('.order-bump-popup__container').length && $('.order-bump-popup').is(':visible')) {
            closeModal();
        }
    });

    // Unified Close Function
    function closeModal() {
        $('.order-bump-popup').fadeOut(function() {
            // Find the slider element
            var sliderElement = document.querySelector('.slider-product-popup');

            if (sliderElement) {
                // If there's an active Swiper instance, destroy it
                if (sliderElement.swiper) {
                    sliderElement.swiper.destroy(true, true);
                }
                // Completely clear the slider DOM so images are refetched next time
                sliderElement.innerHTML = '';
            }
        });
    }

    // Prevent Modal Close When Clicking Inside
    $('.order-bump-popup__container').on('click', function(e) {
        e.stopPropagation();
    });
});