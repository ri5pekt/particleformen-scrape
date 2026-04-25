function EndlessMarquee(el) {
    var _this = this;

    this.el = el;
    this.originalSpeed = 0.08;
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
    var elements = document.querySelectorAll(".loop-container");
    for (var i = 0; i < elements.length; i++) {
        new EndlessMarquee(elements[i]);
    }
});

//All-Products page functions
jQuery(document).ready(function ($) {
    $(".categories-menu .item").click(function (e) {
        e.preventDefault();
        $(".categories-menu .item.active").removeClass("active").attr("aria-pressed", "false");
        $(this).addClass("active").attr("aria-pressed", "true");

        var index = $(this).index(".categories-menu .item");

        $(".tabs .tab.active").fadeOut(300, function () {
            $(this).removeClass("active");
            $(".tabs .tab").eq(index).fadeIn(300).addClass("active");

            const $target = $(".all-products-index").not(".recently-viewed-index").first();

            if ($target.length) {
                $("html, body").animate(
                    {
                        scrollTop: $target.offset().top - $(".header__container").height(),
                    },
                    1000
                );
            }
        });

        // Update URL hash with hidden slug or category
        var slug = $(this).closest(".item-wrapper").data("slug");
        if (slug) {
            window.location.hash = slug;
        }
    });
    /*
    $(".header-top__wrapper .btn-bluelight").on("click", function(e) {
        e.preventDefault();
        $('html, body').animate({
            scrollTop: $(".best-sellers-index").offset().top - $(".header__container").height()
        }, 1000);
    });
    */
    // Handle URL hash for page load navigation
    var currentUrl = window.location.href;
    var foundTag = window.location.hash.substring(1); // Get hash without #

    if (foundTag) {
        var $matchingItem = $('.item-wrapper[data-slug="' + foundTag + '"] .item');

        if ($matchingItem.length) {
            $matchingItem.click();
        }
    }
});
