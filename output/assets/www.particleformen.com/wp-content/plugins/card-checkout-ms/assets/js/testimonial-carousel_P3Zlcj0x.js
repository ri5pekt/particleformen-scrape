
let swiper = new Swiper('.mySwiper', {
    navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev'
    },
    pagination: {
        el: '.swiper-pagination'
    },
    loop: true,  // Enable infinite loop
    autoplay: {
        delay: 5000,
    },
    slideToClickedSlide: true,
    a11y: {
        enabled: true,
        prevSlideMessage: 'Previous slide',
        nextSlideMessage: 'Next slide',
        slideLabelMessage: 'Slide {{index}} of {{slidesLength}}',
        containerMessage: 'Customer testimonials',
        containerRoleDescriptionMessage: 'carousel',
    },
});

const sliderMenImages = document.querySelector('.image');
if(sliderMenImages) {
    var sbn = sliderMenImages.querySelector('.swiper-button-next');
    if(sbn) sbn.addEventListener('click', () => setPlayVideo(sliderMenImages));

    if (sliderMenImages.forEach === 'function') {
        sliderMenImages.forEach(imageContainer => {
            if(imageContainer) {
                const nextButton = imageContainer.querySelector('.swiper-button-next');
                nextButton.addEventListener('click', () => setPlayVideo(imageContainer));
            }
        });
    }
}
