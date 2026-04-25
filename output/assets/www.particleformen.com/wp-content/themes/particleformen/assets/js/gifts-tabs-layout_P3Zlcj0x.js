document.addEventListener('DOMContentLoaded', function () {
    const container = document.querySelector('.gifts-layout');
    if (!container) return;

    const items = container.querySelectorAll('.th-products-v__item');
    const quantityInput = container.querySelector('input[name="quantity"]');
    const savingsAmount = container.querySelector('.savings-amount');
    const savingsWrapper = container.querySelector('.green-bottom-block .first');
    const giftBlocks = document.querySelectorAll('.sale-info-blocks .block');
    const giftsUnlockedText = container.querySelector('.green-bottom-block .second');

    function updateGiftVisibility(qty) {
        giftBlocks.forEach((block, index) => {
            const activeOverlay = block.querySelector('.active-overlay');
            const inactiveOverlay = block.querySelector('.inactive-overlay');
            if (index < qty) {
                activeOverlay?.style.setProperty('display', 'flex');
                inactiveOverlay?.style.setProperty('display', 'none');
            } else {
                activeOverlay?.style.setProperty('display', 'none');
                inactiveOverlay?.style.setProperty('display', 'flex');
            }
        });

        if (giftsUnlockedText) {
            giftsUnlockedText.textContent = `gifts unlocked: ${Math.min(qty, 4)}/4`;
        }
    }

    function updateSelection(selectedItem) {
        items.forEach(item => {
            item.classList.remove('active');
            const radio = item.querySelector('.item-radio');
            if (radio) {
                radio.querySelector('.checked')?.style.setProperty('display', 'none');
                radio.querySelector('.unchecked')?.style.setProperty('display', 'block');
            }
        });

        selectedItem.classList.add('active');
        const radio = selectedItem.querySelector('.item-radio');
        if (radio) {
            radio.querySelector('.checked')?.style.setProperty('display', 'block');
            radio.querySelector('.unchecked')?.style.setProperty('display', 'none');
        }

        const qty = parseInt(selectedItem.dataset.qty || '1');
        const saved = selectedItem.dataset.saved || '0';

        if (quantityInput) quantityInput.value = qty;
        if (savingsAmount) {
            savingsAmount.textContent = saved;
            savingsAmount.parentElement.style.visibility = (parseFloat(saved) > 0) ? 'visible' : 'hidden';
        }

        updateGiftVisibility(qty);
    }

    if (items.length > 0) updateSelection(items[0]);


    items.forEach(item => {
        item.addEventListener('click', () => updateSelection(item));
    });
});