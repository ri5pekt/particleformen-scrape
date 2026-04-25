jQuery(document).ready(function($) {
    // ── Focus management helpers ──────────────────────────────────────────────
    var $trigger = null;
    var FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

    function openPopup($clickedTrigger) {
        $trigger = $clickedTrigger;
        $(".popup-product-guide").addClass("visible").attr("aria-hidden", "false");
        $("html").addClass("no-scroll");
    }

    function closePopup() {
        $(".popup-product-guide").removeClass("visible").attr("aria-hidden", "true");
        $("html").removeClass("no-scroll");
        $(".popup-product-guide").off("keydown.focustrap");
        if ($trigger) {
            $trigger.focus();
            $trigger = null;
        }
    }

    function trapFocus() {
        var $modal = $(".popup-product-guide");

        // Focus the close button as first focusable element
        var $close = $modal.find(".close");
        if ($close.length) $close.focus();

        $modal.off("keydown.focustrap").on("keydown.focustrap", function(e) {
            if (e.key === "Escape") {
                e.preventDefault();
                closePopup();
                return;
            }
            if (e.key !== "Tab") return;

            var $focusable = $modal.find(FOCUSABLE).filter(":visible");
            if (!$focusable.length) return;
            var $first = $focusable.first();
            var $last  = $focusable.last();

            if (e.shiftKey && document.activeElement === $first[0]) {
                e.preventDefault();
                $last.focus();
            } else if (!e.shiftKey && document.activeElement === $last[0]) {
                e.preventDefault();
                $first.focus();
            }
        });
    }
    // ─────────────────────────────────────────────────────────────────────────

    var $tabs = $('.categories-menu button[role="tab"]');

    function activateTab($tab) {
        var index = $tab.closest('.item-wrapper').index();

        // Update tab buttons — ARIA state and active class
        $tabs.attr('aria-selected', 'false').attr('tabindex', '-1').removeClass('active');
        $tab.attr('aria-selected', 'true').attr('tabindex', '0').addClass('active');

        // Fade out the currently active tab panel, fade in the new one
        $('.tabs .tab.active').fadeOut(300, function() {
            $(this).removeClass('active');
            $('.tabs .tab').eq(index).fadeIn(300).addClass('active');
            $('html, body').animate({
                scrollTop: $(".all-products-index").offset().top - $(".header__container").height()
            }, 1000);
        });
    }

    $tabs.on('click', function() {
        activateTab($(this));
    });

    // Arrow key navigation (ARIA tab pattern — Left/Right move and activate)
    $tabs.on('keydown', function(e) {
        var currentIndex = $tabs.index(this);
        var nextIndex;
        if (e.key === 'ArrowRight') {
            nextIndex = (currentIndex + 1) % $tabs.length;
        } else if (e.key === 'ArrowLeft') {
            nextIndex = (currentIndex - 1 + $tabs.length) % $tabs.length;
        } else {
            return;
        }
        e.preventDefault();
        var $next = $tabs.eq(nextIndex);
        activateTab($next);
        $next.focus();
    });

    function initializePopupContent() {
        var swiperGuideImages = new Swiper('.slider-guide-images', {
            slidesPerView: 1,
            spaceBetween: 35,
            loop: false,
            speed: 500,
        });

        var swiperGuideText = new Swiper('.slider-guide-text', {
            slidesPerView: 1,
            spaceBetween: 0,
            loop: false,
            effect: 'fade',
            fadeEffect: {
                crossFade: true
            },
            speed: 500,
            navigation: {
                nextEl: '.swiper-button-next',
                prevEl: '.swiper-button-prev',
            },
        });

        var isSyncing = false;

        function syncSwipers(targetSwiper, sourceSwiper) {
            $('video').each(function() {
                this.pause();
                $(this).siblings('.play-button').removeClass('hide');
            });

            if (!isSyncing) {
                isSyncing = true;
                targetSwiper.slideTo(sourceSwiper.realIndex);
                isSyncing = false;
            }
        }

        swiperGuideImages.on('slideChange', function () {
            syncSwipers(swiperGuideText, swiperGuideImages);
        });

        swiperGuideText.on('slideChange', function () {
            syncSwipers(swiperGuideImages, swiperGuideText);
        });

        $('.play-button').on('click', function() {
            var $this = $(this);
            var $video = $this.siblings('video').get(0);

            // Pause all videos
            $('video').each(function() {
                this.pause();
                $(this).siblings('.play-button').removeClass('hide');
            });

            // Play the clicked video
            $video.play();
            $this.addClass('hide');
        });

        $('video').on('pause', function() {
            $(this).siblings('.play-button').removeClass('hide');
        });

        $('video').on('play', function() {
            $(this).siblings('.play-button').addClass('hide');
        });

        $(".popup-product-guide .close").on("click", function(e) {
            closePopup();
        });

        $(document).on('click', function(e) {
            if (!$(e.target).closest('.popup-product-guide .inner').length && !$(e.target).closest('.box-product-index-all').length) {
                closePopup();
            }
        });

        trapFocus();
    }

    function loadProductPopup(productId) {
        $.ajax({
            url: wc_cart_fragments_params.ajax_url,
            method: 'POST',
            data: {
                action: 'load_product_popup',
                product_id: productId
            },
            success: function(response) {
                if (response.success) {
                    $(".popup-product-guide .inner").html(response.data).removeClass("loading");
                    initializePopupContent();
                } else {
                    $(".popup-product-guide .inner").html('<p>Error loading product details.</p>').removeClass("loading");
                }
            },
            error: function() {
                $(".popup-product-guide .inner").html('<p>Error loading product details.</p>').removeClass("loading");
            }
        });
    }

    $(".box-product-index-all .inner").on("click", function(e){
        e.preventDefault();
        e.stopPropagation();

        var productId = $(this).attr("product-id");

        $(".popup-product-guide .inner").html('').addClass("loading");
        openPopup($(this));

        loadProductPopup(productId);
    });

    $(document).on('click', function(e) {
        if (!$(e.target).closest('.popup-product-guide .inner').length && !$(e.target).closest('.box-product-index-all').length) {
            closePopup();
        }
    });


    var params = new URLSearchParams(window.location.search);
    if (params.has('product-id')) {
        initializePopupContent();
    }
});
