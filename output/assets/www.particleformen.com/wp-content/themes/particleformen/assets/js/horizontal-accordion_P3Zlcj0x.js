jQuery(document).ready(function ($) {
    if ($(window).width() <= 950) return;
    var interval;
    var hasStarted = false;

    function updateTextWidth() {
        var $activeItem = $('.horizontal-accordion .accordion .item.active');

        if ($activeItem.length) {
            var quoteWidth = $activeItem.find('.quote').outerWidth();
            var nameWidth = $activeItem.find('.name').outerWidth();

            $('.horizontal-accordion .accordion .item .quote').css('width', quoteWidth + 'px');
            $('.horizontal-accordion .accordion .item .name').css('width', nameWidth + 'px');
        }
    }

    function switchAccordion() {
        var $activeItem = $('.horizontal-accordion .accordion .item.active');
        var $nextItem = $activeItem.next('.item');

        if ($nextItem.length === 0) {
            $nextItem = $('.horizontal-accordion .accordion .item').first();
        }

        $activeItem.removeClass('active');
        $nextItem.addClass('active');

        updateTextWidth();
    }

    function resetTimer() {
        clearInterval(interval);
        interval = setInterval(switchAccordion, 3000);
    }

    function startAccordion() {
        if (!hasStarted) {
            console.log("Accordion started!");
            hasStarted = true;
            updateTextWidth();
            resetTimer();

            // Remove scroll event after activation
            $(window).off('scroll', checkScroll);
        }
    }

    function checkScroll() {
        var $section = $('.horizontal-accordion');
        if ($section.length) {
            var sectionOffset = $section.offset().top;
            var sectionHeight = $section.outerHeight();
            var scrollPosition = $(window).scrollTop();
            var windowHeight = $(window).height();

            // Check if half of the section is inside the viewport
            if (scrollPosition + windowHeight >= sectionOffset + sectionHeight / 2) {
                startAccordion();
            }
        }
    }

    // Initial text width update on page load
    updateTextWidth();

    // Detect when section is half inside the viewport
    $(window).on('scroll', checkScroll);
    
    // Click event for manual switching
    $('.horizontal-accordion .accordion .item').on('click', function () {
        $('.horizontal-accordion .accordion .item').removeClass('active');
        $(this).addClass('active');

        updateTextWidth();
        resetTimer(); // Reset timer on manual switch
    });
});


jQuery(document).ready(function ($) {
    if ($(window).width() > 950) return;

    var mySwiper = new Swiper('.slider-accordion', {
        slidesPerView: 1.35,
        spaceBetween: 24,
        centeredSlides: true,
        loop: true,

        autoplay: {
            delay: 3000,
            disableOnInteraction: true,
        },
        speed: 1000,

    });
});
