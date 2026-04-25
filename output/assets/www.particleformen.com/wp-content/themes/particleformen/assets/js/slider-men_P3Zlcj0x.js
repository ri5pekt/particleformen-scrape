jQuery(document).ready(function($) {

    function playActiveVideo() {
        // Find the active slide

        const activeSlide = document.querySelector('.slide-video.swiper-slide-active');
    
        // Check if the active slide has a div.video with a video-src attribute
        const videoContainer = activeSlide ? activeSlide.querySelector('div.video') : null;
        const videoSrc = videoContainer ? videoContainer.getAttribute('video-src') : null;
        
        activeSlide.classList.add('video-active');
            
        if (videoSrc) {
            const existingVideo = videoContainer.querySelector('video');
            if (existingVideo) {
                existingVideo.play();
            }
            else {
                const video = document.createElement('video');
        
                video.setAttribute('playsinline', '');
                video.src = videoSrc;
                video.muted = true;
                video.setAttribute('muted', '');
        
                video.style.opacity = '0';

                videoContainer.appendChild(video);
                video.addEventListener('loadeddata', function() {
                    video.style.opacity = '1';
                    video.play();
                });
            }
        }
    
        pauseAllThumbsVideos();
    }

    function pauseAllThumbsVideos() {
        const allVideos = document.querySelectorAll('.slide-video video');
        allVideos.forEach(video => {
            const slideVideoElement = video.closest('.slide-video');
            if (slideVideoElement && !slideVideoElement.classList.contains('swiper-slide-active')) {
                video.pause();
                slideVideoElement.classList.remove('video-active'); // Remove "video-active" class
            }
        });
    }

    
    var swiperMenThumbs;
    if($('.slider-particle-men-img').length > 0) { 
        swiperMenThumbs = new Swiper('.slider-particle-men-img', {
            speed: 500,
            loop: true,
            slideToClickedSlide: false,
            navigation: {
                nextEl: '.particle-next',
            },
            pagination: {
                el: '.men-pagination',
            },

            breakpoints: {
                320: {
                    slidesPerView: 1,
                    loopedSlides: 1,
                    spaceBetween: 10,
                    noSwiping: false,
                },
                769: {
                    slidesPerView: 5,
                    loopedSlides: 5,
                    noSwiping: false,
                },
                1200: {
                    loopedSlides: 3,
                    slidesPerView: 3,
                },
                1601: {
                    loopedSlides: 4,
                    slidesPerView: 4.1,
                    noSwiping: true,
                    noSwipingSelector: '.swiper-slide',
                },
            },

            on: {
                init: function () {
                    // Once Swiper is initialized, add click event listeners to all .muted-button elements
                    document.querySelectorAll('.swiper-slide .muted-button').forEach(button => {
                        button.addEventListener('click', function () {
                            // Toggle the "active" class on the clicked .muted-button
                            this.classList.toggle('active');
        
                            // Find the <video> element in the same slide as the clicked button
                            const video = this.closest('.swiper-slide').querySelector('video');
                            if (video) {
                                // Toggle the muted state of the video
                                video.muted = !video.muted;
                            }
                        });
                    });
                }
            }

        });


        swiperMenThumbs.on('slideChange', function ( swiper ) {
            setTimeout(function () {
                playActiveVideo();
            }, 100)
        });

        
        
        const swiperMen = new Swiper('.slider-particle-men-text', {
            effect: 'fade',
            slidesPerView: 1,
            loop: true,
            speed: 500,
            breakpoints: {
                320: {
                    loopedSlides: 1,
                },
                769: {
                    loopedSlides: 5,
                },
                1200: {
                    loopedSlides: 3,
                },
                1601: {
                    loopedSlides: 4,
                },
            },
        })

        let isSyncingThumbs = false;
        let isSyncingMain = false;

        swiperMenThumbs.on('slideChange', function () {
            if (isSyncingThumbs) {
                isSyncingThumbs = false;
                return;
            }
            const currentIndex = swiperMenThumbs.realIndex;
            isSyncingMain = true;
            swiperMen.slideToLoop(currentIndex);
        });

        swiperMen.on('slideChange', function () {
            if (isSyncingMain) {
                isSyncingMain = false;
                return;
            }
            const currentIndex = swiperMen.realIndex;
            isSyncingThumbs = true;
            swiperMenThumbs.slideToLoop(currentIndex);
        });
    }


    
    var swiperMenCombined_2;
    if($('.slider-particle-men-combined-2').length > 0) { 
        swiperMenCombined_2 = new Swiper('.slider-particle-men-combined-2', {
            slidesPerView: 1,
            speed: 500,
            loop: true,
            slideToClickedSlide: false,    
            on: {
                init: function () {
                    // Once Swiper is initialized, add click event listeners to all .muted-button elements
                    document.querySelectorAll('.swiper-slide .muted-button').forEach(button => {
                        button.addEventListener('click', function () {
                            // Toggle the "active" class on the clicked .muted-button
                            this.classList.toggle('active');
        
                            // Find the <video> element in the same slide as the clicked button
                            const video = this.closest('.swiper-slide').querySelector('video');
                            if (video) {
                                // Toggle the muted state of the video
                                video.muted = !video.muted;
                            }
                        });
                    });
                }
            },
            breakpoints: {
                0: {
                    autoHeight: true,
                    pagination: {
                        el: '.men-pagination',
                    }
                },
                950: {
                    navigation: {
                        nextEl: '.particle-next',
                        prevEl: '.particle-prev',
                    },
                    pagination: false,
                    autoHeight: false
                },

            },
        });


        swiperMenCombined_2.on('slideChange', function ( swiper ) {
            setTimeout(function () {
                playActiveVideo();
            }, 100)
        });
    }




    var swiperMenCombined_3;
    if($('.slider-particle-men-combined-3').length > 0) { 
        swiperMenCombined_3 = new Swiper('.slider-particle-men-combined-3', {
            slidesPerView: 3,
            spaceBetween: 32,
            speed: 500,
            loop: true,
            slideToClickedSlide: false,    
            centeredSlides: true,
            pagination: {
                el: '.men-pagination',
                clickable: true,
            },
            on: {
                init: function () {
                    document.querySelectorAll('.swiper-slide .muted-button').forEach(button => {
                        button.addEventListener('click', function () {
                            this.classList.toggle('active');
                            const video = this.closest('.swiper-slide').querySelector('video');
                            if (video) {
                                video.muted = !video.muted;
                            }
                        });
                    });
                }
            },
            breakpoints: {
                0: {
                    slidesPerView: 1,
                },
                950: {
                    slidesPerView: 3,
                },

            },
        });

        swiperMenCombined_3.on('slideChange', function ( swiper ) {
            setTimeout(function () {
                playActiveVideo();
            }, 100)
        });
    }


    var swiperMenCombined_4;
    if($('.slider-particle-men-combined-4').length > 0) { 
        swiperMenCombined_4 = new Swiper('.slider-particle-men-combined-4', {
            slidesPerView: 1,
            speed: 500,
            loop: true,
            slideToClickedSlide: false,    
            on: {
                init: function () {
                    document.querySelectorAll('.swiper-slide .muted-button').forEach(button => {
                        button.addEventListener('click', function () {
                            this.classList.toggle('active');
                            const video = this.closest('.swiper-slide').querySelector('video');
                            if (video) {
                                video.muted = !video.muted;
                            }
                        });
                    });
                }
            },
            breakpoints: {
                0: {
                    autoHeight: true,
                    direction: 'horizontal',
                },
                950: {
                    autoHeight: false,
                    direction: 'vertical',
                },

            },
        });

        swiperMenCombined_4.on('slideChange', function ( swiper ) {
            setTimeout(function () {
                playActiveVideo();
            }, 100)
        });

        var swiperRoundThumbs = new Swiper('.slider-particle-thumbs-round', {
            direction: 'vertical', // Set the slider to vertical
            slidesPerView: 5, // Display 5 slides per view
            centeredSlides: true, // Center the active slide
            //spaceBetween: 10, // Set 10px space between slides
            loop: true, // Enable looping
            speed: 500, // Animation speed
            slideToClickedSlide: true,
            breakpoints: {
                0: {
                    direction: 'horizontal',
                    slidesPerView: 5, 
                    
                },
                950: {
                    direction: 'vertical',
                    slidesPerView: 5, 
                },
            },
        });



        let isSyncingThumbs = false;
        let isSyncingMain = false;

        swiperRoundThumbs.on('slideChange', function () {
            if (isSyncingThumbs) {
                isSyncingThumbs = false;
                return;
            }
            const currentIndex = swiperRoundThumbs.realIndex;
            //console.log("We will change thumbs to " + currentIndex);
            isSyncingMain = true;
            swiperMenCombined_4.slideToLoop(currentIndex);
        });

        swiperMenCombined_4.on('slideChange', function () {
            if (isSyncingMain) {
                isSyncingMain = false;
                return;
            }
            const currentIndex = swiperMenCombined_4.realIndex;
            isSyncingThumbs = true;
            //console.log("We will push thumbs to " + currentIndex);
            swiperRoundThumbs.slideToLoop(currentIndex);
        });
    }
    

     // Your existing array of Swiper instances, some of which might be undefined
     const swipers = [swiperMenThumbs, swiperMenCombined_2, swiperMenCombined_3, swiperMenCombined_4];

     const definedSwipers = swipers.filter(swiper => swiper !== undefined);

     const toggleAutoplay = (entries, observer) => {
         entries.forEach(entry => {
             const swiper = definedSwipers.find(s => s.el === entry.target);
             if (swiper) {
                 if (entry.isIntersecting) {
                     swiper.autoplay.start();
                     if (swiper === swiperMenThumbs || swiper === swiperMenCombined_2 || swiper === swiperMenCombined_3 || swiper === swiperMenCombined_4) {
                         swiper.params.autoplay = {
                             delay: 10000,
                             disableOnInteraction: false
                         };
                         playActiveVideo();
                     }
                     else {
                         swiper.params.autoplay = {
                             delay: 3000,
                             disableOnInteraction: false
                         };
                     }
                 } else {
                     swiper.autoplay.stop();
                     if (swiper === swiperMenThumbs || swiper === swiperMenCombined_2) {
                         pauseAllThumbsVideos();
                     }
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