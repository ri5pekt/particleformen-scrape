document.addEventListener("DOMContentLoaded", function () {
  

    // ========= Swiper ======
    var swiper = new Swiper('.deodoGallerySwiper', {
        slidesPerView: 4,
        spaceBetween: 30,
        loop: true,
        autoplay: {
            delay: 2000,
        },
        speed: 900,
        // effect: 'slide',
        breakpoints: {
            0: { // Mobile devices
                slidesPerView: 2
            },
            620: { // Tablets & small screens
                slidesPerView: 3
            },
            992: { // Large screens (default behavior)
                slidesPerView: 4
            }
        },
        on: {
            init: function () {
                // Apply easing function only after Swiper is initialized
                let wrapper = document.querySelector('.deodoGallerySwiper .swiper-wrapper');
                if (wrapper) {
                    wrapper.style.transitionTimingFunction = 'cubic-bezier(0.25, 1, 0.5, 1)';
                    // Smoother start and finish
                }
            }
        }
    })
});


jQuery(document).ready(function($) {
    console.log("Ready");
    
    $(".page-header-placeholder").hide();
    $(".page-header").fadeIn(500); // Adjust fade-in duration as needed
});