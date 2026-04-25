
jQuery(document).ready(function($) {
    var $diff_img;
    var $diff_text 

    if($('section.difference.v0').length > 0 
    || $('section.difference-new.v1').length > 0
    || $('section.difference-new.v2').length > 0
    || $('section.difference-new.v3').length > 0
    || $('section.difference-new.v4').length > 0
    || $('section.difference-new.v5').length > 0
    || $('section.difference-new.v6').length > 0) { 

        let diffImgConfig = {
            slidesPerView: 1,
            loop: true,
            speed: 400,
            spaceBetween: 20,
            navigation: {
                nextEl: '.difference-next',
                prevEl: '.difference-prev',
            },
            pagination: {
                el: '.difference-pagination',
            },
        };

        if ($('section.difference-new.v6').length > 0) {
            diffImgConfig.effect = 'fade';
            diffImgConfig.fadeEffect = {
                crossFade: true,
            };
        }


        $diff_img = new Swiper('.swiper-difference-image', diffImgConfig);


        $diff_text = new Swiper('.swiper-difference-text', {
            slidesPerView: 1,
            loop: true,
            effect: 'fade',
            fadeEffect: {
                crossFade: true,
            },
            speed: 400,
            spaceBetween: 20,
        });

        $diff_text.controller.control = $diff_img;
        $diff_img.controller.control = $diff_text;
    }

    var swipers = [$diff_img];
   
    if( $('section.difference-new.v2').length > 0) {
        //swipers = [];
        $diff_img.allowTouchMove = false;
        $diff_text.allowTouchMove = false;
        $('.beforeAfter').beforeAfter({
            movable: true,
            clickMove: true,
            position: 50,
            separatorColor: '#fafafa',
            bulletColor: '#fafafa',
        });
    }

    if ($('section.difference-new.v2').length > 0) {
        swipers = [];
    }
    // Filter out undefined swiper instances
    const definedSwipers = swipers.filter(swiper => swiper !== undefined);

    // Function to start/stop autoplay based on visibility
    const toggleAutoplay = (entries, observer) => {
        entries.forEach(entry => {
            const swiper = definedSwipers.find(s => s.el === entry.target);
            if (swiper) {
                if (entry.isIntersecting) {
                    swiper.autoplay.start();
                    swiper.params.autoplay = {
                        delay: 3000,
                        disableOnInteraction: false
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
            threshold: 0.1 // percentage of target's visibility
        });

        definedSwipers.forEach(swiper => observer.observe(swiper.el));
    }
});