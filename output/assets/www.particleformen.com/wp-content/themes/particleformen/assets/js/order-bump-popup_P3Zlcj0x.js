const bumpPopup = document.querySelector('.order-bump-popup');
const continueToPayment = document.querySelector('.continue-to-payment');
const formCheckout = document.querySelector(".form-checkout");

$ = jQuery;

if (bumpPopup) {

    let noThanksButton = bumpPopup.querySelector('.order-bump-popup__btn-close');
    const count = document.querySelector('.order-bump-popup .count').innerHTML;
    const minOrderAmount =
        (
            document.querySelector('.order-bump-popup .min-amount')
            && document.querySelector('.order-bump-popup .min-amount').innerHTML
        )
        ? parseInt(document.querySelector('.order-bump-popup .min-amount').innerHTML)
        : 50;

    const totalCart = document.querySelector('.order-bump-popup .cart-total').innerHTML;

    if (!sessionStorage.getItem('bumpCount') && totalCart) {
        sessionStorage.setItem('totalCart', totalCart);
    }

    let maxCount =
        (sessionStorage.getItem('totalCart') && sessionStorage.getItem('totalCart') < minOrderAmount )
            ? count
            : 1;

    let formCheckoutVisibility = () => {
        if (sessionStorage.getItem('isShowPopup'))  {
            if (sessionStorage.getItem('bumpCount') < maxCount)  {
                bumpPopup.classList.add("show");
            }
            formCheckout.classList.add('showPayment');
            continueToPayment.style.display = "none";
        } else {
            formCheckout.classList.remove('showPayment');
            continueToPayment.style.display = "flex";
        }
    }

    const showPopup = () => {
        bumpPopup.classList.add("show");
        sessionStorage.setItem('isShowPopup', 'true');
    }

    const hidePopup = () => {
        continueToPayment.style.display = "none";
        bumpPopup.style.display = "none";
        sessionStorage.setItem('isShowPopup', 'false');
        formCheckoutVisibility();
    }

    const addToCart = () => {
        const count = sessionStorage.getItem('bumpCount') ? sessionStorage.getItem('bumpCount') : "0";
        sessionStorage.setItem('bumpCount', (parseInt(count) + 1).toString());
        if (parseInt(count)+1 >= maxCount) {
            hidePopup();
        }
    }

    const noThanks = () => {
        if(sessionStorage.getItem('isShowPopup') != "true") return;
        const count = sessionStorage.getItem('bumpCount') ? sessionStorage.getItem('bumpCount') : "0";
        sessionStorage.setItem('bumpCount', (parseInt(count) + 1).toString());

        document.querySelector('.order-bump-popup__head').remove();
        document.querySelector('.order-bump-popup__item').remove();

        if ((parseInt(count)+1) >= maxCount) {
            hidePopup();
        }

        noThanksButton = bumpPopup.querySelector('.order-bump-popup__btn-close');
        if (noThanksButton) {
            noThanksButton.addEventListener('click', noThanks);
        } else {
            hidePopup();
        }

        //bumpPopup.querySelector('.wfob-add-to-cart').addEventListener("click", addToCart);
    }

    $(document).on("click", function(event){
        if (!$(event.target).closest(".order-bump-popup__wrapper, .continue-to-payment").length) {
            noThanks();
        }
    });

    continueToPayment.addEventListener('click', showPopup);
    //bumpPopupButton.addEventListener("click", addToCart);
    noThanksButton.addEventListener('click', noThanks);

    window.addEventListener('load', formCheckoutVisibility, false);

    const $bumpPopupButton = $('.wfob-add-to-cart');

    $bumpPopupButton.on('click',function () {
        let $this = $(this);
        let price = $this.data('price');

        let $block = $this.closest('body').block({
            message: null,
            overlayCSS: {
                background: '#000000',
                opacity: 0.04
            }
        });

        $('.order-bump-popup__btn .wfob-add-to-cart').addClass('loading');

        $.ajax({
            type : "POST",
            url: woocommerce_params.ajax_url,
            data: {
                action : $this.data('action'),
                type : 'post',
                product_key : $this.data('product_key'),
                wfob_id : $this.data('wfob_id'),
                cart_key : $this.data('cart_key'),
                qty : $this.data('qty'),
                bump_page: 'checkout'
            },
            complete : function() {
                $(".order-bump-popup").fadeOut(function(){
                    $('body').trigger('update_checkout');
                    $('.order-bump-popup__btn .wfob-add-to-cart').removeClass('loading');
                    $(".order-bump-popup").removeAttr("style");
                    //$(".form-checkout").addClass('showPayment');
                    //$('.continue-to-payment').hide();
                    //$("#payment").show();

                    //window.formCheckoutVisibility();


                    let count = sessionStorage.getItem('bumpCount') ? sessionStorage.getItem('bumpCount') : "0";
                    count = parseInt(count);

                    count += 1;
                    sessionStorage.setItem('bumpCount', count.toString());

                    let totalCart = sessionStorage.getItem('totalCart') ? sessionStorage.getItem('totalCart') : "0";
                    totalCart = parseFloat(totalCart);

                    totalCart += price;
                    sessionStorage.setItem('totalCart', totalCart.toString());

                    document.querySelector('.order-bump-popup__head').remove();
                    document.querySelector('.order-bump-popup__item').remove();

                    noThanksButton = bumpPopup.querySelector('.order-bump-popup__btn-close');
                    if (noThanksButton) noThanksButton.addEventListener('click', noThanks);

                    if(count >= maxCount || totalCart >= minOrderAmount) {
                        hidePopup();
                    }


                });
                $block.unblock();
                //window.location.reload();
            },
            error: function(errorThrown) {
                $block.unblock();
                console.log(errorThrown);
            }
        });


        return false;
    });
} else {
    if (formCheckout) {
        formCheckout.classList.add('showPayment');
        if (continueToPayment) {
            continueToPayment.style.display = "none";
            // continueToPayment.addEventListener('click', () => {
            // });
        }
    }
}
