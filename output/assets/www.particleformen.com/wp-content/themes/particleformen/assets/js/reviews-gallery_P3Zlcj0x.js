const GalleryClassName = "gallery";
const GalleryDraggableClassName = "gallery-draggable";
const GalleryLineContainerClassName = "gallery-line-container";
const GalleryLineClassName = "gallery-line";
const GallerySlideClassName = "gallery-slide";
const GalleryDotsClassName = "gallery-dots";
const GalleryDotClassName = "gallery-dot";
const GalleryDotActiveClassName = "gallery-dot-active";
const GalleryNavClassName = "gallery-nav";
const GalleryNavPrevClassName = "gallery-nav-prev";
const GalleryNavNextClassName = "gallery-nav-next";
const GalleryNavDisabledClassName = "gallery-nav-disabled";

class Gallery {
    constructor(element, options = {}) {
        this.containerNode = element;
        this.size = element.childElementCount;
        this.currentSlide = 0;
        this.currentSlideWasChanged = false;
        this.settings = {
            margin: options.margin || 0,
            countSlides: options.countSlides && window.innerWidth > 820 ? options.countSlides : 1,
            step: options.step || 1,
            dots: options.dots || false,
            style: options.style || "regular",
            autoplay: options.autoplay || false,
            fullHeight: options.fullHeight || false,
            autoHeight: options.autoHeight || false,
            infinity: options.infinity || false,
            type: options.type || "regular",
        };

        this.manageHTML = this.manageHTML.bind(this);
        this.setParameters = this.setParameters.bind(this);
        this.setEvents = this.setEvents.bind(this);
        this.resizeGallery = this.resizeGallery.bind(this);
        this.startDrag = this.startDrag.bind(this);
        this.stopDrag = this.stopDrag.bind(this);
        this.dragging = this.dragging.bind(this);
        this.setStylePosition = this.setStylePosition.bind(this);
        this.setStyleTransition = this.setStyleTransition.bind(this);
        this.resetStyleTransition = this.resetStyleTransition.bind(this);
        this.clickDots = this.clickDots.bind(this);
        this.moveToPrevSlide = this.moveToPrevSlide.bind(this);
        this.moveToNextSlide = this.moveToNextSlide.bind(this);
        this.changeCurrentSlide = this.changeCurrentSlide.bind(this);
        this.changeActiveDotClass = this.changeActiveDotClass.bind(this);
        this.changeDisabledNav = this.changeDisabledNav.bind(this);

        this.manageHTML();
        this.setParameters();
        this.setEvents();
    }

    manageHTML() {
        this.containerNode.classList.add(GalleryClassName);
        if (!this.containerNode.getAttribute("role")) {
            this.containerNode.setAttribute("role", "region");
            this.containerNode.setAttribute("aria-roledescription", "carousel");
        }
        this.containerNode.innerHTML = `
           <div class="${GalleryLineContainerClassName}">
                <div class="${GalleryLineClassName}">
                    ${this.containerNode.innerHTML}
                </div>
           </div>
           <div class="${GalleryNavClassName}">
                <button class="${GalleryNavPrevClassName} btn-reset" aria-label="Previous slide">
                    <svg width="10" height="19" viewBox="0 0 10 19" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                    <path d="M1 1.96875L9 9.96875L1 17.9688" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
                <button class="${GalleryNavNextClassName} btn-reset" aria-label="Next slide">
                    <svg width="10" height="19" viewBox="0 0 10 19" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
                    <path d="M1 1.96875L9 9.96875L1 17.9688" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </button>
           </div>
           <div class="${GalleryDotsClassName}"></div>
           <div class="gallery-status sr-only" role="status" aria-live="polite" aria-atomic="true"></div>
        `;
        this.lineContainerNode = this.containerNode.querySelector(`.${GalleryLineContainerClassName}`);
        this.lineNode = this.containerNode.querySelector(`.${GalleryLineClassName}`);
        this.dotsNode = this.containerNode.querySelector(`.${GalleryDotsClassName}`);

        this.slideNodes = Array.from(this.lineNode.children).map((childNode) =>
            wrapElementByDiv({
                element: childNode,
                className: GallerySlideClassName,
            })
        );

        if (this.lineNode && this.lineNode.children.length > 0) {
            this.containerNode.style.height = `${this.lineNode.children[0].offsetHeight}px`;
        }

        if (this.settings.dots) {
            this.dotsNode.innerHTML = Array.from(Array(this.size).keys())
                .map(
                    (key) =>
                        `<button class="${GalleryDotClassName} ${
                            key === this.currentSlide ? GalleryDotActiveClassName : ""
                        }"></button>`
                )
                .join("");
        }

        this.dotNodes = this.dotsNode.querySelectorAll(`.${GalleryDotClassName}`);
        this.navPrev = this.containerNode.querySelector(`.${GalleryNavPrevClassName}`);
        this.navNext = this.containerNode.querySelector(`.${GalleryNavNextClassName}`);

        console.log(this.currentSlide);
    }

    setParameters() {
        const coordsLineContainer = this.lineContainerNode.getBoundingClientRect();
        this.width = coordsLineContainer.width;
        if (window.innerWidth <= 820 || this.settings.type === "without-half") {
            this.slideWidth =
                (this.width - this.settings.margin * (this.settings.countSlides - 1)) / this.settings.countSlides;
        } else {
            this.slideWidth =
                (this.width - this.settings.margin * (this.settings.countSlides - 1)) /
                (this.settings.countSlides + 0.1);
        }
        this.maximumX =
            (-(this.size - this.settings.countSlides) * (this.width + this.settings.margin)) /
            this.settings.countSlides;
        this.x = -this.currentSlide * ((this.slideWidth + this.settings.margin) * this.settings.step);

        this.resetStyleTransition();
        this.lineNode.style.width = `${this.size * (this.width / this.settings.countSlides + this.settings.margin)}px`;
        this.setStylePosition();
        this.changeDisabledNav();
        Array.from(this.slideNodes).forEach((slideNode) => {
            slideNode.style.width = `${this.slideWidth}px`;
            slideNode.style.marginRight = `${this.settings.margin}px`;
            if (this.settings.fullHeight) slideNode.style.height = `${this.containerNode.offsetHeight}px`;
        });
    }

    setEvents() {
        this.debouncedResizeGallery = debounce(this.resizeGallery);
        window.addEventListener("resize", this.debouncedResizeGallery);
        this.lineNode.addEventListener("pointerdown", this.startDrag);
        window.addEventListener("pointerup", this.stopDrag);
        window.addEventListener("pointercancel", this.stopDrag);

        this.dotsNode.addEventListener("click", this.clickDots);
        this.navPrev.addEventListener("click", this.moveToPrevSlide);
        this.navNext.addEventListener("click", this.moveToNextSlide);

        if (this.settings.autoplay) {
            setInterval(() => {
                this.navNext.click();
            }, this.settings.autoplay);
        }
    }

    destroyEvents() {
        window.removeEventListener("resize", this.debouncedResizeGallery);
        this.lineNode.removeEventListener("pointerdown", this.startDrag);
        window.removeEventListener("pointerup", this.stopDrag);
        window.removeEventListener("pointercancel", this.stopDrag);

        this.dotsNode.removeEventListener("click", this.clickDots);
        this.navPrev.removeEventListener("click", this.moveToPrevSlide);
        this.navNext.removeEventListener("click", this.moveToNextSlide);
    }

    resizeGallery() {
        this.setParameters();
    }

    startDrag(evt) {
        this.currentSlideWasChanged = false;
        this.clickX = evt.pageX;
        this.startX = this.x;

        this.resetStyleTransition();

        this.containerNode.classList.add(GalleryDraggableClassName);
        window.addEventListener("pointermove", this.dragging);
    }

    stopDrag() {
        window.removeEventListener("pointermove", this.dragging);

        this.containerNode.classList.remove(GalleryDraggableClassName);

        this.changeCurrentSlide();
    }

    dragging(evt) {
        this.dragX = evt.pageX;
        const dragShift = this.dragX - this.clickX;
        const easing = dragShift / 5;
        this.x = Math.max(Math.min(this.startX + dragShift, this.startX + easing), this.maximumX + easing);
        this.setStylePosition();

        // Change active slide
        if (dragShift > 5 && dragShift > 0 && !this.currentSlideWasChanged && this.currentSlide > 0) {
            this.currentSlideWasChanged = true;
            this.currentSlide -= 1;
        }

        if (
            dragShift <= -5 &&
            dragShift < 0 &&
            !this.currentSlideWasChanged &&
            this.currentSlide < this.size / this.settings.step - this.settings.countSlides
        ) {
            this.currentSlideWasChanged = true;
            this.currentSlide += 1;
        }
    }

    setStylePosition() {
        this.lineNode.style.transform = `translate3d(${this.x}px, 0, 0)`;
    }

    setStyleTransition(countSwipes = 1) {
        this.lineNode.style.transition = `all ${0.6 * countSwipes}s ease 0s`;
    }

    resetStyleTransition() {
        this.lineNode.style.transition = `all 0s ease 0s`;
    }

    clickDots(evt) {
        const dotNode = evt.target.closest("button");
        if (!dotNode) {
            return;
        }

        let dotNumber;
        for (let i = 0; i < this.dotNodes.length; i++) {
            if (this.dotNodes[i] === dotNode) {
                dotNumber = i;
                break;
            }
        }

        if (dotNumber === this.currentSlide) {
            return;
        }
        this.currentSlide = dotNumber;
        const countSwipes = Math.abs(this.currentSlide - dotNumber);
        this.changeCurrentSlide();
    }

    changeActiveDotClass() {
        for (let i = 0; i < this.dotNodes.length; i++) {
            this.dotNodes[i].classList.remove(GalleryDotActiveClassName);
        }

        this.dotNodes[this.currentSlide].classList.add(GalleryDotActiveClassName);
    }

    changeDisabledNav() {
        if (this.currentSlide <= 0) {
            this.navPrev.classList.add(GalleryNavDisabledClassName);
        } else {
            this.navPrev.classList.remove(GalleryNavDisabledClassName);
        }
        if (this.currentSlide >= this.size - this.settings.countSlides) {
            this.navNext.classList.add(GalleryNavDisabledClassName);
        } else {
            this.navNext.classList.remove(GalleryNavDisabledClassName);
        }
    }

    moveToPrevSlide() {
        if (this.currentSlide <= 0) {
            if (this.settings.infinity) {
                this.currentSlide = this.size - 1;
                this.changeCurrentSlide();
            }
            return;
        }

        this.currentSlide = this.currentSlide - 1;
        this.changeCurrentSlide();
    }

    moveToNextSlide() {
        if (this.currentSlide >= this.size - this.settings.countSlides) {
            if (this.settings.autoplay || this.settings.infinity) {
                this.currentSlide = 0;
                this.changeCurrentSlide();
            }
            return;
        }

        this.currentSlide = this.currentSlide + 1;
        this.changeCurrentSlide();
    }

    changeCurrentSlide(countSwipes = 1) {
        if (this.settings.autoHeight) {
            this.containerNode.style.height = `${Array.from(this.lineNode.children)[this.currentSlide].offsetHeight}px`;
        }

        this.x = -this.currentSlide * ((this.slideWidth + this.settings.margin) * this.settings.step);
        this.setStylePosition(countSwipes);
        this.setStyleTransition();

        if (this.settings.dots) this.changeActiveDotClass();
        this.changeDisabledNav();

        const statusEl = this.containerNode.querySelector(".gallery-status");
        if (statusEl) {
            statusEl.textContent = `Review ${this.currentSlide + 1} of ${this.size}`;
        }
    }
}

//Helpers
function wrapElementByDiv({ element, className }) {
    const wrapperNode = document.createElement("div");
    wrapperNode.classList.add(className);

    element.parentNode.insertBefore(wrapperNode, element);
    wrapperNode.appendChild(element);

    return wrapperNode;
}

function debounce(func, time = 100) {
    let timer;
    return function (event) {
        clearTimeout(timer);
        timer = setTimeout(func, time, event);
    };
}

if (document.querySelector(".reviews-gallery")) {
    new Gallery(document.querySelector(".reviews-gallery"), {
        margin: 20,
        countSlides: 2,
        step: 1,
    });
}
