const getMinCartTotal = () => {
    const minCartTotalElement = document.querySelector('.unlock-gift-data .min-cart-total');
    if (!minCartTotalElement) {
        return 0;
    }
    return parseInt(minCartTotalElement.innerText);
}

const changeZeroToGift = () => {
    const priceBlocks = document.querySelectorAll(".shop-table-cart__price.product-price");
    if (priceBlocks) {
        priceBlocks.forEach(item => {
            if (item.querySelector('.wdr_cart_strikeout')) {
                return;
            }
            let bdi = item.querySelector('bdi');
            if (bdi && bdi.childNodes[1] && bdi.childNodes[1].data == 0) {
                bdi.innerHTML = "Free";
            }
        })
    }

    const products = document.querySelectorAll(".woocommerce-cart-form__cart-item.cart_item");
    if (products) {
        products.forEach(item => {
            
            let productName = item.querySelector('.product-name');
            if (productName.innerText.toLowerCase().includes('gift') && !productName.innerText.toLowerCase().includes('gift bundle')) {

                const minCartTotal = getMinCartTotal();
                if (minCartTotal == 0) {
                    return;
                }

                item.classList.add('gift-item');

                let giftText = document.createElement('div');
                giftText.classList.add('gift-text');
                giftText.innerHTML = '<p><span>LIMITED TIME ONLY</span></p><p>Don’t miss it! (For orders over $'+ minCartTotal +')</p>';
                productName.querySelector('h3').after(giftText);

                productName.style.pointerEvents = 'none';
                item.querySelector('.product-name').previousElementSibling.style.pointerEvents = 'none';
                customSelectWrapper = item.querySelector('.custom-select-wrapper');
                if (customSelectWrapper) {
                    customSelectWrapper.style.display = 'none';
                }
            }
        })
    }
}

const scrollToElement = (elementClass) => {
    let targetElement = document.querySelector(elementClass);
    if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth' });
    }
}

const unlockGift = () => {
    if (document.querySelector('.unlock-gift')) {
        document.querySelector('.unlock-gift').remove();
    }

    const minCartTotal = getMinCartTotal();
    if (minCartTotal == 0) {
        return;
    }

    const cartTotal = document.querySelector('.cart-subtotal.order-table-sum__subtotal .woocommerce-Price-amount.amount')
        ? parseInt(document.querySelector('.cart-subtotal.order-table-sum__subtotal .woocommerce-Price-amount.amount').innerText.replace('$', ''))
        : 0;

    if ((cartTotal > 0) && (cartTotal < minCartTotal)) {
        const stripBar = document.querySelector('.strip-bar');

        if (stripBar) {
            const percent = (cartTotal / minCartTotal) * 100;

            const unlockGift = document.createElement('div');

            unlockGift.classList.add('unlock-gift');

            if (
                document.querySelector('.unlock-gift-data') &&
                document.querySelector('.unlock-gift-data').classList.contains('unlock-gift-active'))
            {
                unlockGift.classList.add('unlock-gift-active');
            }

            unlockGift.addEventListener('click', () => {
                scrollToElement('.cart-bundles-sets');
            });
            unlockGift.innerHTML = '<p>Unlock a <b>Free Gift</b></p>';
            unlockGift.innerHTML += '<p>Add $' + (minCartTotal - cartTotal) + ' to Unlock</p>';
            unlockGift.innerHTML += `<div class="line"><div style="--prog: ${percent}%"></div><span>Free Gift</span></div>`;
            stripBar.after(unlockGift);
        }
    }
}

changeZeroToGift();
unlockGift();

jQuery('body').on('updated_wc_div', function(){
    changeZeroToGift();
    unlockGift();
});