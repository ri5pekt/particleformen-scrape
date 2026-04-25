jQuery(document).ready(function($) {
    $('.slider-men-v1').each(function(index, slider) {
        var $slider = $(slider);
        var sliderInstance = new Swiper($slider[0], {
            slidesPerView: 3,
            spaceBetween: 32,
            speed: 1000,
            scrollbar: {
                el: $slider.find('.swiper-scrollbar')[0],
                draggable: true,
            },
            breakpoints: {
                0: {
                    slidesPerView: 1,
                    autoHeight: true,
                },
                950: {
                    slidesPerView: 3,
                    autoHeight: false,
                },
            }
        });

        // Handle video playback
        $slider.on('click', '.review .button', function() {
            const $review = $(this).closest('.review');
            const videoUrl = $review.attr('video-url');

            if (!videoUrl) return; // Exit if no video URL
            
            let $video = $review.find('video');
            let $progressBar = $review.find('.video-progress');
            const isPlaying = $review.hasClass('playing');

            // Pause all other videos within this slider instance
            $slider.find('.review.playing').not($review).each(function() {
                $(this).removeClass('playing').find('video').trigger('pause').hide();
                $(this).find('.video-progress').css('width', '0%'); // Reset progress bar
            });

            // Create video element if it doesn't exist
            if (!$video.length) {
                $video = $('<video>', {
                    src: videoUrl,
                    loop: false,
                    muted: false,
                    playsinline: true
                }).hide();
                
                $review.find('.image').append($video);
            }

            // Toggle play/pause
            if (isPlaying) {
                $video.trigger('pause').hide();
                $review.removeClass('playing');
                $progressBar.css('width', '0%'); // Reset progress when paused
            } else {
                $video.trigger('play').show();
                $review.addClass('playing');

                // Update progress bar on time update
                $video.on('timeupdate', function() {
                    const percentage = ($video[0].currentTime / $video[0].duration) * 100;
                    $progressBar.css('width', percentage + '%');
                });

                // Reset progress when video ends
                $video.on('ended', function() {
                    $progressBar.css('width', '0%');
                    $review.removeClass('playing');
                });
            }
        });

        // Pause videos when the slider changes
        sliderInstance.on('slideChange', function() {
            $slider.find('.review.playing').each(function() {
                let $video = $(this).find('video');
                $(this).removeClass('playing');
                $video.trigger('pause').hide();
                $(this).find('.video-progress').css('width', '0%'); // Reset progress bar
            });

            // Announce slide to screen readers
            var $status = $slider.closest('.section-inner').find('.slider-men-status');
            if ($status.length) {
                var $active = $slider.find('.swiper-slide-active');
                var name = $active.find('.name').text().trim();
                var current = sliderInstance.activeIndex + 1;
                var total = sliderInstance.slides.length;
                $status.text(name ? 'Review ' + current + ' of ' + total + ', ' + name : 'Review ' + current + ' of ' + total);
            }
        });
    });

// --------- New slider Men Video played ---------
    jQuery(document).ready(function($) {
        $('.slider-particle-men-v1.video-played-layout').each(function(index, slider) {
            var $slider = $(slider);

            // Initialize Swiper for the video-played layout
            var swiperInstance = new Swiper($slider.find('.swiper-container')[0], {
                slidesPerView: 1, // default for <=680px
                spaceBetween: 32,
                //loop: true,
                //centeredSlides: true,
                autoplay: {
                    delay: 5500,
                    disableOnInteraction: false,
                },
                speed: 1000,
                scrollbar: {
                    el: $slider.find('.swiper-scrollbar')[0],
                    draggable: true,
                },
                breakpoints: {
                    681: {
                        slidesPerView: 2,
                    },
                    993: {
                        slidesPerView: 3,
                    }
                },
            });

            // Announce slide to screen readers
            swiperInstance.on('slideChange', function() {
                var $status = $slider.find('.slider-men-status');
                if ($status.length) {
                    var $active = $slider.find('.swiper-slide-active');
                    var name = $active.find('.name').text().trim();
                    var current = swiperInstance.activeIndex + 1;
                    var total = swiperInstance.slides.length;
                    $status.text(name ? 'Review ' + current + ' of ' + total + ', ' + name : 'Review ' + current + ' of ' + total);
                }
            });

            // Handle video playback toggling (play/pause)
            $slider.on('click', '.review .button', function() {
                var $review = $(this).closest('.review');
                var videoUrl = $review.attr('video-url');
                if (!videoUrl) return; // Exit if no video URL

                let $video = $review.find('video');
                let $progressBar = $review.find('.video-progress');
                const isPlaying = $review.hasClass('playing');

                // Pause all other videos within this slider instance
                $slider.find('.review.playing').not($review).each(function() {
                    $(this).removeClass('playing').find('video').trigger('pause').hide();
                    $(this).find('.video-progress').css('width', '0%');
                });

                // Create video element if it doesn't exist
                if (!$video.length) {
                    $video = $('<video>', {
                        src: videoUrl,
                        loop: false,
                        muted: false,
                        playsinline: true,
                        class: 'slider-video'
                    }).hide();
                    $review.find('.image').append($video);
                }

                // Toggle play/pause state
                if (isPlaying) {
                    $video.trigger('pause').hide();
                    $review.removeClass('playing');
                    $progressBar.css('width', '0%');
                } else {
                    $video.trigger('play').show();
                    $review.addClass('playing');
                    $video.on('timeupdate', function() {
                        const percentage = ($video[0].currentTime / $video[0].duration) * 100;
                        $progressBar.css('width', percentage + '%');
                    });
                    $video.on('ended', function() {
                        $progressBar.css('width', '0%');
                        $review.removeClass('playing');
                    });
                }
            });

            // Mute/Unmute toggle for video-played layout with inter-video control and auto re-mute
            $slider.on('click', '.button-vol', function(e) {
                e.preventDefault();
                var $buttonContainer = $(this);
                var $review = $buttonContainer.closest('.review');
                var $video = $review.find('video.slider-video');
                if (!$video.length) return;

                // First, mute all other videos in this slider and update their icons.
                $slider.find('.review').not($review).each(function() {
                    var $otherReview = $(this);
                    var $otherVideo = $otherReview.find('video.slider-video');
                    if ($otherVideo.length) {
                        $otherVideo.prop('muted', true);
                        var $otherButtonContainer = $otherReview.find('.button-vol');
                        $otherButtonContainer.find('.unmute').show();
                        $otherButtonContainer.find('.mute').hide();
                        $otherButtonContainer.attr('aria-label', 'Unmute video');
                    }
                });

                // Toggle muted state for clicked video.
                var isMuted = $video.prop('muted');
                $video.prop('muted', !isMuted);

                // Update icons and aria-label accordingly:
                if ($video.prop('muted')) {
                    $buttonContainer.find('.unmute').show();
                    $buttonContainer.find('.mute').hide();
                    $buttonContainer.attr('aria-label', 'Unmute video');
                } else {
                    $buttonContainer.find('.unmute').hide();
                    $buttonContainer.find('.mute').show();
                    $buttonContainer.attr('aria-label', 'Mute video');
                }

                // Auto re-mute after 10 seconds if video is unmuted.
                if (!$video.prop('muted')) {
                    // Clear any existing auto-mute timer
                    if ($video.data('autoMuteTimer')) {
                        clearTimeout($video.data('autoMuteTimer'));
                    }
                    var timerId = setTimeout(function() {
                        $video.prop('muted', true);
                        // Update icons and aria-label after re-muting
                        $buttonContainer.find('.unmute').show();
                        $buttonContainer.find('.mute').hide();
                        $buttonContainer.attr('aria-label', 'Unmute video');
                    }, 5500);
                    $video.data('autoMuteTimer', timerId);
                } else {
                    // If video is muted, clear any existing timer.
                    if ($video.data('autoMuteTimer')) {
                        clearTimeout($video.data('autoMuteTimer'));
                        $video.removeData('autoMuteTimer');
                    }
                }
            });
        });
    });



    $('.slider-particle-men-v1.grid-layout').each(function(index, slider) {
        var $slider = $(slider);

        // Handle video playback
        $slider.on('click', '.review .button', function() {
            const $review = $(this).closest('.review');
            const videoUrl = $review.attr('video-url');

            if (!videoUrl) return; // Exit if no video URL
            
            let $video = $review.find('video');
            let $progressBar = $review.find('.video-progress');
            const isPlaying = $review.hasClass('playing');

            // Pause all other videos within this slider instance
            $slider.find('.review.playing').not($review).each(function() {
                $(this).removeClass('playing').find('video').trigger('pause').hide();
                $(this).find('.video-progress').css('width', '0%'); // Reset progress bar
            });

            // Create video element if it doesn't exist
            if (!$video.length) {
                $video = $('<video>', {
                    src: videoUrl,
                    loop: false,
                    muted: false,
                    playsinline: true
                }).hide();
                
                $review.find('.image').append($video);
            }

            // Toggle play/pause
            if (isPlaying) {
                $video.trigger('pause').hide();
                $review.removeClass('playing');
                $progressBar.css('width', '0%'); // Reset progress when paused
            } else {
                $video.trigger('play').show();
                $review.addClass('playing');

                // Update progress bar on time update
                $video.on('timeupdate', function() {
                    const percentage = ($video[0].currentTime / $video[0].duration) * 100;
                    $progressBar.css('width', percentage + '%');
                });

                // Reset progress when video ends
                $video.on('ended', function() {
                    $progressBar.css('width', '0%');
                    $review.removeClass('playing');
                });
            }
        });

    });
});
